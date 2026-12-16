import { DESTINATIONS, REGIONS, formatLkr, formatUsd, hasListedPrice } from '../../shared/data/destinations';

/** Regions the guide is allowed to talk about by name. Places come from the site list. */
const GROUNDING_REGIONS = [
  { label: 'Ella & Tea Country', slug: 'ella-tea-country' },
  { label: 'Sigiriya', slug: 'sigiriya-cultural-triangle' },
  { label: 'Galle', slug: 'galle-south-coast' },
  { label: 'Wilpattu', slug: 'yala-wilpattu' },
  { label: 'Kandy', slug: 'kandy' }
];

const REGION_HINTS = [
  { test: /ella|tea country|nuwara|ceylon tea|\btea\b/i, slug: 'ella-tea-country', places: ['Ella', 'Nuwara Eliya'], categories: ['TEA_TOURS', 'SCENIC_TOURS'] },
  { test: /sigiriya|cultural triangle|lion rock/i, slug: 'sigiriya-cultural-triangle', places: ['Sigiriya'], categories: ['CULTURAL_TOURS'] },
  { test: /galle|south coast|unawatuna|mirissa|bentota/i, slug: 'galle-south-coast', places: ['Galle', 'Mirissa', 'Bentota'], categories: ['BEACH_TOURS'] },
  { test: /wilpattu|yala|safari|leopard|wildlife/i, slug: 'yala-wilpattu', places: ['Wilpattu', 'Yala'], categories: ['WILDLIFE_TOURS'] },
  { test: /\bkandy\b|tooth relic|temple of the tooth/i, slug: 'kandy', places: ['Kandy'], categories: ['CULTURAL_TOURS'] }
];

export const ONBOARDING_RULES = [
  'Tour prices are stored in USD. Tell travelers the stored USD price and the LKR amount at 300 LKR per 1 USD. Never invent a price.',
  'Payment for a tour is arranged directly with the guide in Sea & Tea messages. Do not share a phone number, WhatsApp, or email.',
  'A guide profile and its tours stay off the public site until Sea & Tea verifies the profile and confirms the one-time onboarding fee. That fee is paid in LKR directly to Sea & Tea, not on the website.',
  'A custom trip is not a new listing. Offer one action that opens tour search with the route, nights, and guests filled in, and names one verified guide so the traveler can message them.'
];

export const WELCOME_TEXT = 'Ayubowan! Welcome to Sea & Tea. Looking for a tea country train route, Yala wildlife safari, or a local guide in Sri Lanka? Ask me anything!\n\nI can also customize a 7-day or 14-day itinerary for you!';

export const QUICK_PROMPTS = [
  { id: 'itinerary', label: '7-Day Sri Lanka Itinerary', query: '7-day Sri Lanka itinerary' },
  { id: 'ella', label: 'Ella & Tea Country', query: 'Ella and tea country' },
  { id: 'yala', label: 'Yala Safari & Wildlife', query: 'Yala safari and wildlife' },
  { id: 'guide', label: 'Book a Local Guide', query: 'Book a local guide' }
];

const PLACE_NAMES = [...DESTINATIONS.map((place) => place.name)].sort((left, right) => right.length - left.length);

export function groundingRegions() {
  return GROUNDING_REGIONS.map((region) => {
    const match = REGIONS.find((item) => item.slug === region.slug);
    return {
      label: region.label,
      slug: region.slug,
      places: match?.destinations || []
    };
  });
}

export function guideDisplayName(guide) {
  if (!guide) return '';
  if (guide.name) return String(guide.name).replace(/\s+/g, ' ').trim();
  const person = [guide.userFirstName, guide.userLastName].filter(Boolean).join(' ').trim();
  return (guide.companyName || person || 'Verified guide').replace(/\s+/g, ' ').trim();
}

function specialtyText(guide) {
  return (guide.specialties || []).map((item) => {
    if (typeof item === 'string') return item;
    return item.specialty || item.name || '';
  }).filter(Boolean).join(', ');
}

