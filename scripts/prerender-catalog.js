const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { HOST, SHARE_IMAGE, PAGES, SITEMAP_PATHS } = require('../src/shared/seo/publicPages');
const { INDEX_ROBOTS, SITE_NAME, breadcrumbJsonLd } = require('../src/shared/seo/google');

const DEFAULT_API = 'https://seaandtea-api.vercel.app/api/v1';

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function clamp(value, max) {
  const text = String(value || '').replace(/\s+/g, ' ').trim();
  return text.length > max ? text.slice(0, max) : text;
}

function absoluteImage(value) {
  if (!value || typeof value !== 'string') return SHARE_IMAGE;
  if (value.startsWith('https://') || value.startsWith('http://')) return value;
  if (value.startsWith('//')) return `https:${value}`;
  if (value.startsWith('/')) return `${HOST}${value}`;
  return SHARE_IMAGE;
}

function upsert(html, pattern, tag) {
  if (pattern.test(html)) return html.replace(pattern, tag);
  return html.replace('</head>', `${tag}</head>`);
}

function applyHead(html, meta) {
  const title = clamp(meta.title, 60);
  const description = clamp(meta.description, 155);
  const image = absoluteImage(meta.image);
  let next = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(title)}</title>`);
  next = upsert(next, /<meta\s+name=["']description["'][\s\S]*?>/i, `<meta name="description" content="${escapeHtml(description)}">`);
  if (meta.canonical) {
    next = upsert(next, /<link\s+rel=["']canonical["'][\s\S]*?>/i, `<link rel="canonical" href="${escapeHtml(meta.canonical)}">`);
  }
  const properties = {
    'og:title': title,
    'og:description': description,
    'og:url': meta.canonical || '',
    'og:image': image,
    'og:type': 'website',
    'og:site_name': SITE_NAME,
    'og:locale': 'en_US'
  };
  Object.keys(properties).forEach((key) => {
    next = upsert(next, new RegExp(`<meta\\s+property=["']${key}["'][\\s\\S]*?>`, 'i'), `<meta property="${key}" content="${escapeHtml(properties[key])}">`);
  });
  const robots = meta.robots || INDEX_ROBOTS;
  const names = {
    'twitter:card': 'summary_large_image',
    'twitter:title': title,
    'twitter:description': description,
    'twitter:image': image,
    robots,
    googlebot: robots
  };
  Object.keys(names).forEach((key) => {
    next = upsert(next, new RegExp(`<meta\\s+name=["']${key}["'][\\s\\S]*?>`, 'i'), `<meta name="${key}" content="${escapeHtml(names[key])}">`);
  });
  if (meta.jsonLd) {
    const json = JSON.stringify(meta.jsonLd).replace(/</g, '\\u003c').replace(/&/g, '\\u0026');
    const tag = `<script type="application/ld+json" id="seo-page">${json}</script>`;
    next = upsert(next, /<script\s+type=["']application\/ld\+json["']\s+id=["']seo-page["'][\s\S]*?<\/script>/i, tag);
  }
  return next;
}

function renderPage(template, meta, fallback) {
  const html = applyHead(template, meta);
  if (!fallback) return html;
  return html.replace('<div id="root">', `<div id="root">${fallback}`);
}

function documentFallback(page) {
  const sections = (page.sections || []).map((section) => (
    `<section><h2>${escapeHtml(section.heading)}</h2>${section.paragraphs.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join('')}</section>`
  )).join('');
  return `<main><h1>${escapeHtml(page.heading)}</h1><p>${escapeHtml(page.description)}</p>${sections}</main>`;
}

function buildSitemap(extra = [], today = new Date().toISOString().slice(0, 10)) {
  const seen = new Set();
  const rows = [];
  const push = (loc, changefreq, priority, lastmod) => {
    if (!loc.startsWith(`${HOST}/`) || loc.includes('sample-') || seen.has(loc)) return;
    seen.add(loc);
    rows.push({ loc, lastmod: lastmod || today, changefreq, priority });
  };
  SITEMAP_PATHS.forEach((item) => push(`${HOST}${item.path === '/' ? '/' : item.path}`, item.changefreq, item.priority, today));
  extra.forEach((item) => push(item.loc, item.changefreq || 'weekly', item.priority || '0.6', item.lastmod || today));
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.map((row) => `  <url>\n    <loc>${escapeHtml(row.loc)}</loc>\n    <lastmod>${row.lastmod}</lastmod>\n    <changefreq>${row.changefreq}</changefreq>\n    <priority>${row.priority}</priority>\n  </url>`).join('\n')}\n</urlset>\n`;
}

function day(value, today) {
  if (!value) return today;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return today;
  return date.toISOString().slice(0, 10);
}

async function fetchJson(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
    return response.json();
  } catch (error) {
    const code = error.cause && error.cause.code;
    if (code !== 'UNABLE_TO_VERIFY_LEAF_SIGNATURE' && code !== 'UNABLE_TO_GET_ISSUER_CERT_LOCALLY') throw error;
    const result = spawnSync('curl', ['-fsS', url], { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 });
    if (result.status !== 0 || !result.stdout) throw error;
    return JSON.parse(result.stdout);
  } finally {
    clearTimeout(timer);
  }
}

async function fetchPages(urlForPage) {
  const items = [];
  for (let page = 0; page < 20; page += 1) {
    const data = await fetchJson(urlForPage(page));
    const content = Array.isArray(data) ? data : (data.content || []);
    if (!content.length) break;
    items.push(...content);
    const last = data.last === true || (data.totalPages != null && page + 1 >= data.totalPages);
    if (last || Array.isArray(data)) break;
  }
  return items;
}

function tourImage(tour) {
  const images = Array.isArray(tour.images) ? tour.images : [];
  const primary = images.find((image) => image && image.isPrimary) || images[0];
  return absoluteImage((primary && primary.imageUrl) || tour.primaryImageUrl);
}

function guideLabel(guide) {
  const person = [guide.userFirstName, guide.userLastName].filter(Boolean).join(' ').trim();
  return guide.companyName || person || 'Local guide';
}

function writeRoute(buildDir, routePath, html) {
  if (routePath === '/') {
    fs.writeFileSync(path.join(buildDir, 'index.html'), html);
    return;
  }
  const dir = path.join(buildDir, routePath.replace(/^\//, ''));
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html);
}

async function loadCatalog(api) {
  const base = api.replace(/\/$/, '');
  let tours = [];
  let toursLoaded = false;
  try {
    const verified = await fetchJson(`${base}/tours/public/verified`);
    tours = Array.isArray(verified) ? verified : (verified.content || []);
    toursLoaded = true;
  } catch (error) {
    console.warn(`Verified tour list skipped: ${error.message}`);
    try {
      tours = await fetchPages((page) => `${base}/tours?page=${page}&size=50&sortBy=createdAt&sortDirection=desc`);
      toursLoaded = true;
    } catch (listError) {
      console.warn(`Tour list skipped: ${listError.message}`);
    }
  }
  let guides = [];
  try {
    guides = await fetchPages((page) => `${base}/guides/verified/paginated?page=${page}&size=50`);
  } catch (error) {
    console.warn(`Guide list skipped: ${error.message}`);
  }
  let articles = [];
  try {
    articles = await fetchPages((page) => `${base}/news?page=${page}&size=50`);
  } catch (error) {
    console.warn(`Article list skipped: ${error.message}`);
  }
  return { tours, guides, articles, toursLoaded };
}

function writeSitemap(file, xml, toursLoaded) {
  if (!toursLoaded && fs.existsSync(file)) {
    const previous = fs.readFileSync(file, 'utf8');
    if (previous.includes(`${HOST}/tour/`) && !previous.includes('sample-')) {
      console.warn(`Kept existing tour URLs in ${path.basename(file)} because the tour list could not be loaded.`);
      return;
    }
  }
  fs.writeFileSync(file, xml);
}

function catalogEntries(catalog, today) {
  const entries = [];
  catalog.tours.forEach((tour) => {
    if (!tour || tour.id == null) return;
    entries.push({
      loc: `${HOST}/tour/${tour.id}`,
      lastmod: day(tour.updatedAt || tour.createdAt, today),
      changefreq: 'weekly',
      priority: '0.8'
    });
  });
  catalog.guides.forEach((guide) => {
    if (!guide || guide.id == null) return;
    entries.push({
      loc: `${HOST}/guide/${guide.id}`,
      lastmod: day(guide.updatedAt, today),
      changefreq: 'weekly',
      priority: '0.7'
    });
  });
  catalog.articles.forEach((article) => {
    if (!article || article.id == null) return;
    entries.push({
      loc: `${HOST}/articles/${article.id}`,
      lastmod: day(article.updatedAt || article.createdAt, today),
      changefreq: 'weekly',
      priority: '0.6'
    });
  });
  return entries;
}

async function main() {
  const api = process.env.REACT_APP_API_BASE_URL || DEFAULT_API;
  const today = new Date().toISOString().slice(0, 10);
  let catalog = { tours: [], guides: [], articles: [], toursLoaded: false };
  try {
    catalog = await loadCatalog(api);
  } catch (error) {
    console.warn(`Catalog prerender used static pages only: ${error.message}`);
  }
  const xml = buildSitemap(catalogEntries(catalog, today), today);
  const publicSitemap = path.join(__dirname, '..', 'public', 'sitemap.xml');
  writeSitemap(publicSitemap, xml, catalog.toursLoaded);
  const buildDir = path.join(__dirname, '..', 'build');
  const indexFile = path.join(buildDir, 'index.html');
  if (!fs.existsSync(indexFile)) {
    console.warn('build/index.html is missing; wrote public/sitemap.xml only.');
    return;
  }
  const template = applyHead(fs.readFileSync(indexFile, 'utf8'), {
    ...PAGES.home,
    canonical: `${HOST}/`
  });
  fs.writeFileSync(indexFile, template);
  ['tours', 'guides', 'shop', 'articles', 'about', 'contact', 'privacy', 'terms'].forEach((key) => {
    const page = PAGES[key];
    writeRoute(buildDir, page.path, renderPage(template, {
      ...page,
      canonical: `${HOST}${page.path}`
    }, documentFallback(page)));
  });
  catalog.tours.forEach((tour) => {
    if (!tour || tour.id == null || !tour.title) return;
    const canonical = `${HOST}/tour/${tour.id}`;
    const description = tour.description || `${tour.title} with a local guide in Sri Lanka. Message the guide to arrange the trip.`;
    writeRoute(buildDir, `/tour/${tour.id}`, renderPage(template, {
      title: `${tour.title} | Sea & Tea`,
      description,
      canonical,
      image: tourImage(tour),
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'TouristTrip',
          name: tour.title,
          description: clamp(description, 155),
          url: canonical,
          image: tourImage(tour),
          provider: { '@id': `${HOST}/#organization` }
        },
        breadcrumbJsonLd([
          { name: 'Home', url: `${HOST}/` },
          { name: 'Experiences', url: `${HOST}/tours` },
          { name: tour.title, url: canonical }
        ])
      ]
    }, `<main><h1>${escapeHtml(tour.title)}</h1><p>${escapeHtml(clamp(description, 155))}</p><p><a href="/tours">All experiences</a></p></main>`));
  });
  catalog.guides.forEach((guide) => {
    if (!guide || guide.id == null) return;
    const name = guideLabel(guide);
    const canonical = `${HOST}/guide/${guide.id}`;
    const description = guide.bio || `${name} is a local guide in Sri Lanka. Message them to arrange a trip. Sea & Tea does not take payment.`;
    writeRoute(buildDir, `/guide/${guide.id}`, renderPage(template, {
      title: `${name} | Sea & Tea`,
      description,
      canonical,
      image: guide.profilePictureUrl,
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'Person',
          name,
          description: clamp(description, 155),
          url: canonical,
          image: absoluteImage(guide.profilePictureUrl),
          jobTitle: 'Local guide',
          worksFor: { '@id': `${HOST}/#organization` }
        },
        breadcrumbJsonLd([
          { name: 'Home', url: `${HOST}/` },
          { name: 'Guides', url: `${HOST}/guides` },
          { name, url: canonical }
        ])
      ]
    }, `<main><h1>${escapeHtml(name)}</h1><p>${escapeHtml(clamp(description, 155))}</p><p><a href="/guides">All guides</a></p></main>`));
  });
  catalog.articles.forEach((article) => {
    if (!article || article.id == null || !article.title) return;
    const canonical = `${HOST}/articles/${article.id}`;
    const description = article.excerpt || article.bodySummary || article.title;
    writeRoute(buildDir, `/articles/${article.id}`, renderPage(template, {
      title: `${article.title} | Sea & Tea`,
      description,
      canonical,
      image: article.coverImageUrl,
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: article.title,
          description: clamp(description, 155),
          mainEntityOfPage: canonical,
          image: absoluteImage(article.coverImageUrl),
          author: { '@id': `${HOST}/#organization` },
          publisher: { '@id': `${HOST}/#organization` }
        },
        breadcrumbJsonLd([
          { name: 'Home', url: `${HOST}/` },
          { name: 'Journal', url: `${HOST}/articles` },
          { name: article.title, url: canonical }
        ])
      ]
    }, `<main><h1>${escapeHtml(article.title)}</h1><p>${escapeHtml(clamp(description, 155))}</p><p><a href="/articles">All articles</a></p></main>`));
  });
  fs.writeFileSync(path.join(buildDir, '404.html'), renderPage(template, {
    title: 'Page not found | Sea & Tea',
    description: 'This page does not exist on Sea & Tea.',
    image: SHARE_IMAGE,
    robots: 'noindex'
  }, '<main><h1>Page not found</h1><p>That address is not a page on Sea &amp; Tea.</p><p><a href="/">Home</a></p></main>'));
  writeSitemap(path.join(buildDir, 'sitemap.xml'), xml, catalog.toursLoaded);
  console.log(`Catalog prerender: ${catalog.tours.length} tours, ${catalog.guides.length} guides, ${catalog.articles.length} articles.`);
}

if (require.main === module) {
  main().catch((error) => {
    console.warn(error.message || error);
  });
}

module.exports = {
  escapeHtml,
  applyHead,
  buildSitemap,
  renderPage,
  absoluteImage,
  HOST
};
