import { useState } from 'react';
import { initial } from '../lib/format.js';
import { LogoBars, Loader, SoloIcon } from './glyphs.jsx';

/** A button's label that gives way to the loader while it works. The label
 *  stays in place, invisible, so the button keeps its size. */
export function BusyLabel({ busy, label, children }) {
  return (
    <span className={`busy${busy ? ' on' : ''}`}>
      <span className="busy-text">{children}</span>
      {busy && <Loader label={label} />}
    </span>
  );
}

/** The meter bars, then Memory in cream and Beat in lemon -- the one place
 *  that yellow is used. `bars` is how many; the home page's are live. */
export function Wordmark({ href = '/', className = '', bars = 3 }) {
  const text = (
    <>
      {bars > 0 && <LogoBars count={bars} />}
      <span>Memory<span className="wordmark-beat">Beat</span></span>
    </>
  );
  if (!href) return <span className={`wordmark ${className}`}>{text}</span>;
  return <a className={`wordmark ${className}`} href={href}>{text}</a>;
}

/** A player's dot: their colour, their initial when there is room for one. */
export function Avatar({ name, color, size = 30, ring = false, label = true, className = '' }) {
  return (
    <span
      className={`avatar${ring ? ' ring' : ''} ${className}`}
      style={{ '--hue': color, '--size': `${size}px` }}
      aria-hidden="true"
    >
      {label ? initial(name) : null}
    </span>
  );
}

/** The Discord avatar the server sends, or a blank profile where there is
 *  none or it will not load. */
export function DiscordAvatar({ src, size = 32 }) {
  const [broken, setBroken] = useState(null);
  if (!src || broken === src) {
    return (
      <span className="avatar avatar-blank" style={{ '--size': `${size}px` }} aria-hidden="true">
        <SoloIcon />
      </span>
    );
  }
  return (
    <img className="avatar-img" src={src} alt="" width={size} height={size} loading="lazy"
      onError={() => setBroken(src)} />
  );
}
