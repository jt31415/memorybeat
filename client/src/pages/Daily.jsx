import { useEffect, useRef, useState } from 'react';
import { Wordmark, DiscordAvatar, BusyLabel } from '../components/common.jsx';
import { ChevronLeftIcon, ChevronRightIcon, Loader, ShareIcon } from '../components/glyphs.jsx';
import { countdown, localDate, num, plural } from '../lib/format.js';
import { copyText, shareText, speed } from '../lib/share.js';
import { useDaily, useNow, signOut } from '../lib/useDaily.js';

/*
 * The daily challenge page: sign in, play once, see where you landed.
 *
 * No socket here. The game itself is an ordinary solo room and happens on
 * /r/CODE like every other game -- this page's whole job is the bit either
 * side of it.
 */

const BOARDS = [
  ['day', 'Day'],
  ['week', 'Week'],
  ['allTime', 'All time']
];

const shortDate = (day) => localDate(day, { weekday: 'short', day: 'numeric', month: 'short' });
const dayMonth = (day) => localDate(day, { day: 'numeric', month: 'short' });

/* The same day arithmetic as server/daily.js. Days are UTC 'YYYY-MM-DD'. */
function shiftDay(day, delta) {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + delta);
  return date.toISOString().slice(0, 10);
}
function weekStart(day) {
  const dow = new Date(`${day}T00:00:00Z`).getUTCDay(); // 0 = Sunday
  return shiftDay(day, -((dow + 6) % 7));
}

/* "4h 12m", or "2d 4h" once it is more than a day off. */
function timeLeft(until, now) {
  const left = Math.max(0, until - now);
  const days = Math.floor(left / 86400000);
  const hours = Math.floor(left / 3600000) % 24;
  const mins = Math.floor(left / 60000) % 60;
  return days ? `${days}d ${hours}h` : `${hours}h ${mins}m`;
}

/**
 * What a board is called and what it says under its name. The live board is
 * "Today" or "This week" and counts down to its reset; anything earlier is
 * over, and says so -- a past week's board is its final standings.
 */
function periodLabel(span, start, data, now) {
  if (span === 'day') {
    if (start === data.day) return { name: 'Today', note: `resets in ${timeLeft(data.resetsAt, now)}` };
    const name = start === shiftDay(data.day, -1) ? 'Yesterday' : shortDate(start);
    return { name, note: start === shiftDay(data.day, -1) ? `${shortDate(start)} · final` : 'final' };
  }
  const range = `${dayMonth(start)} – ${dayMonth(shiftDay(start, 6))}`;
  if (start === data.weekStart) return { name: 'This week', note: `${range} · resets in ${timeLeft(data.weekResetsAt, now)}` };
  if (start === shiftDay(data.weekStart, -7)) return { name: 'Last week', note: `${range} · final standings` };
  return { name: range, note: 'final standings' };
}

const EMPTY_BOARD = {
  live: { day: "Nobody has finished today's challenge yet. Be first.", week: 'No runs yet this week. Be first.' },
  past: { day: 'Nobody played that day.', week: 'Nobody played that week.' },
  allTime: 'No runs recorded yet.'
};

