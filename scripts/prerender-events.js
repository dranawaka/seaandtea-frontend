const fs = require('fs');
const path = require('path');
const seo = require('../src/modules/events/utils/seo');

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

function withMeta(template, { title, description, canonical, jsonLd, fallback }) {
  let html = template.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(title)}</title>`);
  const scripts = (Array.isArray(jsonLd) ? jsonLd : [jsonLd]).filter(Boolean)
    .map((item) => `<script type="application/ld+json">${seo.escapeJsonLd(item)}</script>`)
    .join('');
  const block = [
    `<meta name="description" content="${escapeHtml(description)}">`,
    `<link rel="canonical" href="${escapeHtml(canonical)}">`,
    `<meta property="og:title" content="${escapeHtml(title)}">`,
    `<meta property="og:description" content="${escapeHtml(description)}">`,
    `<meta property="og:url" content="${escapeHtml(canonical)}">`,
    `<meta property="og:type" content="website">`,
    scripts
  ].join('');
  html = html.replace('</head>', `${block}</head>`);
  return html.replace('<div id="root">', `<div id="root">${fallback}`);
}

async function main() {
  const api = process.env.REACT_APP_API_BASE_URL;
  if (!api) {
    console.warn('REACT_APP_API_BASE_URL is not set; skipping events prerender.');
    return;
  }
  const buildDir = path.join(__dirname, '..', 'build');
  const indexFile = path.join(buildDir, 'index.html');
  if (!fs.existsSync(indexFile)) {
    console.warn('build/index.html is missing; skipping events prerender.');
    return;
  }
  const base = api.replace(/\/$/, '');
  let entries;
  try {
    entries = await fetchJson(`${base}/events/sitemap`);
  } catch (error) {
    console.warn(`Events prerender skipped: ${error.message}`);
    return;
  }
  const template = fs.readFileSync(indexFile, 'utf8');
  const details = [];
  for (const entry of entries) {
    try {
      details.push(await fetchJson(`${base}/events/${entry.slug}`));
    } catch (error) {
      console.warn(`Skipped ${entry.slug}: ${error.message}`);
    }
  }
  const pages = [
    { dir: 'events', title: 'Events in Sri Lanka — festivals, perahera, concerts | Sea & Tea', description: 'Festivals, processions, concerts and matches in Sri Lanka.', path: '/events' },
    { dir: 'events/calendar', title: 'Events calendar | Sea & Tea', description: 'A month view of festivals and events in Sri Lanka.', path: '/events/calendar' }
  ];
  pages.forEach((page) => {
    const html = withMeta(template, {
      ...page,
      canonical: `${seo.HOST}${page.path}`,
      jsonLd: page.path === '/events' ? seo.buildItemListJsonLd(details) : null,
      fallback: `<main><h1>${escapeHtml(page.title)}</h1><p>${escapeHtml(page.description)}</p></main>`
    });
    const dir = path.join(buildDir, page.dir);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), html);
  });
  details.forEach((item) => {
    const occurrence = (item.occurrences || []).find((row) => ['CONFIRMED', 'RESCHEDULED', 'CANCELLED'].includes(row.dateStatus) && row.startDate);
    const html = withMeta(template, {
      title: `${item.name} | Sea & Tea`.slice(0, 60),
      description: (item.summary || '').slice(0, 155),
      canonical: `${seo.HOST}/events/${item.slug}`,
      jsonLd: seo.buildEventJsonLd(item, occurrence),
      fallback: `<main><h1>${escapeHtml(item.name)}</h1><p>${escapeHtml(item.summary || '')}</p><p>${escapeHtml(item.venueName || '')}</p><p><a href="/guides">Guides</a></p></main>`
    });
    const dir = path.join(buildDir, 'events', item.slug);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), html);
  });
  const urls = [`${seo.HOST}/events`, `${seo.HOST}/events/calendar`, ...details.map((item) => `${seo.HOST}/events/${item.slug}`)];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((loc) => `  <url><loc>${escapeHtml(loc)}</loc><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod></url>`).join('\n')}\n</urlset>\n`;
  fs.writeFileSync(path.join(buildDir, 'sitemap-events.xml'), xml);
  console.log(`Prerendered ${details.length + pages.length} event pages.`);
}

if (require.main === module) {
  main().catch((error) => {
    console.warn(error.message || error);
  });
}

module.exports = { escapeHtml, withMeta };