export function normalizeGuide(guide) {
  const name = guideDisplayName(guide).slice(0, 80);
  return {
    id: guide.id,
    name,
    verified: guide.verified === true || guide.verificationStatus === 'VERIFIED',
    places: [guide.address, guide.location, guide.bio, specialtyText(guide)].filter(Boolean).join(' ').slice(0, 240),
    rating: Number(guide.averageRating || guide.rating || 0)
  };
}

function priceLabel(tour) {
  const price = tour.pricePerPerson ?? tour.price;
  if (!hasListedPrice(price)) return 'price arranged with the guide';
  return `${formatUsd(price)} stored, shown as ${formatLkr(price)} per person`;
}

function tourRecord(tour) {
  return {
    id: Number(tour.id),
    title: String(tour.title || 'Tour'),
    destination: String(tour.destination || 'Sri Lanka'),
    category: String(tour.category || ''),
    priceLabel: priceLabel(tour),
    guideName: String(tour.guideName || ''),
    verified: tour.guideIsVerified === true,
    href: `/tour/${tour.id}`
  };
}

/**
 * Grounding document for the local guide. Recommendations and the custom-trip
 * guide are read back out of this text, so a listing that is not written here
 * cannot be offered.
 */
export function buildSystemPrompt({ tours = [], guides = [] } = {}) {
  const regions = groundingRegions().map((region) => (
    `- ${region.label} (places: ${region.places.join(', ') || region.label}; page /destinations/${region.slug})`
  ));
  const tourLines = tours
    .filter((tour) => tour && tour.id != null)
    .map((tour) => `TOUR ${JSON.stringify(tourRecord(tour))}`);
  const guideLines = guides
    .map(normalizeGuide)
    .filter((guide) => guide.verified && guide.id != null)
    .map((guide) => `GUIDE ${JSON.stringify({
      id: Number(guide.id),
      name: guide.name,
      places: guide.places,
      rating: guide.rating,
      verified: true
    })}`);

  return [
    'You are the Sea & Tea Local Guide. Recommend only the active tours written below, and link each one with its href. Do not invent a tour, a price, a guide, or a contact method.',
    '',
    'REGIONS:',
    ...regions,
    '',
    'GUIDE ONBOARDING RULES:',
    ...ONBOARDING_RULES.map((rule) => `- ${rule}`),
    '',
    'ACTIVE TOURS (only these may be recommended):',
    ...(tourLines.length ? tourLines : ['none']),
    '',
    'VERIFIED GUIDES (only these may receive a custom-trip message):',
    ...(guideLines.length ? guideLines : ['none'])
  ].join('\n');
}

function readRecords(prompt, prefix) {
  return String(prompt || '').split('\n').flatMap((line) => {
    if (!line.startsWith(prefix)) return [];
    try {
      const record = JSON.parse(line.slice(prefix.length));
      return record && record.id != null ? [record] : [];
    } catch {
      return [];
    }
  });
}

export function parsePromptCatalog(prompt) {
  return {
    tours: readRecords(prompt, 'TOUR '),
    guides: readRecords(prompt, 'GUIDE ')
  };
}

function mentionedPlaces(text) {
  const lower = text.toLowerCase();
  return PLACE_NAMES
    .map((place) => ({ place, index: lower.indexOf(place.toLowerCase()) }))
    .filter((hit) => hit.index >= 0)
    .sort((left, right) => left.index - right.index)
    .map((hit) => hit.place);
}

function hintsFor(text) {
  const places = new Set(mentionedPlaces(text));
  const categories = new Set();
  const regions = [];
  REGION_HINTS.forEach((hint) => {
    if (!hint.test.test(text)) return;
    hint.places.forEach((place) => places.add(place));
    hint.categories.forEach((category) => categories.add(category));
    const region = groundingRegions().find((item) => item.slug === hint.slug);
    if (region) regions.push(region);
  });
  return { places: [...places], categories: [...categories], regions };
}

export function stayLabel(nights, unit) {
  const count = Number(nights);
  if (!count) return '';
  const word = unit === 'day' ? 'day' : 'night';
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}

