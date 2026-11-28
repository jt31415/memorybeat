import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { Loader } from '../components/glyphs.jsx';
import { playerId, savedName, saveName } from '../lib/storage.js';
import { readSoloLink } from '../lib/soloLink.js';

/*
 * A shared solo link (/solo?...): set up a single player game with the
 * settings it carries, then go to it. Never more than a moment on screen --
 * unless the link names a playlist that will not import, which is the one
 * thing here that can fail for a reason worth reading.
 */

// Module scope, not a ref: StrictMode runs the effect twice in development,
// and two runs would be two rooms.
let started = false;

export default function Solo() {
  const [error, setError] = useState('');

  useEffect(() => {
    if (started) return;
    started = true;
    document.title = 'MemoryBeat — Solo';
    if (!savedName()) saveName('You');
    setUp().catch((err) => setError(err.message));
  }, []);

  return (
    <div className="overlay">
      {error ? (
        <section className="gate" role="alert">
          <h1>That game could not be set up</h1>
          <p className="error">{error}</p>
          <a className="btn btn-xl tone-tangerine btn-block" href="/">Back to menu</a>
        </section>
      ) : (
        <Loader className="viz-loader" label="Setting up your game" />
      )}
    </div>
  );
}

async function setUp() {
  const { playlist, options } = readSoloLink(location.search);

  if (playlist) {
    let res;
    let body;
    try {
      res = await fetch('/api/playlist/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: playlist })
      });
      body = await res.json();
    } catch {
      throw new Error('Could not reach the server. Check your connection and try again.');
    }
    if (!res.ok) throw new Error((body && body.error) || 'The playlist in that link would not import.');
    options.packIds = [body.id];
  }

  const socket = io();
  const res = await new Promise((resolve) => {
    socket.timeout(10000).emit('room:create', { ...options, solo: true, pid: playerId() }, (err, reply) => {
      resolve(err ? { error: 'Could not reach the server. Check your connection and try again.' } : reply);
    });
  });
  socket.disconnect();
  if (!res || res.error) throw new Error((res && res.error) || 'Something went wrong. Try again.');
  // Replace, so Back from the game goes wherever the link was clicked from
  // rather than through here into a second new game.
  location.replace(`/r/${res.code}`);
}
