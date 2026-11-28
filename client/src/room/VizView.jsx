import { useEffect, useRef, useState } from 'react';
import Visualizer from '../lib/Visualizer.js';
import { Loader } from '../components/glyphs.jsx';

/**
 * The radial meter and the disc at its centre.
 *
 * The canvas is the visualiser's; the disc is ordinary markup laid over it, so
 * the clock digits stay crisp text and the artwork can cross-fade. The disc
 * is a record: grooves while the clock runs, the album art as its label at
 * the reveal. It is a fixed circle either way, so nothing moves when one
 * becomes the other.
 */
export default function VizView({ attach, timer, glyph, urgent, caption, artwork, revealed, loading }) {
  const canvasRef = useRef(null);
  const discRef = useRef(null);

  useEffect(() => {
    const viz = new Visualizer(canvasRef.current, discRef.current);
    viz.start();
    attach(viz);
    return () => {
      attach(null);
      viz.destroy();
    };
  }, [attach]);

  // The disc only turns into the cover once the cover has actually arrived.
  // Until then -- or for good, if it never does -- the ♪ under it stays up.
  const [loaded, setLoaded] = useState(null);
  const showArt = revealed && !!artwork && loaded === artwork;

  return (
    <div className="viz">
      <canvas ref={canvasRef} className="viz-canvas" aria-hidden="true" />
      <div ref={discRef} className={`viz-disc${showArt ? ' has-art' : ''}`}>
        <div className="viz-grooves" aria-hidden="true" />
        <div className="viz-clock">
          {loading
            ? <Loader className="viz-loader" label="Loading the song" />
            : <span className={`viz-timer${urgent ? ' urgent' : ''}${glyph ? ' glyph' : ''}`}>{timer}</span>}
          {caption && <span className="viz-caption">{caption}</span>}
        </div>
        <ArtLabel src={revealed ? artwork : null} on={showArt} onLoad={setLoaded} />
      </div>
    </div>
  );
}

/*
 * The artwork fades out over half a second; keep the last image on the label
 * until that has finished rather than letting it blink to a broken glyph.
 *
 * Each cover gets an <img> of its own (keyed by its URL). Swapping the src on
 * one element instead keeps the *old* picture painted until the new one has
 * loaded -- so a cover that was slow, or never came, showed the previous
 * round's in its place.
 */
function ArtLabel({ src, on, onLoad }) {
  const last = useRef(null);
  if (src) last.current = src;
  const shown = last.current;
  return (
    <div className={`viz-label${on ? ' on' : ''}`} aria-hidden={!on}>
      {shown && <img key={shown} src={shown} alt="" onLoad={() => onLoad(shown)} />}
      <span className="viz-spindle" />
    </div>
  );
}
