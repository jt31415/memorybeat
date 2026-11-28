/*
 * A solo game's settings as a link, and back.
 *
 *   /solo?mode=choice&songs=80s,90s&rounds=10&level=25&hardcore=1
 *   /solo?mode=classic&playlist=https%3A%2F%2Fwww.deezer.com%2Fplaylist%2F...
 *
 * An imported playlist travels as its own link rather than its id: ids are
 * only remembered by the server for half a day (see packs.registerImport), and
 * a link sent to a friend has to outlive that. Opening one imports it again.
 *
 * Nothing here is trusted. The server clamps and cleans every value exactly as
 * it does for a room created from the home page.
 */

export function soloLink(room) {
  const q = new URLSearchParams();
  q.set('mode', room.mode);
  if (room.playlist && room.playlist.url) q.set('playlist', room.playlist.url);
  else if (room.packIds && room.packIds.length) q.set('songs', room.packIds.join(','));
  q.set('rounds', String((room.roundConfig && room.roundConfig.value) || room.totalRounds));
  // An imported playlist is evenly weighted, so difficulty means nothing there.
  if (!room.equalWeight) q.set('level', String(room.difficulty));
  if (room.hardcore) q.set('hardcore', '1');
  return `${location.origin}/solo?${q}`;
}

/** The room:create options a link asks for, plus the playlist to import first. */
export function readSoloLink(search) {
  const q = new URLSearchParams(search);
  const num = (key) => (q.has(key) && Number.isFinite(Number(q.get(key))) ? Number(q.get(key)) : undefined);
  return {
    playlist: q.get('playlist') || '',
    options: {
      mode: q.get('mode') || undefined,
      packIds: (q.get('songs') || '').split(',').filter(Boolean),
      rounds: num('rounds'),
      difficulty: num('level'),
      hardcore: q.get('hardcore') === '1'
    }
  };
}