export function tripSummary(trip) {
  const stay = stayLabel(trip.nights, trip.unit);
  const route = trip.from && trip.to ? `${trip.from} to ${trip.to}` : (trip.from || trip.to || 'Sri Lanka');
  const guests = trip.guests ? ` for ${trip.guests} ${Number(trip.guests) === 1 ? 'guest' : 'guests'}` : '';
  if (stay && trip.from && trip.to) return `${stay} ${route}${guests}`;
  if (stay) return `${stay} in ${route}${guests}`;
  return `${route}${guests}`.trim();
}

export function parseTrip(text) {
  const duration = text.match(/\b(\d+)\s*-?\s*(night|nights|day|days)\b/i);
  const guestMatch = text.match(/\b(\d+)\s*(guest|guests|people|adults|pax)\b/i);
  const places = mentionedPlaces(text);
  const routed = /\bto\b/i.test(text) && places.length >= 2;
  const from = routed ? places[0] : '';
  const to = routed ? places[places.length - 1] : '';
  const nights = duration ? duration[1] : '';
  const unit = duration && /day/i.test(duration[2]) ? 'day' : 'night';
  const guests = guestMatch ? guestMatch[1] : '';
  const itinerary = /\b(itinerary|custom trip|custom tour|plan (?:a |my )?trip)\b/i.test(text);
  const multi = Number(nights) >= 2;
  const isCustom = itinerary || (multi && (routed || /\bsri lanka\b/i.test(text)));
  return { nights, unit: duration ? unit : 'night', guests, from, to, isCustom };
}

export function tripDraft(trip) {
  return `I'd like ${tripSummary(trip)}. Please tell me how you would arrange it and the price in USD or LKR.`;
}

function scoreTour(tour, hints) {
  const hay = `${tour.title || ''} ${tour.destination || ''}`.toLowerCase();
  let score = 0;
  hints.places.forEach((place) => {
    if (hay.includes(place.toLowerCase())) score += 5;
  });
  if (hints.categories.includes(tour.category)) score += 3;
  if (score > 0 && tour.verified) score += 1;
  return score;
}

function rankTours(tours, hints) {
  return tours
    .map((tour) => ({ tour, score: scoreTour(tour, hints) }))
    .filter((row) => row.score > 0)
    .sort((left, right) => right.score - left.score)
    .map((row) => row);
}

function toListing(tour) {
  return {
    id: String(tour.id),
    title: tour.title,
    href: tour.href,
    destination: tour.destination,
    priceLabel: tour.priceLabel,
    guideName: tour.guideName
  };
}

function pickVerifiedGuide(guides, places) {
  const ranked = [...guides].sort((left, right) => scoreGuide(right, places) - scoreGuide(left, places));
  return ranked[0] || null;
}

function scoreGuide(guide, places) {
  const hay = `${guide.places || ''} ${guide.name || ''}`.toLowerCase();
  let score = Number(guide.rating || 0);
  places.forEach((place) => {
    if (place && hay.includes(String(place).toLowerCase())) score += 5;
  });
  return score;
}

export function customTripHref(trip, guide) {
  const params = new URLSearchParams();
  const destination = trip.from || trip.to;
  if (destination) params.set('destination', destination);
  if (trip.guests) params.set('guests', String(trip.guests));
  if (trip.nights) params.set('nights', String(trip.nights));
  if (trip.nights) params.set('unit', trip.unit === 'day' ? 'day' : 'night');
  if (trip.from) params.set('from', trip.from);
  if (trip.to) params.set('to', trip.to);
  params.set('operator', 'guide');
  if (guide?.id != null) {
    params.set('guideId', String(guide.id));
    params.set('guideName', guide.name);
  }
  params.set('draft', tripDraft(trip));
  return `/tours?${params.toString()}`;
}

/** `enquiries` is the live Enquiries switch, read by the calling component. */
export function messageHref(guideId, draft, enquiries = true) {
  if (!guideId || !enquiries) return '/guides';
  const params = new URLSearchParams({
    providerType: 'GUIDE',
    providerId: String(guideId),
    draft
  });
  return `/messages/new?${params.toString()}`;
}