export default function Daily() {
  const { data, error: loadError, reload } = useDaily();
  const now = useNow(!!data);
  const [board, setBoard] = useState('day');
  const [view, setView] = useState('today'); // whose result the card shows
  const [error, setError] = useState('');
  const [starting, setStarting] = useState(false);

  /* An error carried back from the OAuth callback -- it redirects here rather
     than rendering a dead-end page of its own. */
  useEffect(() => {
    const failure = new URLSearchParams(location.search).get('error');
    if (failure) {
      setError(failure.slice(0, 200));
      history.replaceState(null, '', '/daily');
    }
  }, []);

  /* Rolled over while the page sat open: reload rather than quietly offering
     yesterday's challenge and a leaderboard nobody is on any more. */
  useEffect(() => {
    if (data && now >= data.resetsAt) location.reload();
  }, [data, now]);

  async function start() {
    setStarting(true);
    setError('');
    try {
      const res = await fetch('/api/daily/start', { method: 'POST' });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body.code) {
        setStarting(false);
        setError(body.error || 'Could not start the daily challenge. Try again.');
        // A 409 means somebody finished a run in another tab while this one sat
        // here; reloading shows the score rather than a button that won't work.
        if (res.status === 409) reload();
        return;
      }
      location.href = `/r/${body.code}`;
    } catch {
      setStarting(false);
      setError('Could not reach the server. Check your connection and try again.');
    }
  }

  return (
    <div className="page daily">
      <header className="page-top">
        <Wordmark />
        <span className="spacer" />
        {data && data.user && (
          <div className="whoami">
            <span className="whoami-name">{data.user.name}</span>
            <DiscordAvatar src={data.user.avatar} size={30} />
            <button type="button" className="btn-quiet small" onClick={signOut}>Sign out</button>
          </div>
        )}
      </header>

      <div className="daily-body">
        <section className="daily-main">
          <div>
            <h1 className="daily-title">Daily challenge</h1>
            <p className="daily-sub">
              {data ? localDate(data.day, { weekday: 'long', day: 'numeric', month: 'long' }) : ' '}
              {' · '}same five songs for everyone
            </p>
          </div>

          {!data && !loadError && <p className="hint"><Loader label="Loading today's challenge" /></p>}
          {data && (
            <DailyAction
              data={data}
              view={view}
              setView={setView}
              starting={starting}
              onStart={start}
            />
          )}
          {(error || loadError) && <p className="error" role="alert">{error || loadError}</p>}

          {data && (
            <div className="daily-reset">
              <span>Next daily in</span>
              <span className="mono daily-clock">{countdown(data.resetsAt, now)}</span>
            </div>
          )}
        </section>

        <section className="daily-boards" aria-labelledby="board-title">
          <div className="boards-head">
            <h2 id="board-title">Leaderboard</h2>
            <span className="spacer" />
            <div className="tabs" role="tablist" aria-label="Leaderboard">
              {BOARDS.map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={board === key}
                  className="tab"
                  onClick={() => setBoard(key)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          {data && <Board board={board} data={data} now={now} />}
        </section>
      </div>
    </div>
  );
}

/**
 * The one thing this page wants you to do right now.
 *
 * The possibilities are mutually exclusive by construction -- the server
 * decides which by what it puts in the payload, so this cannot end up showing
 * a Play button to somebody who has already played. Signed in, there is also a
 * look back at yesterday, which is its own view rather than another state:
 * whatever today looks like, yesterday is final.
 */
function DailyAction({ data, view, setView, starting, onStart }) {
  if (!data.available) {
    return (
      <div className="card">
        <p className="hint">The daily challenge is switched off on this server — it needs Discord sign-in configured.</p>
      </div>
    );
  }

  if (!data.user) {
    return (
      <div className="card">
        <p className="card-lead">
          The daily has one run per person and a global leaderboard, so it needs to know who you are.
          Signing in shares your Discord name and avatar, nothing else.
        </p>
        <a className="btn btn-lg btn-discord btn-block" href={`/auth/discord?returnTo=${encodeURIComponent('/daily')}`}>
          Sign in with Discord
        </a>
      </div>
    );
  }

  const tabs = (
    <div className="tabs small" role="tablist" aria-label="Your results">
      {[['today', 'Today'], ['yesterday', 'Yesterday']].map(([key, label]) => (
        <button key={key} type="button" role="tab" className="tab" aria-selected={view === key} onClick={() => setView(key)}>
          {label}
        </button>
      ))}
    </div>
  );

  if (view === 'yesterday') {
    const y = data.yesterday;
    const mine = y.played;
    return (
      <div className="card">
        {tabs}
        {mine ? <ResultStats mine={mine} /> : (
          <p className="hint">
            {y.songs.length ? "You didn't play yesterday's challenge. Here's what you missed:" : 'There was no challenge yesterday.'}
          </p>
        )}
        <RoundList roundMs={mine ? mine.roundMs : null} songs={y.songs.length ? y.songs : null} />
        {mine && <ShareButton day={y.day} result={mine} />}
      </div>
    );
  }

  if (data.played) {
    const mine = data.played;
    return (
      <div className="card">
        {tabs}
        <ResultStats mine={mine} />
        {/* The server sends today's titles only once your run is filed. They
            stay off the share line: that is still somebody else's puzzle. */}
        {data.songs && data.songs.length
          ? <RoundList roundMs={mine.roundMs} songs={data.songs} />
          : <SpeedCells roundMs={mine.roundMs} />}
        <ShareButton day={data.day} result={mine} />
      </div>
    );
  }

  if (data.resume) {
    return (
      <div className="card">
        {tabs}
        <p className="card-lead">
          You've got a run in progress and the clock is still going. Jump back in now.
        </p>
        <a className="btn btn-lg tone-tangerine btn-block" href={`/r/${data.resume}`}>Resume run</a>
      </div>
    );
  }

  return (
    <div className="card">
      {tabs}
      <p className="card-lead">
        Type the title before the clip runs out. One run a day, no restarts. Once you press play,
        finishing or leaving locks your score in.
      </p>
      <button type="button" className="btn btn-xl tone-tangerine btn-block" onClick={onStart} disabled={starting}>
        <BusyLabel busy={starting} label="Starting">{`Play today's ${data.rounds} songs`}</BusyLabel>
      </button>
    </div>
  );
}

function ResultStats({ mine }) {
  return (
    <div className="result-stats">
      <div className="stat">
        <span className="stat-label">Score</span>
        <span className="stat-value big">{num(mine.score)}</span>
      </div>
      <div className="stat">
        <span className="stat-label">Correct</span>
        <span className="stat-value">{mine.correct}/{mine.rounds}</span>
      </div>
      <div className="stat right">
        <span className="stat-label">Rank of {num(mine.of)}</span>
        <span className="stat-value butter">#{mine.rank}</span>
      </div>
    </div>
  );
}

/** One cell per round, coloured by how quickly it was solved. */
function SpeedCells({ roundMs }) {
  if (!Array.isArray(roundMs) || !roundMs.length) return null;
  return (
    <ol className="speed-cells" aria-label="Your rounds">
      {roundMs.map((ms, i) => (
        <li key={i} className={`speed-cell ${speed(ms)}`}>
          <span className="mono">{ms == null ? '—' : `${(ms / 1000).toFixed(1)}s`}</span>
          <span className="speed-word">{ms == null ? 'missed' : speed(ms) === 'fast' ? 'fast' : 'slow'}</span>
        </li>
      ))}
    </ol>
  );
}

/**
 * One row per round: the song when it can be shown, the time when there is one.
 * Either input can be missing -- a run from before round times were kept has
 * no times, and a day nobody played has no result -- and the list is built from
 * whichever is there.
 */
function RoundList({ roundMs, songs }) {
  const count = songs ? songs.length : (roundMs ? roundMs.length : 0);
  if (!count) return null;
  return (
    <ol className="round-list">
      {Array.from({ length: count }, (_, i) => {
        const song = songs && songs[i];
        const ms = roundMs ? roundMs[i] : undefined;
        return (
          <li key={i}>
            <span className="n">{i + 1}</span>
            <span className="song">
              <b>{song ? song.title : `Round ${i + 1}`}</b>
              {song && <span>{song.artist}</span>}
            </span>
            {roundMs && (
              <span className={`time ${speed(ms)}`}>{ms == null ? 'miss' : `${(ms / 1000).toFixed(1)}s`}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function ShareButton({ day, result }) {
  const [label, setLabel] = useState('Share your result');
  useEffect(() => {
    if (label === 'Share your result') return undefined;
    const t = setTimeout(() => setLabel('Share your result'), 2000);
    return () => clearTimeout(t);
  }, [label]);
  return (
    <button
      type="button"
      className="btn btn-lg tone-cream btn-block"
      onClick={async () => setLabel((await copyText(shareText(day, result))) ? 'Copied!' : "Couldn't copy, try again")}
    >
      <ShareIcon width="20" height="20" />
      {label}
    </button>
  );
}

/**
 * A board fetched on demand, for stepping back through the history. The live
 * ones came with the page, so they are used as they are; every earlier one is
 * asked for once and remembered for as long as the page is open.
 */
function useBoardRows(span, start, data) {
  const live = span === 'day' ? start === data.day : start === data.weekStart;
  const cache = useRef(new Map());
  const key = `${span}:${start}`;
  const [, rerender] = useState(0);

  useEffect(() => {
    if (live || cache.current.has(key)) return undefined;
    let cancelled = false;
    fetch(`/api/daily/leaderboard?span=${span}&day=${start}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((body) => { cache.current.set(key, body.rows || []); })
      .catch(() => { cache.current.set(key, null); })
      .finally(() => { if (!cancelled) rerender((n) => n + 1); });
    return () => { cancelled = true; };
  }, [live, key, span, start]);

  if (live) return { rows: span === 'day' ? data.boards.today : data.boards.week, live };
  return { rows: cache.current.has(key) ? cache.current.get(key) : undefined, live };
}

function Board({ board, data, now }) {
  // Where each stepper is, as the first day of the period it shows. Kept per
  // span, so flicking between Day and Week does not lose your place.
  const [starts, setStarts] = useState({ day: data.day, week: data.weekStart });

  if (board === 'allTime') {
    return <BoardList rows={data.boards.allTime} span="allTime" data={data} empty={EMPTY_BOARD.allTime} />;
  }

  const span = board;
  const start = starts[span];
  const step = span === 'day' ? 1 : 7;
  const current = span === 'day' ? data.day : data.weekStart;
  const earliest = data.firstDay ? (span === 'day' ? data.firstDay : weekStart(data.firstDay)) : current;
  const move = (dir) => setStarts((s) => ({ ...s, [span]: shiftDay(s[span], dir * step) }));
  const { name, note } = periodLabel(span, start, data, now);

  return (
    <BoardBody span={span} start={start} data={data}>
      <div className="board-period">
        <button
          type="button"
          className="icon-btn"
          aria-label={span === 'day' ? 'Previous day' : 'Previous week'}
          disabled={start <= earliest}
          onClick={() => move(-1)}
        >
          <ChevronLeftIcon width="20" height="20" />
        </button>
        <div className="board-period-name" aria-live="polite">
          <b>{name}</b>
          <span>{note}</span>
        </div>
        <button
          type="button"
          className="icon-btn"
          aria-label={span === 'day' ? 'Next day' : 'Next week'}
          disabled={start >= current}
          onClick={() => move(1)}
        >
          <ChevronRightIcon width="20" height="20" />
        </button>
      </div>
    </BoardBody>
  );
}

/* The period's rows, under whatever heads them. */
function BoardBody({ span, start, data, children }) {
  const { rows, live } = useBoardRows(span, start, data);
  return (
    <>
      {children}
      {rows === undefined
        ? <p className="hint"><Loader label="Loading the leaderboard" /></p>
        : rows === null
          ? <p className="hint">Could not load that leaderboard. Try again in a moment.</p>
          : <BoardList rows={rows} span={span} data={data} empty={EMPTY_BOARD[live ? 'live' : 'past'][span]} />}
    </>
  );
}

function BoardList({ rows, span, data, empty }) {
  const meId = data.user ? data.user.id : null;
  if (!rows.length) return <p className="hint">{empty}</p>;
  return (
    <ol className="board-list">
      {rows.map((entry, i) => (
        <li key={entry.id} className={entry.id === meId ? 'me' : ''}>
          <span className={`rank rank-${i + 1}`}>{i + 1}</span>
          <DiscordAvatar src={entry.avatar} size={34} />
          <span className="who">{entry.id === meId ? `${entry.name} (you)` : entry.name}</span>
          {/* The multi-day boards carry a days count the daily ones have no
              room for and no meaning for. */}
          <span className="meta">
            {span === 'day' ? `${entry.correct}/${entry.rounds}` : plural(entry.days, 'day')}
          </span>
          <span className="score">{num(entry.score)}</span>
        </li>
      ))}
    </ol>
  );
}
