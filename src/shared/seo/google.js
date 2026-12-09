const { HOST, SHARE_IMAGE, PAGES } = require('./publicPages');

const SITE_NAME = 'Sea & Tea';
const INDEX_ROBOTS = 'index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1';

function siteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${HOST}/#organization`,
        name: SITE_NAME,
        url: `${HOST}/`,
        logo: {
          '@type': 'ImageObject',
          url: SHARE_IMAGE
        },
        description: PAGES.home.description,
        email: 'info@seaandtea.com',
        areaServed: {
          '@type': 'Country',
          name: 'Sri Lanka'
        },
        sameAs: [
          'https://www.facebook.com/seaandtea',
          'https://www.instagram.com/seaandteacom'
        ]
      },
      {
        '@type': 'WebSite',
        '@id': `${HOST}/#website`,
        url: `${HOST}/`,
        name: SITE_NAME,
        description: PAGES.home.description,
        inLanguage: 'en',
        publisher: { '@id': `${HOST}/#organization` }
      }
    ]
  };
}

function breadcrumbJsonLd(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: (items || []).filter((item) => item && item.name && item.url).map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url
    }))
  };
}

module.exports = {
  SITE_NAME,
  INDEX_ROBOTS,
  siteJsonLd,
  breadcrumbJsonLd
};
