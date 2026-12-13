import { DESTINATIONS, TOUR_CATEGORIES, USD_TO_EUR, USD_TO_LKR } from '../../../shared/data/destinations';

export const LISTING_STATUSES = ['DRAFT', 'PRIVATE', 'PENDING_APPROVAL', 'PUBLISHED', 'PAUSED'];

export const STATUS_LABELS = {
  DRAFT: 'Draft',
  PRIVATE: 'Private',
  PENDING_APPROVAL: 'Pending Approval',
  PUBLISHED: 'Published',
  PAUSED: 'Paused'
};

export const SPOKEN_LANGUAGES = ['English', 'Sinhala', 'Tamil', 'German', 'French', 'Dutch'];
export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const PICKUP_ZONES = ['Mirissa Coastal Area', 'Weligama', 'Galle Fort / Unawatuna'];
export const DIFFICULTIES = [
  { value: 'EASY', label: 'Easy', hint: 'Suitable for all' },
  { value: 'MODERATE', label: 'Moderate', hint: 'Some walking' },
  { value: 'STRENUOUS', label: 'Strenuous', hint: 'Challenging activity' }
];
export const CANCELLATION_TIERS = [
  { value: 'FLEXIBLE', label: 'Flexible', hint: 'Full refund up to 24 hours in advance. 50% refund within 24 hours.' },
  { value: 'MODERATE', label: 'Moderate', hint: 'Full refund up to 72 hours before departure.' },
  { value: 'STRICT', label: 'Strict', hint: 'No refund within 48 hours.' }
];

