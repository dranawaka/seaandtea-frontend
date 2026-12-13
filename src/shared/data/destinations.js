/** Stored tour prices are USD. LKR and EUR on the wizard are display rates. Filters compare the USD price. */
export const USD_TO_LKR = 300;
export const USD_TO_EUR = 0.92;

/** Tours store several places in one comma-separated field. Split them before display or search. */
export function splitDestinations(value) {
  return String(value || '')
    .split(',')
    .map((part) => part.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

/** One place stays as written. A route becomes "first to last" instead of every city in a row. */
export function destinationSummary(value) {
  const places = splitDestinations(value);
  if (places.length === 0) return '';
  if (places.length === 1) return places[0];
  return `${places[0]} to ${places[places.length - 1]}`;
}

const photo = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=80`;

/** Galle Face promenade and the Colombo skyline. Sigiriya's rock photo was reused here by mistake. */
const COLOMBO_IMAGE = 'https://images.pexels.com/photos/20711999/pexels-photo-20711999.jpeg?auto=compress&cs=tinysrgb&fit=crop&w=900&q=80';

/** Temple of the Sacred Tooth Relic, Kandy. The previous photo was a resort pool. */
const KANDY_IMAGE = '/images/slider/kandy-temple.jpg';

/** Tea pluckers above Nuwara Eliya. The previous photo was the Hawa Mahal in Jaipur. */
const NUWARA_ELIYA_IMAGE = '/images/slider/tea-nuwara-eliya.jpg';

export const DESTINATIONS = [
  { slug: 'colombo', name: 'Colombo', image: COLOMBO_IMAGE },
  { slug: 'kandy', name: 'Kandy', image: KANDY_IMAGE },
  { slug: 'sigiriya', name: 'Sigiriya', image: photo('photo-1588598198321-9735fd52455b') },
  { slug: 'ella', name: 'Ella', image: photo('photo-1566296314736-6eaac1ca0cb9') },
  { slug: 'nuwara-eliya', name: 'Nuwara Eliya', image: NUWARA_ELIYA_IMAGE },
  { slug: 'galle', name: 'Galle', image: photo('photo-1544551763-46a013bb70d5') },
  { slug: 'mirissa', name: 'Mirissa', image: photo('photo-1507525428034-b723cf961d3e') },
  { slug: 'bentota', name: 'Bentota', image: photo('photo-1519046904884-53103b34b206') },
  { slug: 'yala', name: 'Yala', image: photo('photo-1549366021-9f761d450615') },
  { slug: 'wilpattu', name: 'Wilpattu', image: photo('photo-1516426122078-c23e76319801') },
  { slug: 'trincomalee', name: 'Trincomalee', image: photo('photo-1559827260-dc66d52bef19') },
  { slug: 'negombo', name: 'Negombo', image: photo('photo-1500375592092-40eb2168fd21') }
];

export const REGIONS = [
  { slug: 'colombo', name: 'Colombo', image: COLOMBO_IMAGE, destinations: ['Colombo'] },
  { slug: 'kandy', name: 'Kandy', image: KANDY_IMAGE, destinations: ['Kandy'] },
  { slug: 'ella-tea-country', name: 'Ella & Tea Country', image: photo('photo-1566296314736-6eaac1ca0cb9'), destinations: ['Ella', 'Nuwara Eliya'] },
  { slug: 'galle-south-coast', name: 'Galle & South Coast', image: photo('photo-1544551763-46a013bb70d5'), destinations: ['Galle', 'Mirissa', 'Bentota'] },
  { slug: 'sigiriya-cultural-triangle', name: 'Sigiriya & Cultural Triangle', image: photo('photo-1588598198321-9735fd52455b'), destinations: ['Sigiriya'] },
  { slug: 'yala-wilpattu', name: 'Yala / Wilpattu', image: photo('photo-1549366021-9f761d450615'), destinations: ['Yala', 'Wilpattu'] },
  { slug: 'trincomalee-east-coast', name: 'Trincomalee / East Coast', image: photo('photo-1559827260-dc66d52bef19'), destinations: ['Trincomalee'] },
  { slug: 'negombo', name: 'Negombo', image: photo('photo-1500375592092-40eb2168fd21'), destinations: ['Negombo'] },
  { slug: 'nuwara-eliya', name: 'Nuwara Eliya', image: NUWARA_ELIYA_IMAGE, destinations: ['Nuwara Eliya'] }
];

export const TOUR_CATEGORIES = [
  { value: 'BEACH_TOURS', label: 'Sea & Nature' },
  { value: 'TEA_TOURS', label: 'Tea & Water' },
  { value: 'WILDLIFE_TOURS', label: 'Wildlife' },
  { value: 'CULTURAL_TOURS', label: 'Culture & Temples' },
  { value: 'FOOD_TOURS', label: 'Food & Cooking' },
  { value: 'SCENIC_TOURS', label: 'Trains & Scenic' },
  { value: 'ADVENTURE_TOURS', label: 'Adventure' },
  { value: 'FAMILY_TOURS', label: 'Family' }
];

export const THINGS_TO_DO_CATEGORIES = [
  { slug: 'surfing', label: 'Surfing', icon: 'surfing' },
  { slug: 'whale-watching', label: 'Whale watching', icon: 'whale-watching' },
  { slug: 'safari', label: 'Safari', icon: 'safari' },
  { slug: 'hiking', label: 'Hiking', icon: 'hiking' },
  { slug: 'diving', label: 'Diving', icon: 'diving' },
  { slug: 'tea', label: 'Tea', icon: 'tea' },
  { slug: 'kitesurfing', label: 'Kitesurfing', icon: 'kitesurfing' }
];

/** UI hints only. Tour matching stays on the API. */
export const categoryToTourCategories = {
  surfing: ['BEACH_TOURS'],
  'whale-watching': ['BEACH_TOURS', 'WILDLIFE_TOURS'],
  safari: ['WILDLIFE_TOURS'],
  hiking: ['ADVENTURE_TOURS', 'SCENIC_TOURS'],
  diving: ['BEACH_TOURS', 'ADVENTURE_TOURS'],
  tea: ['TEA_TOURS'],
  kitesurfing: ['BEACH_TOURS', 'ADVENTURE_TOURS']
};

const SIGIRIYA_IMAGE = '/images/slider/sigiriya.jpg';
const ELLA_IMAGE = '/images/slider/ella-nine-arch.jpg';
const BEACH_IMAGE = '/images/slider/beach-unawatuna.jpg';
const ELEPHANTS_IMAGE = '/images/slider/yala-elephants.jpg';
const GALLE_IMAGE = photo('photo-1544551763-46a013bb70d5');
const MIRISSA_IMAGE = photo('photo-1507525428034-b723cf961d3e');
const BENTOTA_IMAGE = photo('photo-1519046904884-53103b34b206');
const WILPATTU_IMAGE = photo('photo-1516426122078-c23e76319801');
const EAST_COAST_IMAGE = photo('photo-1559827260-dc66d52bef19');
const NEGOMBO_IMAGE = photo('photo-1500375592092-40eb2168fd21');

/** Place photos for Things to do. An uploaded hero image still wins. */
export const PLACE_IMAGES = {
  colombo: COLOMBO_IMAGE,
  kelaniya: COLOMBO_IMAGE,
  kandy: KANDY_IMAGE,
  sigiriya: SIGIRIYA_IMAGE,
  anuradhapura: SIGIRIYA_IMAGE,
  ella: ELLA_IMAGE,
  haputale: NUWARA_ELIYA_IMAGE,
  'adams-peak': ELLA_IMAGE,
  'nuwara-eliya': NUWARA_ELIYA_IMAGE,
  galle: GALLE_IMAGE,
  unawatuna: BEACH_IMAGE,
  hikkaduwa: BEACH_IMAGE,
  weligama: BEACH_IMAGE,
  mirissa: MIRISSA_IMAGE,
  bentota: BENTOTA_IMAGE,
  negombo: NEGOMBO_IMAGE,
  kalpitiya: NEGOMBO_IMAGE,
  'arugam-bay': EAST_COAST_IMAGE,
  trincomalee: EAST_COAST_IMAGE,
  yala: ELEPHANTS_IMAGE,
  udawalawe: ELEPHANTS_IMAGE,
  minneriya: ELEPHANTS_IMAGE,
  wilpattu: WILPATTU_IMAGE
};

export const CATEGORY_IMAGES = {
  surfing: BEACH_IMAGE,
  'whale-watching': MIRISSA_IMAGE,
  safari: ELEPHANTS_IMAGE,
  hiking: ELLA_IMAGE,
  diving: BEACH_IMAGE,
  tea: NUWARA_ELIYA_IMAGE,
  kitesurfing: NEGOMBO_IMAGE
};

export function placeImage(slug) {
  return PLACE_IMAGES[slug] || null;
}

export function destinationBySlug(slug) {
  return REGIONS.find((item) => item.slug === slug)
    || DESTINATIONS.find((item) => item.slug === slug)
    || null;
}

export function categoryLabel(value) {
  return TOUR_CATEGORIES.find((item) => item.value === value)?.label || String(value || '').replace(/_/g, ' ');
}

export function formatDuration(hours) {
  const value = Number(hours);
  if (!value) return '';
  if (value % 24 === 0) {
    const days = value / 24;
    return `${days} ${days === 1 ? 'day' : 'days'}`;
  }
  return `${value} ${value === 1 ? 'hour' : 'hours'}`;
}

export function formatPrice(amount) {
  const value = Number(amount);
  if (Number.isNaN(value)) return '';
  return `$${value.toFixed(value % 1 === 0 ? 0 : 2)}`;
}

export function formatUsd(amount) {
  const value = Number(amount);
  if (Number.isNaN(value)) return '';
  return `USD ${value.toFixed(value % 1 === 0 ? 0 : 2)}`;
}

export function formatLkr(amount) {
  const value = Number(amount);
  if (Number.isNaN(value)) return '';
  const lkr = Math.round(value * USD_TO_LKR);
  return `LKR ${lkr.toLocaleString('en-US')}`;
}

export function hasListedPrice(amount) {
  const value = Number(amount);
  return amount != null && amount !== '' && !Number.isNaN(value) && value > 0;
}

export function tourBadges(tour) {
  const badges = [];
  if (tour.category === 'TEA_TOURS') badges.push('Tea experience');
  if (tour.category === 'BEACH_TOURS') badges.push('Beach');
  const text = `${tour.meetingPoint || ''} ${tour.highlightsPreview || ''} ${(tour.includedItems || []).join(' ')}`.toLowerCase();
  if (tour.pickupAvailable === true || /pick-?\s?up|hotel transfer/.test(text)) {
    badges.push('Pickup available');
  }
  const size = Number(tour.maxGroupSize);
  if (size > 0 && size <= 8) badges.push('Small group');
  if (tour.guideIsVerified) badges.push('Verified');
  return badges.slice(0, 3);
}