export function leadFromSearch(params, { enquiries = true } = {}) {
  const nights = params.get('nights') || '';
  const from = params.get('from') || '';
  const to = params.get('to') || '';
  const guests = params.get('guests') || '';
  const guideId = params.get('guideId') || '';
  const guideName = params.get('guideName') || '';
  if (!nights && !from && !to && !guideId) return null;
  const trip = {
    nights,
    unit: params.get('unit') === 'day' ? 'day' : 'night',
    from,
    to,
    guests
  };
  const draft = params.get('draft') || tripDraft(trip);
  return {
    summary: tripSummary(trip),
    guideId,
    guideName,
    draft,
    messageHref: messageHref(guideId, draft, enquiries)
  };
}

function listingText(hints) {
  const where = hints.regions[0]?.label || 'Sri Lanka';
  return `These are live ${where} listings. The USD price is what the tour stores, and LKR uses 300 per dollar. Message the guide on Sea & Tea to arrange payment directly.`;
}

function customText(trip, guide) {
  const who = guide ? `${guide.name}, a verified guide,` : 'A verified guide';
  return `${tripSummary(trip)} is not a packaged listing. ${who} can arrange it with you. Search is filled in with this request, and the message to that guide is ready to send. The price is agreed directly, in USD or LKR.`;
}

function emptyText() {
  const names = groundingRegions().map((region) => region.label).join(', ');
  return `I can only recommend tours that are published on Sea & Tea right now, and I don't have a match for that. I cover ${names}. For a custom route, tell me the nights, the places, and how many guests.`;
}

/**
 * Answer from the system prompt's catalog. Tours and guides on `context` are
 * written into the prompt first; anything absent from that prompt is ignored.
 */
export function answerQuestion(message, context = {}) {
  const prompt = context.prompt || buildSystemPrompt(context);
  const catalog = parsePromptCatalog(prompt);
  const text = String(message || '').replace(/\s+/g, ' ').trim();
  const trip = parseTrip(text);
  const hints = hintsFor(text);
  const empty = { text: '', listings: [], actions: [] };
  if (!text) return empty;

  if (/\bbook a local guide\b/i.test(text) && !trip.isCustom) {
    const guides = [...catalog.guides].sort((left, right) => Number(right.rating) - Number(left.rating)).slice(0, 3);
    const top = guides[0];
    return {
      text: guides.length
        ? 'These guides are verified on Sea & Tea. Message one of them here. Payment is arranged directly, in USD or LKR.'
        : 'No verified guide is published right now. I can only introduce guides who have already been verified.',
      listings: guides.map((guide) => ({
        id: `guide-${guide.id}`,
        title: guide.name,
        href: `/guide/${guide.id}`,
        destination: 'Verified guide',
        priceLabel: 'Message to arrange',
        guideName: guide.name
      })),
      actions: top ? [{
        type: 'message',
        label: `Message ${top.name}`,
        href: messageHref(top.id, "I'd like to arrange a trip with you. Please share what you offer and the price in USD or LKR.", context.enquiries ?? true)
      }] : []
    };
  }

  const ranked = rankTours(catalog.tours, hints);
  if (trip.isCustom) {
    const guide = pickVerifiedGuide(catalog.guides, [...hints.places, trip.from, trip.to].filter(Boolean));
    const related = ranked.filter((row) => row.score >= 5).slice(0, 2).map((row) => toListing(row.tour));
    return {
      text: customText(trip, guide),
      listings: related,
      actions: [{
        type: 'custom_trip',
        label: guide ? `Ask ${guide.name} to arrange this trip` : 'Search verified guides for this trip',
        href: customTripHref(trip, guide),
        guideId: guide ? String(guide.id) : '',
        summary: tripSummary(trip)
      }]
    };
  }

  const matches = ranked.slice(0, 3).map((row) => toListing(row.tour));
  const actions = [];
  if (!matches.length && hints.regions.length === 1) {
    const region = hints.regions[0];
    actions.push({
      type: 'link',
      label: `Open ${region.label}`,
      href: `/destinations/${region.slug}`
    });
  }
  return {
    text: matches.length ? listingText(hints) : emptyText(),
    listings: matches,
    actions
  };
}