export function emptyStop(role = 'WAYPOINT') {
  return {
    stopId: `stop-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    order: 0,
    role,
    name: '',
    formattedAddress: '',
    lat: null,
    lng: null,
    arrivalOffsetMinutes: 0,
    dwellMinutes: 0,
    landmarkNote: '',
    pinConfirmed: false
  };
}

export function emptyForm() {
  return {
    title: '',
    category: '',
    categoryTags: [],
    destinations: [],
    summary: '',
    description: '',
    languages: [],
    durationHours: '',
    overnight: false,
    minTravelers: '1',
    maxGroupSize: '10',
    pricingModel: 'PER_PERSON',
    price: '',
    privatePrice: '',
    currencyDisplay: 'USD',
    childDiscountEnabled: false,
    childPrice: '',
    seasonalEnabled: false,
    seasonalPercent: '20',
    includeParkPermits: false,
    includeTrainTickets: false,
    includeBottledTea: false,
    hotelPickupEnabled: false,
    pickupOffsetMinutes: 45,
    pickupZones: [],
    weekdays: ['Mon', 'Wed', 'Fri', 'Sat'],
    startTimes: ['09:00'],
    blackoutDates: [],
    cutoffHours: '12',
    cancellationTier: 'FLEXIBLE',
    roundTrip: false,
    routeStops: [emptyStop('START')],
    highlights: [],
    includes: [],
    excludes: [],
    whatToBring: [],
    difficulty: 'EASY',
    accessibilityNotes: '',
    images: [],
    videoUrl: '',
    guidelinesAccepted: false,
    listingStatus: 'DRAFT'
  };
}

export function isAddedStop(stop) {
  if (!stop) return false;
  return Boolean(String(stop.name || '').trim() || String(stop.formattedAddress || '').trim());
}

export function assignRoles(stops, roundTrip) {
  const list = (stops || []).map((stop) => ({ ...stop }));
  return list.map((stop, index) => {
    let role = 'WAYPOINT';
    if (index === 0) role = 'START';
    else if (index === list.length - 1) role = 'END';
    const next = { ...stop, order: index, role };
    if (roundTrip && role === 'END' && list.length > 1) {
      const start = list[0];
      next.name = start.name;
      next.formattedAddress = start.formattedAddress;
      next.lat = start.lat;
      next.lng = start.lng;
      next.pinConfirmed = start.pinConfirmed;
    }
    return next;
  });
}

export function moveStop(stops, from, to, roundTrip) {
  if (from === 0 || to === 0 || from === to) return assignRoles(stops, roundTrip);
  const next = [...stops];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return assignRoles(next, roundTrip);
}

export function setAsStart(stops, index, roundTrip) {
  if (index <= 0) return assignRoles(stops, roundTrip);
  const next = [...stops];
  const [item] = next.splice(index, 1);
  next.unshift(item);
  return assignRoles(next, roundTrip);
}

export function stopsForSave(stops, roundTrip) {
  return assignRoles((stops || []).filter(isAddedStop), roundTrip);
}

export function stopMinutes(stops) {
  return (stops || []).filter(isAddedStop).reduce((sum, stop) => (
    sum + (Number(stop.arrivalOffsetMinutes) || 0) + (Number(stop.dwellMinutes) || 0)
  ), 0);
}

export function durationWarning(durationHours, stops) {
  const hours = Number(durationHours);
  if (!hours) return '';
  const used = stopMinutes(stops);
  const allowed = hours * 60;
  if (used > allowed) {
    return `Stop time is ${used} minutes, which is longer than this ${hours}-hour tour.`;
  }
  return '';
}

export function routeCardLabel(stops) {
  const added = (stops || []).filter(isAddedStop);
  const start = added.find((stop) => stop.role === 'START') || added[0];
  if (!start) return '';
  const name = String(start.name || '').trim();
  if (!name) return '';
  if (added.length <= 1) return name;
  return `${name} · ${added.length} stops`;
}

export function confirmed(stop) {
  return Boolean(stop && stop.lat != null && stop.lng != null && stop.pinConfirmed);
}

function text(value) {
  const trimmed = String(value || '').trim();
  return trimmed || '';
}

export function stepIssues(form, step) {
  const issues = [];
  if (step === 1) {
    if (text(form.title).length < 3) issues.push('Title must be at least 3 characters.');
    if (text(form.title).length > 200) issues.push('Title must be 200 characters or fewer.');
    if (!form.category) issues.push('Choose a category.');
    if (!form.destinations?.length) issues.push('Add at least one destination.');
    if (!text(form.summary)) issues.push('Add a short summary.');
    if (text(form.summary).length > 150) issues.push('Summary must be 150 characters or fewer.');
    const description = text(form.description);
    if (description.length < 10) issues.push('Description must be at least 10 characters.');
    if (description.length > 2000) issues.push('Description must be 2,000 characters or fewer.');
  }
  if (step === 2) {
    const hours = Number(form.durationHours);
    if (!hours || hours < 1) issues.push('Set the tour duration.');
    const min = Number(form.minTravelers);
    const max = Number(form.maxGroupSize);
    if (!max || max < 1) issues.push('Set the maximum group size.');
    if (min && max && min > max) issues.push('Minimum travelers cannot exceed the maximum.');
    if (!(Number(form.price) > 0)) issues.push('Set the adult price.');
  }
  if (step === 3) {
    const stops = stopsForSave(form.routeStops, form.roundTrip);
    const start = stops.find((stop) => stop.role === 'START');
    if (!start || !confirmed(start)) issues.push('The start stop needs a confirmed pin.');
    stops.forEach((stop) => {
      if (stop.role !== 'START' && !confirmed(stop)) issues.push(`${stop.name || 'A stop'} needs a confirmed pin.`);
    });
    if (!form.cancellationTier) issues.push('Choose a cancellation rule.');
    if (!form.weekdays?.length || !form.startTimes?.length) issues.push('Add a departure time.');
    if (form.cutoffHours === '' || form.cutoffHours == null) issues.push('Set the booking cutoff.');
  }
  if (step === 5) {
    const images = form.images || [];
    if (!images.length) issues.push('Add a cover photo.');
    images.forEach((image, index) => {
      if (!text(image.alt)) issues.push(`Add alt text for photo ${index + 1}.`);
      if (image.tooSmall) issues.push(`Photo ${index + 1} should be at least 1200 × 800.`);
      if (image.portrait && index === coverIndex(form)) issues.push('Use a landscape photo for the cover.');
    });
  }
  if (step === 6 && !form.guidelinesAccepted) {
    issues.push('Confirm the listing follows the guide guidelines.');
  }
  return [...new Set(issues)];
}

export function coverIndex(form) {
  const images = form.images || [];
  const marked = images.findIndex((image) => image.cover);
  return marked >= 0 ? marked : 0;
}

export function issueCounts(form) {
  const counts = {};
  for (let step = 1; step <= 6; step += 1) {
    counts[step] = stepIssues(form, step).length;
  }
  return counts;
}

export function publishIssues(form) {
  return [1, 2, 3, 5, 6].flatMap((step) => stepIssues(form, step));
}

export function guideGate(dashboard, loadError) {
  if (loadError || !dashboard) {
    return {
      state: 'UNVERIFIED',
      canPublish: false,
      canSubmit: false,
      unknown: Boolean(loadError)
    };
  }
  const status = dashboard?.listing?.status || dashboard?.profile?.verificationStatus;
  const fee = dashboard?.listing?.feeStatus;
  const feeOk = !fee || fee === 'PAID' || fee === 'WAIVED';
  if (status === 'VERIFIED' && feeOk) {
    return { state: 'APPROVED', canPublish: true, canSubmit: true, unknown: false };
  }
  if (status === 'PENDING' || status === 'REJECTED' || (status === 'VERIFIED' && !feeOk)) {
    return { state: 'PENDING', canPublish: false, canSubmit: true, unknown: false };
  }
  return { state: 'UNVERIFIED', canPublish: false, canSubmit: false, unknown: false };
}

export function fromUsd(amount, currency) {
  const value = Number(amount);
  if (!Number.isFinite(value)) return '';
  if (currency === 'LKR') return String(Math.round(value * USD_TO_LKR));
  if (currency === 'EUR') return String(Math.round(value * USD_TO_EUR * 100) / 100);
  return String(value);
}

export function toUsd(amount, currency) {
  const value = Number(amount);
  if (!Number.isFinite(value)) return '';
  if (currency === 'LKR') return String(Math.round((value / USD_TO_LKR) * 100) / 100);
  if (currency === 'EUR') return String(Math.round((value / USD_TO_EUR) * 100) / 100);
  return String(value);
}

function num(value) {
  if (value === '' || value == null) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function toPayload(form, { listingStatus, validateForPublish }) {
  const stops = stopsForSave(form.routeStops, form.roundTrip);
  const images = form.images || [];
  const primary = coverIndex(form);
  const payload = {
    title: text(form.title),
    listingStatus,
    validateForPublish: Boolean(validateForPublish),
    listingDetails: {
      shortSummary: text(form.summary),
      categoryTags: form.categoryTags || [],
      minTravelers: num(form.minTravelers),
      pricingModel: form.pricingModel,
      childPrice: num(form.childPrice),
      childDiscountEnabled: Boolean(form.childDiscountEnabled),
      seasonalPercent: num(form.seasonalPercent),
      seasonalEnabled: Boolean(form.seasonalEnabled),
      includeParkPermits: Boolean(form.includeParkPermits),
      includeTrainTickets: Boolean(form.includeTrainTickets),
      includeBottledTea: Boolean(form.includeBottledTea),
      hotelPickupEnabled: Boolean(form.hotelPickupEnabled),
      pickupOffsetMinutes: num(form.pickupOffsetMinutes),
      pickupZones: form.pickupZones || [],
      weekdays: form.weekdays || [],
      startTimes: form.startTimes || [],
      overnight: Boolean(form.overnight),
      blackoutDates: form.blackoutDates || [],
      cutoffHours: num(form.cutoffHours),
      cancellationTier: form.cancellationTier || null,
      difficulty: form.difficulty || null,
      accessibilityNotes: text(form.accessibilityNotes),
      whatToBring: form.whatToBring || [],
      videoUrl: text(form.videoUrl),
      roundTrip: Boolean(form.roundTrip),
      currencyDisplay: form.currencyDisplay || 'USD',
      privatePrice: num(form.privatePrice),
      routeStops: stops
    }
  };
  if (text(form.description)) payload.description = text(form.description);
  if (form.category) payload.category = form.category;
  if (form.destinations?.length) payload.destination = form.destinations.join(', ');
  if (num(form.durationHours) != null) payload.durationHours = num(form.durationHours);
  if (num(form.maxGroupSize) != null) payload.maxGroupSize = num(form.maxGroupSize);
  if (num(form.price) != null) payload.pricePerPerson = num(form.price);
  if (form.languages?.length) payload.languages = form.languages;
  if (form.highlights) payload.highlights = form.highlights;
  if (form.includes) payload.includedItems = form.includes;
  if (form.excludes) payload.excludedItems = form.excludes;
  if (images.length) {
    payload.imageUrls = images.map((image) => image.url);
    payload.imageAltTexts = images.map((image) => image.alt || '');
    payload.primaryImageIndex = Math.max(0, Math.min(images.length - 1, primary));
  }
  return payload;
}

export function fromTour(tour) {
  const form = emptyForm();
  if (!tour) return form;
  const details = tour.listingDetails || {};
  const images = Array.isArray(tour.images) ? tour.images : [];
  const primary = images.findIndex((image) => image.isPrimary);
  form.title = tour.title || '';
  form.category = tour.category || '';
  form.categoryTags = details.categoryTags || [];
  form.destinations = String(tour.destination || '').split(',').map((part) => part.trim()).filter(Boolean);
  form.summary = details.shortSummary || '';
  form.description = tour.description || '';
  form.languages = tour.languages || [];
  form.durationHours = tour.durationHours != null ? String(tour.durationHours) : '';
  form.overnight = Boolean(details.overnight);
  form.minTravelers = details.minTravelers != null ? String(details.minTravelers) : '1';
  form.maxGroupSize = tour.maxGroupSize != null ? String(tour.maxGroupSize) : '10';
  form.pricingModel = details.pricingModel || 'PER_PERSON';
  form.price = tour.pricePerPerson != null ? String(tour.pricePerPerson) : '';
  form.privatePrice = details.privatePrice != null ? String(details.privatePrice) : '';
  form.currencyDisplay = details.currencyDisplay || 'USD';
  form.childDiscountEnabled = Boolean(details.childDiscountEnabled);
  form.childPrice = details.childPrice != null ? String(details.childPrice) : '';
  form.seasonalEnabled = Boolean(details.seasonalEnabled);
  form.seasonalPercent = details.seasonalPercent != null ? String(details.seasonalPercent) : '20';
  form.includeParkPermits = Boolean(details.includeParkPermits);
  form.includeTrainTickets = Boolean(details.includeTrainTickets);
  form.includeBottledTea = Boolean(details.includeBottledTea);
  form.hotelPickupEnabled = Boolean(details.hotelPickupEnabled);
  form.pickupOffsetMinutes = details.pickupOffsetMinutes || 45;
  form.pickupZones = details.pickupZones || [];
  form.weekdays = details.weekdays?.length ? details.weekdays : form.weekdays;
  form.startTimes = details.startTimes?.length ? details.startTimes : (tour.departureTime ? [String(tour.departureTime).slice(0, 5)] : form.startTimes);
  form.blackoutDates = details.blackoutDates || [];
  form.cutoffHours = details.cutoffHours != null ? String(details.cutoffHours) : '12';
  form.cancellationTier = details.cancellationTier || 'FLEXIBLE';
  form.roundTrip = Boolean(details.roundTrip);
  form.routeStops = details.routeStops?.length ? details.routeStops : [emptyStop('START')];
  form.highlights = tour.highlights || [];
  form.includes = tour.includedItems || [];
  form.excludes = tour.excludedItems || [];
  form.whatToBring = details.whatToBring || [];
  form.difficulty = details.difficulty || 'EASY';
  form.accessibilityNotes = details.accessibilityNotes || '';
  form.videoUrl = details.videoUrl || '';
  form.images = images.map((image, index) => ({
    url: image.imageUrl || image.url,
    alt: image.altText || '',
    cover: primary >= 0 ? index === primary : index === 0
  })).filter((image) => image.url);
  form.listingStatus = tour.listingStatus || (tour.isActive ? 'PUBLISHED' : 'DRAFT');
  form.guidelinesAccepted = form.listingStatus === 'PUBLISHED' || form.listingStatus === 'PENDING_APPROVAL' || form.listingStatus === 'PRIVATE';
  return form;
}

export function draftKey(userId, tourId) {
  return `seaandtea.tourDraft.${userId || 'me'}.${tourId || 'new'}`;
}

export function savedLabel(updatedAt) {
  if (!updatedAt) return 'Not saved yet';
  const date = new Date(Array.isArray(updatedAt) ? 0 : updatedAt);
  if (Number.isNaN(date.getTime())) return 'Draft saved';
  const minutes = Math.round((Date.now() - date.getTime()) / 60000);
  if (minutes < 1) return 'Auto-saved just now';
  if (minutes < 60) return `Last saved ${minutes} min ago`;
  return `Last saved ${date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
}

export const TOUR_TEMPLATES = [
  {
    id: 'galle-fort',
    name: 'Galle Fort heritage walk',
    apply(form) {
      return {
        ...form,
        title: 'Galle Fort heritage walk',
        category: 'CULTURAL_TOURS',
        destinations: ['Galle'],
        summary: 'A guided walk through the Dutch fort, ramparts, and lighthouse.',
        description: 'Walk the ramparts of Galle Fort with a local guide, stopping at the lighthouse, Dutch church, and a courtyard tea house.',
        durationHours: '3',
        price: '35',
        highlights: ['Rampart walk', 'Lighthouse viewpoint', 'Dutch church'],
        includes: ['Local guide', 'Bottled water'],
        routeStops: assignRoles([
          { ...emptyStop('START'), name: 'Galle Fort Main Gate', formattedAddress: 'Church St, Galle Fort', lat: 6.026, lng: 80.217, pinConfirmed: false },
          { ...emptyStop('WAYPOINT'), name: 'Lighthouse', formattedAddress: 'Galle Fort', lat: 6.024, lng: 80.219, pinConfirmed: false }
        ], false)
      };
    }
  },
  {
    id: 'ella-tea',
    name: 'Ella tea-estate hike',
    apply(form) {
      return {
        ...form,
        title: 'Ella tea-estate hike',
        category: 'TEA_TOURS',
        destinations: ['Ella', 'Nuwara Eliya'],
        summary: 'A hillside walk through a working tea estate above Ella.',
        description: 'Hike a tea estate trail above Ella, watch a plucking demonstration, and taste a fresh cup with the hills in view.',
        durationHours: '4',
        price: '40',
        difficulty: 'MODERATE',
        highlights: ['Tea plucking', 'Estate tasting', 'Hill viewpoint'],
        routeStops: assignRoles([
          { ...emptyStop('START'), name: 'Ella town meeting point', formattedAddress: 'Ella', lat: 6.866, lng: 81.046, pinConfirmed: false }
        ], false)
      };
    }
  },
  {
    id: 'yala-safari',
    name: 'Yala dawn safari',
    apply(form) {
      return {
        ...form,
        title: 'Yala dawn safari',
        category: 'WILDLIFE_TOURS',
        destinations: ['Yala'],
        summary: 'A dawn jeep safari inside Yala National Park.',
        description: 'Leave before dawn for a jeep safari in Yala, looking for leopards, elephants, and birds with a park guide.',
        durationHours: '6',
        price: '85',
        includeParkPermits: true,
        startTimes: ['05:00'],
        highlights: ['Dawn game drive', 'Park guide'],
        routeStops: assignRoles([
          { ...emptyStop('START'), name: 'Yala Palatupana gate', formattedAddress: 'Yala National Park', lat: 6.289, lng: 81.432, pinConfirmed: false }
        ], false)
      };
    }
  }
];

export function applyTemplate(id) {
  const template = TOUR_TEMPLATES.find((item) => item.id === id);
  if (!template) return emptyForm();
  return template.apply(emptyForm());
}

export function catalogDestinations() {
  return DESTINATIONS.map((place) => place.name);
}

export function categoryChoices() {
  return TOUR_CATEGORIES;
}
