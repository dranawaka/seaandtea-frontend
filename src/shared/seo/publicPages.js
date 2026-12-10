const HOST = 'https://www.seaandtea.com';
const SHARE_IMAGE = `${HOST}/images/logo.webp`;

const privacySections = [
  {
    heading: 'Who we are',
    paragraphs: [
      'Sea & Tea runs www.seaandtea.com. This policy was last updated on 9 December 2026. Privacy questions go through the contact page. The address published there is the one we answer.'
    ]
  },
  {
    heading: 'What we collect',
    paragraphs: [
      'If you register with an email, we store your name, email address, and password. If you continue with Google, we store the name, email, and profile photo Google shares, and an identifier for that Google account. We do not receive your Google password.',
      'You can also add a phone number, a date of birth, and a location on your profile. Guides and agencies can add a public profile, including a photo and a description of their work. A guide can add a national ID and a tourism licence number. Those stay on the account. They are not shown on the public profile.',
      'Messages you send to a guide or an agency are stored so the conversation stays available to both of you. A review you leave is stored with the tour. The contact form stores your name, email, subject, and message, and sends them to the address published on the contact page.',
      'The cart keeps shop goods and event tickets in your browser. When you are signed in, the shop goods in that cart are also stored on your account.',
      'While you use the site, we keep a random key for that browser session and the pages you open. Page counts are stored by country. For who is on the site at the moment, we also keep the IP address and city, then remove that record shortly after the visit ends.'
    ]
  },
  {
    heading: 'How we use it',
    paragraphs: [
      'We use this information to run the site, show public guide, agency, and experience pages, deliver messages, review a guide or agency before they are listed, and reply to you. We do not sell personal information.',
      'A tour price is agreed with the guide or the agency. Sea & Tea does not take payment for tours, so we do not store card details for a tour. The onboarding fee is paid directly to Sea & Tea, not through the website, so we do not store a card for that fee either. Payment for shop goods and event tickets is not taken on the site.'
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
      'Sea & Tea lists experiences, guides, agencies, articles, events, and shop goods for Sri Lanka. Using the site means you agree to these terms. These terms were last updated on 9 December 2026.'
    ]
  },
  {
    heading: 'Arranging a tour',
    paragraphs: [
      'Choose an experience, register, and message the guide or the agency. They confirm the date and the price. Payment for the tour is arranged with them. Sea & Tea does not take that payment and does not issue refunds for it. Any change is arranged with the guide or the agency.',
      'Tour prices are stored in US dollars. A rupee amount on a card is a display guide. The experience list filters on the dollar price.'
    ]
  },
  {
    heading: 'Guides and agencies',
    paragraphs: [
      'A guide or agency profile, and the tours on it, stay private until Sea & Tea has reviewed the profile and confirmed the onboarding fee. The fee is paid once, directly to Sea & Tea. The website does not charge it. The amount is shown on the guide or agency dashboard.',
      'A guide adds a tourism licence number. Sea & Tea reviews it with the profile. Information on a public profile can be read by anyone who visits the site.'
    ]
  },
  {
    heading: 'Shop and events',
    paragraphs: [
      'Shop goods are listed separately from tours. Event tickets are sold by the organiser. The cart keeps the products and tickets you want. Payment for them is not taken on the site.'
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
      'You can register with an email and a password, or continue with Google. Keep your login to yourself.',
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
    description: 'How Sea & Tea handles your account, messages, visits, and the contact form.',
    image: SHARE_IMAGE,
    sections: privacySections
  },
  terms: {
    path: '/terms',
    heading: 'Terms of use',
    title: 'Terms of use | Sea & Tea',
    description: 'How arranging a tour works on Sea & Tea. Payment for a tour stays with the guide or the agency. The site does not take that payment.',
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
