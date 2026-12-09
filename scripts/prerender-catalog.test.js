const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { applyHead, buildSitemap, escapeHtml, HOST } = require('./prerender-catalog');
const { siteJsonLd } = require('../src/shared/seo/google');
const { PAGES } = require('../src/shared/seo/publicPages');

const template = '<!DOCTYPE html><html><head><title>Old</title><meta name="description" content="Old desc"></head><body><div id="root"></div></body></html>';
const html = applyHead(template, {
  title: 'Experiences in Sri Lanka | Sea & Tea',
  description: 'Local guides. Sea & Tea does not take payment.',
  canonical: `${HOST}/tours`,
  image: '/images/logo.webp'
});

assert.strictEqual(escapeHtml(`<b>&"'</b>`), '&lt;b&gt;&amp;&quot;&#39;&lt;/b&gt;');
assert(html.includes('<title>Experiences in Sri Lanka | Sea &amp; Tea</title>'));
assert(html.includes('content="Local guides. Sea &amp; Tea does not take payment."'));
assert(html.includes(`content="${HOST}/images/logo.webp"`));
assert(html.includes(`href="${HOST}/tours"`));
assert(html.includes('name="googlebot"'));
assert(html.includes('max-image-preview:large'));
assert(html.includes('property="og:site_name"'));
assert(!html.includes('Old desc'));
assert(!html.includes('<title>Old</title>'));

const xml = buildSitemap([
  { loc: `${HOST}/tour/12`, changefreq: 'weekly', priority: '0.8' },
  { loc: `${HOST}/articles/3`, changefreq: 'weekly', priority: '0.6' },
  { loc: 'https://seaandtea.com/tour/9', changefreq: 'weekly', priority: '0.8' },
  { loc: `${HOST}/tour/sample-beach-tour`, changefreq: 'weekly', priority: '0.8' }
]);
assert(xml.includes(`${HOST}/shop`));
assert(xml.includes(`${HOST}/articles`));
assert(xml.includes(`${HOST}/articles/3`));
assert(xml.includes(`${HOST}/tour/12`));
assert(xml.includes(`${HOST}/privacy`));
assert(xml.includes(`${HOST}/terms`));
assert(!xml.includes('https://seaandtea.com/'));
assert(!xml.includes('sample-'));

const index = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
assert(index.includes(escapeHtml(PAGES.home.title)));
assert(index.includes(escapeHtml(PAGES.home.description)));
assert(index.includes(PAGES.home.image));
assert(index.includes(`<script type="application/ld+json" id="seo-site">${JSON.stringify(siteJsonLd())}</script>`));
assert(index.includes('name="googlebot"'));
assert(PAGES.home.title.length <= 60);
assert(PAGES.home.description.length <= 155);

console.log('catalog prerender helpers ok');
