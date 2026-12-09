const HOST = 'https://www.seaandtea.com';
const SHARE_IMAGE = `${HOST}/images/logo.webp`;

const privacySections = [
  {
    heading: 'Who we are',
    paragraphs: [
      'Sea & Tea runs www.seaandtea.com. Privacy questions go through the contact page. The address published there is the one we answer.'
    ]
  },
  {
    heading: 'What we collect',
    paragraphs: [
      'If you register, we store your name, email address, and password. Guides and agencies can add a public profile, including a photo and a description of their work.',
      'Messages you send to a guide are stored so the conversation stays available to both of you. The contact form sends your name, email, subject, and message to the address published on the contact page.'
    ]
  },
  {
    heading: 'How we use it',
    paragraphs: [
      'We use this information to run the site, show public guide and experience pages, deliver messages, and reply to you. We do not sell personal information.',
      'A tour price is agreed with the guide. Sea & Tea does not take payment for tours, so we do not store card details for a tour.'
    ]
  },
  {
    heading: 'Your request',
    paragraphs: [
      'Use the contact page to ask for a copy of your account information or to ask us to delete it.'
    ]
  }
];

const termsSections = [
  {
    heading: 'The site',
    paragraphs: [
      'Sea & Tea lists experiences, guides, articles, and shop goods for Sri Lanka. Using the site means you agree to these terms.'
    ]
  },
  {
    heading: 'Arranging a tour',
    paragraphs: [
      'Choose an experience, register, and message the guide. The guide confirms the date and the price. Sea & Tea does not take payment for tours and does not issue refunds for them. Any change is arranged with the guide.',
      'Tour prices are stored in US dollars. A rupee amount on a card is a display guide. The experience list filters on the dollar price.'
    ]
  },
  {
    heading: 'Reviews',
    paragraphs: [
      'A tour shows a review only after a traveler leaves one. We do not publish a traveler count or a satisfaction rate that those reviews do not support.'
    ]
  },
  {
    heading: 'Accounts',
    paragraphs: [
      'Keep your login to yourself. Information you put on a public profile can be read by anyone who visits the site.',
      'Questions about these terms go through the contact page.'
    ]
  }
];

const PAGES = {
  home: {
    path: '/',
    heading: 'Discover Sri Lanka through sea, tea, and local experiences',
    title: 'Sea & Tea — Sri Lanka tours with local guides',
    description: 'Tea country, beaches, wildlife, and temples with local guides in Sri Lanka. Message a guide to arrange the trip. Sea & Tea does not take payment.',
    image: SHARE_IMAGE
  },
  tours: {
    path: '/tours',
    heading: 'Experiences in Sri Lanka',
    title: 'Experiences in Sri Lanka | Sea & Tea',
    description: 'Experiences with local guides across Sri Lanka. The guide confirms the date and the price. Sea & Tea does not take payment.',
    image: SHARE_IMAGE
  },
  guides: {
    path: '/guides',
    heading: 'Local guides in Sri Lanka',
    title: 'Local guides in Sri Lanka | Sea & Tea',
    description: 'Verified local guides in Sri Lanka. Register and message a guide to arrange a trip. Payment stays between you and the guide.',
    image: SHARE_IMAGE
  },
  shop: {
    path: '/shop',
    heading: 'Sri Lankan shop',
    title: 'Sri Lankan shop | Sea & Tea',
    description: 'Ceylon tea, spices, and handcrafted goods from Sri Lanka, listed separately from tours with local guides.',
    image: SHARE_IMAGE
  },
  articles: {
    path: '/articles',
    heading: 'Journal',
    title: 'Journal | Sea & Tea',
    description: 'Stories from Sri Lanka: tea country, the coast, and the people who live here.',
    image: SHARE_IMAGE
  },
  about: {
    path: '/about',
    heading: 'About Sea & Tea',
    title: 'About Sea & Tea | Local guides in Sri Lanka',
    description: 'Sea & Tea connects travelers with local guides in Sri Lanka. You message the guide to arrange the trip. The site does not take payment.',
    image: SHARE_IMAGE
  },
  contact: {
    path: '/contact',
    heading: 'Contact Sea & Tea',
    title: 'Contact Sea & Tea',
    description: 'Write to Sea & Tea about a guide, a tour, or an order. The contact page lists the current email, phone, and address.',
    image: SHARE_IMAGE
  },
  privacy: {
    path: '/privacy',
    heading: 'Privacy policy',
    title: 'Privacy policy | Sea & Tea',
    description: 'How Sea & Tea handles your account, messages, and the contact form.',
    image: SHARE_IMAGE,
    sections: privacySections
  },
  terms: {
    path: '/terms',
    heading: 'Terms of use',
    title: 'Terms of use | Sea & Tea',
    description: 'How arranging a tour works on Sea & Tea. The site does not take payment for tours.',
    image: SHARE_IMAGE,
    sections: termsSections
  }
};

const SITEMAP_PATHS = [
  { path: '/', changefreq: 'daily', priority: '1.0' },
  { path: '/tours', changefreq: 'daily', priority: '0.9' },
  { path: '/guides', changefreq: 'daily', priority: '0.9' },
  { path: '/shop', changefreq: 'weekly', priority: '0.8' },
  { path: '/articles', changefreq: 'weekly', priority: '0.8' },
  { path: '/things-to-do', changefreq: 'weekly', priority: '0.8' },
  { path: '/events', changefreq: 'weekly', priority: '0.8' },
  { path: '/agencies', changefreq: 'weekly', priority: '0.7' },
  { path: '/about', changefreq: 'monthly', priority: '0.6' },
  { path: '/contact', changefreq: 'monthly', priority: '0.5' },
  { path: '/privacy', changefreq: 'yearly', priority: '0.3' },
  { path: '/terms', changefreq: 'yearly', priority: '0.3' }
];

module.exports = {
  HOST,
  SHARE_IMAGE,
  PAGES,
  SITEMAP_PATHS
};
