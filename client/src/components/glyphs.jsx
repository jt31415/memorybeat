/*
 * Every mark in the app. The music symbols are real glyphs from Google's Noto
 * Music face (loaded, subset to just these characters, in index.html) rather
 * than drawn here -- a typeface's notes are engraved properly, and they take
 * the colour and size of whatever they sit in like any other text. The
 * interface icons are Lucide's.
 */

import {
  ArrowDown, CalendarDays, Check, ChevronLeft, ChevronRight, Copy, Crown, Flame, Keyboard, LayoutGrid, Link, ListMusic, Lock,
  Play, Plus, Repeat, Settings, Share, Shuffle, Sparkles, UserRound, UserRoundGroup, Users, Volume1,
  Volume2, VolumeX, X
} from 'lucide-react';

const musicGlyph = (char) => function MusicGlyph({ className = '', style }) {
  return <span className={`music-glyph ${className}`} style={style} aria-hidden="true">{char}</span>;
};

export const EighthNote = musicGlyph('♪');   // ♪
export const BeamedNotes = musicGlyph('♫');  // ♫
export const Sixteenths = musicGlyph('♬');   // ♬
export const Sharp = musicGlyph('♯');        // ♯
export const Flat = musicGlyph('♭');         // ♭

/** The level-meter bars that have always been the logo. */
export function LogoBars({ className = '', count = 3 }) {
  return (
    <span className={`logo-bars ${className}`} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => <i key={i} />)}
    </span>
  );
}

/** The one loading mark: three of the logo's bars bouncing in turn. It takes
 *  the colour and size of the text it sits in. */
export function Loader({ label = 'Loading', className = '' }) {
  return (
    <span className={`loader ${className}`} role="img" aria-label={label}>
      <i /><i /><i />
    </span>
  );
}

/* The four answer marks, in card order. A card is its colour *and* its mark,
   so nobody is relying on hue alone to tell them apart -- and "the sharp one"
   is easy to say out loud. */
export const CHOICE_MARKS = [
  { Glyph: EighthNote, name: 'eighth note', tone: 'tangerine' },
  { Glyph: BeamedNotes, name: 'beamed notes', tone: 'aqua' },
  { Glyph: Sharp, name: 'sharp', tone: 'butter' },
  { Glyph: Flat, name: 'flat', tone: 'rose' }
];

/* Interface icons come from Lucide (ISC licence, lucide.dev), drawn a touch
   heavier than its default so they sit with the app's bold type. They are
   aliased here under the app's own names, so a call site never has to know
   which pack an icon came from. */
const lucide = (Glyph, defaults = {}) => function AppIcon(p) {
  return <Glyph strokeWidth={2.5} {...defaults} {...p} />;
};

const solid = { fill: 'currentColor' };

export const PlayIcon = lucide(Play, solid);
export const PlusIcon = lucide(Plus, { strokeWidth: 3 });
export const CheckIcon = lucide(Check, { strokeWidth: 3 });
export const CrossIcon = lucide(X, { strokeWidth: 3 });
export const CopyIcon = lucide(Copy);
export const LinkIcon = lucide(Link);
export const ShareIcon = lucide(Share);
export const DownIcon = lucide(ArrowDown, { strokeWidth: 3 });
export const ChevronLeftIcon = lucide(ChevronLeft, { strokeWidth: 3 });
export const ChevronRightIcon = lucide(ChevronRight, { strokeWidth: 3 });
export const KeyboardIcon = lucide(Keyboard);
export const GridIcon = lucide(LayoutGrid);
export const CrownIcon = lucide(Crown, solid);
export const FlameIcon = lucide(Flame, solid);
export const SongsIcon = lucide(ListMusic);
export const RoundsIcon = lucide(Repeat);
export const ShuffleIcon = lucide(Shuffle);
export const PlayersIcon = lucide(Users);
export const LockIcon = lucide(Lock);
export const SettingsIcon = lucide(Settings);
export const DailyIcon = lucide(CalendarDays);
export const SoloIcon = lucide(UserRound);
export const FriendsIcon = lucide(UserRoundGroup);
export const SparkleIcon = lucide(Sparkles, solid);

const VOLUME = { off: VolumeX, high: Volume2 };
export function VolumeIcon({ level, ...p }) {
  const Glyph = VOLUME[level] || Volume1;
  return <Glyph strokeWidth={2.2} {...p} />;
}
