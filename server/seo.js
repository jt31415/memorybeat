'use strict';

/**
 * What search engines and link previews see.
 *
 * The client is one index.html for every page, so on its own each page would
 * carry the same title and no canonical URL. The server fills those in per
 * page before sending it: the title and description, a canonical link, Open
 * Graph tags for link previews, and structured data describing the game.
 * Room links are marked noindex -- a room lasts as long as a game does, and
 * a search result pointing at one would land on "this room does not exist".
 *
 * The origin comes from PUBLIC_URL (see auth.origin) so the canonical URLs
 * name the real domain even behind a proxy.
 */

const fs = require('fs');
const auth = require('./auth');
// The home page's FAQ, shared with the client so the two never disagree.
const FAQ = require('../shared/faq.json');

const SITE_NAME = 'MemoryBeat';

const PAGES = {
  home: {
    path: '/',
    title: 'MemoryBeat — Name That Song, Multiplayer Music Quiz',
    description: 'A free multiplayer name-that-tune game. Hear a 30-second clip and '
      + 'type the song title before your friends do. Play solo, create a room and '
      + 'share the link, or take on the daily challenge.'
  },
  daily: {
    path: '/daily',
    title: 'Daily Song Challenge — MemoryBeat',
    description: 'Five songs, the same five for everyone, once a day. Name each '
      + 'track from a short clip as fast as you can and climb the global leaderboard.'
  },
  room: {
    title: 'Join a game — MemoryBeat',
    description: 'You have been invited to a MemoryBeat room. Hear a clip, name '
      + 'the song before anyone else.',
    noindex: true
  },
  solo: {
    title: 'Play solo — MemoryBeat',
    description: 'Somebody shared their MemoryBeat settings with you: the same '
      + 'songs, mode and rounds, ready to play on your own.',
    noindex: true
  }
};

/** The pages worth listing in the sitemap. */
const INDEXABLE = [PAGES.home, PAGES.daily];

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function structuredData(base) {
  return [{
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: SITE_NAME,
    url: `${base}/`,
    description: PAGES.home.description,
    applicationCategory: 'GameApplication',
    genre: 'Music quiz',
    operatingSystem: 'Any',
    browserRequirements: 'Requires JavaScript and audio playback.',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }
  }, {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map(({ q, a }) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a.join(' ') }
    }))
  }];
}

function headTags(page, req) {
  const base = auth.origin(req);
  const url = page.path ? `${base}${page.path}` : `${base}${req.path}`;
  const tags = [
    page.noindex
      ? '<meta name="robots" content="noindex" />'
      : `<link rel="canonical" href="${escapeHtml(url)}" />`,
    '<meta property="og:type" content="website" />',
    `<meta property="og:site_name" content="${SITE_NAME}" />`,
    `<meta property="og:title" content="${escapeHtml(page.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(page.description)}" />`,
    `<meta property="og:url" content="${escapeHtml(url)}" />`,
    '<meta name="twitter:card" content="summary" />',
    `<meta name="twitter:title" content="${escapeHtml(page.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(page.description)}" />`
  ];
  if (page === PAGES.home) {
    // `<` escaped so nothing in the JSON can close the script element.
    const json = JSON.stringify(structuredData(base)).replace(/</g, '\\u003c');
    tags.push(`<script type="application/ld+json">${json}</script>`);
  }
  return tags.join('\n  ');
}

/**
 * index.html with one page's head filled in. The file is re-read each time --
 * it is small, and a rebuild of the client then shows up without a restart.
 */
function renderPage(indexPath, pageName, req) {
  const page = PAGES[pageName];
  const html = fs.readFileSync(indexPath, 'utf8');
  return html
    .replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(page.title)}</title>`)
    .replace(
      /(<meta name="description" content=")[^"]*(")/,
      `$1${escapeHtml(page.description)}$2`
    )
    .replace('<!-- seo -->', headTags(page, req));
}

function robots(req) {
  return [
    'User-agent: *',
    'Disallow: /api/',
    'Disallow: /a/',
    'Disallow: /auth/',
    '',
    `Sitemap: ${auth.origin(req)}/sitemap.xml`,
    ''
  ].join('\n');
}

function sitemap(req) {
  const base = auth.origin(req);
  const urls = INDEXABLE.map((p) => `  <url><loc>${escapeHtml(base + p.path)}</loc></url>`);
  return '<?xml version="1.0" encoding="UTF-8"?>\n'
    + '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + `${urls.join('\n')}\n`
    + '</urlset>\n';
}

/** robots.txt and sitemap.xml. */
function mount(app) {
  app.get('/robots.txt', (req, res) => res.type('text/plain').send(robots(req)));
  app.get('/sitemap.xml', (req, res) => res.type('application/xml').send(sitemap(req)));
}

module.exports = { mount, renderPage };
