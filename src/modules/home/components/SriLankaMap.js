import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, RotateCcw, ZoomIn } from 'lucide-react';
import OptimizedImage from '../../../shared/components/OptimizedImage';
import { searchTours } from '../../../shared/config/api';

/**
 * Sri Lanka coastline from Natural Earth 50m, as [longitude, latitude] rings.
 * Pins use the same projection, so they stay on the island.
 */
const COASTLINES = [
  [
    [79.8748, 9.0507], [79.9037, 8.975], [79.8211, 9.0269], [79.7668, 9.0698],
    [79.7477, 9.1046], [79.86, 9.0657], [79.8748, 9.0507]
  ],
  [
    [79.9695, 9.6307], [79.9068, 9.6198], [79.8574, 9.6864], [79.8457, 9.7146],
    [79.8586, 9.7344], [79.8723, 9.7443], [79.8885, 9.7412], [79.9119, 9.6792],
    [79.9695, 9.6307]
  ],
  [
    [79.9823, 9.8127], [80.0784, 9.8075], [80.181, 9.81], [80.2528, 9.7963],
    [80.376, 9.6423], [80.7111, 9.3664], [80.8935, 9.0859], [80.9101, 9.0245],
    [80.9354, 8.9715], [80.9792, 8.9569], [81.016, 8.9326], [81.1982, 8.662],
    [81.2192, 8.6084], [81.2162, 8.5494], [81.227, 8.5055], [81.2746, 8.4836],
    [81.334, 8.4721], [81.3729, 8.4314], [81.4222, 8.2152], [81.4222, 8.1479],
    [81.4359, 8.1189], [81.6654, 7.7825], [81.6787, 7.7416], [81.6763, 7.7109],
    [81.6829, 7.6845], [81.7273, 7.625], [81.7967, 7.4648], [81.832, 7.4284],
    [81.8741, 7.2883], [81.877, 7.0205], [81.8614, 6.9013], [81.8186, 6.7562],
    [81.7678, 6.6143], [81.7127, 6.5119], [81.6374, 6.4251], [81.38, 6.2409],
    [81.3063, 6.2039], [80.9711, 6.0884], [80.7241, 5.9791], [80.4958, 5.9494],
    [80.2674, 6.0098], [80.0953, 6.1532], [80.0072, 6.3644], [79.947, 6.5845],
    [79.8594, 6.8293], [79.7921, 7.5852], [79.76, 7.7965], [79.7078, 8.0657],
    [79.713, 8.1823], [79.7498, 8.2942], [79.7497, 8.0489], [79.7835, 8.0185],
    [79.8089, 8.05], [79.8319, 8.3041], [79.8509, 8.4116], [79.9418, 8.6915],
    [79.9437, 8.7412], [79.9279, 8.8464], [79.9289, 8.8992], [80.0648, 9.0957],
    [80.0996, 9.21], [80.1184, 9.3269], [80.1109, 9.4533], [80.0863, 9.5778],
    [80.1961, 9.5381], [80.2564, 9.4948], [80.318, 9.4654], [80.368, 9.4805],
    [80.4283, 9.481], [80.3854, 9.5488], [80.2576, 9.6113], [80.0458, 9.6499],
    [79.9795, 9.6994], [79.954, 9.7423], [79.967, 9.7926], [79.9823, 9.8127]
  ]
];

const photo = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=80`;

const REGIONS = [
  {
    id: 'ella',
    slug: 'ella-tea-country',
    name: 'Ella & Tea Country',
    tagline: 'Misty peaks & Ceylon estates',
    season: 'December to March',
    image: '/images/slider/ella-nine-arch.jpg',
    destinations: ['Ella', 'Nuwara Eliya'],
    featured: true,
    pins: [
      { id: 'nuwara', label: 'Nuwara', lat: 7.05, lng: 80.64, side: 'left' },
      { id: 'ella', label: 'Ella', lat: 6.8, lng: 81.1, side: 'right', primary: true }
    ]
  },
  {
    id: 'sigiriya',
    slug: 'sigiriya-cultural-triangle',
    name: 'Sigiriya & Cultural Triangle',
    tagline: 'Ancient rock fortresses',
    season: 'January to September',
    image: '/images/slider/sigiriya.jpg',
    destinations: ['Sigiriya'],
    featured: true,
    pins: [{ id: 'sigiriya', label: 'Sigiriya', lat: 7.95, lng: 80.75, side: 'left', primary: true }]
  },
  {
    id: 'galle',
    slug: 'galle-south-coast',
    name: 'Galle & South Coast',
    tagline: 'Colonial forts & surf bays',
    season: 'December to April',
    image: '/images/slider/beach-unawatuna.jpg',
    destinations: ['Galle', 'Mirissa', 'Bentota'],
    featured: true,
    pins: [{ id: 'galle', label: 'Galle', lat: 6.28, lng: 80.35, side: 'left', primary: true }]
  },
  {
    id: 'wildlife',
    slug: 'yala-wilpattu',
    name: 'Wilpattu & Wildlife',
    tagline: 'National park safaris',
    season: 'February to July',
    image: '/images/slider/yala-elephants.jpg',
    destinations: ['Yala', 'Wilpattu'],
    featured: true,
    pins: [
      { id: 'wilpattu', label: 'Wilpattu', lat: 8.42, lng: 80.08, side: 'left', primary: true },
      { id: 'yala', label: 'Yala', lat: 6.42, lng: 81.38, side: 'right' }
    ]
  },
  {
    id: 'kandy',
    slug: 'kandy',
    name: 'Kandy & Hill Capital',
    tagline: 'Sacred temples & culture',
    season: 'January to April',
    image: '/images/slider/kandy-temple.jpg',
    destinations: ['Kandy'],
    featured: true,
    pins: [{ id: 'kandy', label: 'Kandy', lat: 7.29, lng: 80.63, side: 'top', primary: true }]
  },
  {
    id: 'trinco',
    slug: 'trincomalee-east-coast',
    name: 'Trincomalee & East Coast',
    tagline: 'Pristine beaches & whales',
    season: 'May to September',
    image: photo('photo-1507525428034-b723cf961d3e'),
    destinations: ['Trincomalee'],
    featured: true,
    pins: [{ id: 'trincomalee', label: 'Trincomalee', lat: 8.54, lng: 81.14, side: 'right', primary: true }]
  },
  {
    id: 'colombo',
    slug: 'colombo',
    name: 'Colombo',
    tagline: 'Markets, food & the seafront',
    season: 'December to March',
    image: 'https://images.pexels.com/photos/20711999/pexels-photo-20711999.jpeg?auto=compress&cs=tinysrgb&fit=crop&w=900&q=80',
    destinations: ['Colombo'],
    featured: false,
    pins: [{ id: 'colombo', label: 'Colombo', lat: 6.93, lng: 79.96, side: 'left', primary: true }]
  },
  {
    id: 'negombo',
    slug: 'negombo',
    name: 'Negombo',
    tagline: 'Lagoon, beach & fishing boats',
    season: 'December to April',
    image: photo('photo-1500375592092-40eb2168fd21'),
    destinations: ['Negombo'],
    featured: false,
    pins: [{ id: 'negombo', label: 'Negombo', lat: 7.22, lng: 79.9, side: 'left', primary: true }]
  }
];

const ZONES = [
  { id: 'hills', regionId: 'ella', lat: 6.9, lng: 80.9, rx: 40, ry: 48, fill: 'fill-[#C5D4AE] dark:fill-[#3E5644]' },
  { id: 'kandy', regionId: 'kandy', lat: 7.32, lng: 80.62, rx: 22, ry: 18, fill: 'fill-[#D9CBA8] dark:fill-[#4E5640]' },
  { id: 'triangle', regionId: 'sigiriya', lat: 8.08, lng: 80.7, rx: 38, ry: 44, fill: 'fill-[#E6D3B0] dark:fill-[#5A4C38]' },
  { id: 'south', regionId: 'galle', lat: 6.16, lng: 80.5, rx: 64, ry: 24, fill: 'fill-[#E8C9A2] dark:fill-[#5C4834]' },
  { id: 'east', regionId: 'trinco', lat: 7.75, lng: 81.45, rx: 22, ry: 72, fill: 'fill-[#B7D5CC] dark:fill-[#2C524A]' },
  { id: 'yala', regionId: 'wildlife', lat: 6.42, lng: 81.35, rx: 28, ry: 22, fill: 'fill-[#D4C8A2] dark:fill-[#544C34]' },
  { id: 'wilpattu', regionId: 'wildlife', lat: 8.38, lng: 80.08, rx: 26, ry: 22, fill: 'fill-[#D4C8A2] dark:fill-[#544C34]' },
  { id: 'negombo', regionId: 'negombo', lat: 7.22, lng: 79.95, rx: 14, ry: 16, fill: 'fill-[#E7D4B6] dark:fill-[#4A4336]' },
  { id: 'colombo', regionId: 'colombo', lat: 6.93, lng: 79.95, rx: 14, ry: 14, fill: 'fill-[#E7D4B6] dark:fill-[#4A4336]' }
];

const ZONE_LABELS = [
  { text: 'Hill Country', lat: 7.55, lng: 80.28, hideFor: ['ella', 'kandy'] },
  { text: 'Cultural Triangle', lat: 8.12, lng: 80.95, hideFor: ['sigiriya'] },
  { text: 'Southern Coast', lat: 6.18, lng: 80.95, hideFor: ['galle', 'wildlife'] }
];

const CONTOURS = [
  { lat: 7.35, lng: 80.7, rx: 46, ry: 68 },
  { lat: 7.45, lng: 80.75, rx: 78, ry: 112 },
  { lat: 7.55, lng: 80.8, rx: 112, ry: 156 },
  { lat: 7.6, lng: 80.85, rx: 148, ry: 200 }
];

const LNG_MIN = 79.7078;
const LNG_MAX = 81.877;
const LAT_MIN = 5.9494;
const LAT_MAX = 9.8127;
const SCALE = 96;
const PAD_X = 108;
const PAD_Y = 44;
const PAD_BOTTOM = 78;
const WIDTH = PAD_X * 2 + (LNG_MAX - LNG_MIN) * SCALE;
const HEIGHT = PAD_Y + PAD_BOTTOM + (LAT_MAX - LAT_MIN) * SCALE;
const ZOOM = 1.22;

const LABEL_CLASS = {
  left: 'right-full mr-1.5 top-1/2 -translate-y-1/2',
  right: 'left-full ml-1.5 top-1/2 -translate-y-1/2',
  top: 'bottom-full mb-1 left-1/2 -translate-x-1/2',
  bottom: 'top-full mt-1 left-1/2 -translate-x-1/2'
};

function project(lat, lng) {
  return [
    PAD_X + (lng - LNG_MIN) * SCALE,
    PAD_Y + (LAT_MAX - lat) * SCALE
  ];
}

function coastlinePath(ring) {
  return `${ring.map(([lng, lat], index) => {
    const [x, y] = project(lat, lng);
    return `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(' ')}Z`;
}

function ellipsePath(lat, lng, rx, ry) {
  const [cx, cy] = project(lat, lng);
  return `M${(cx - rx).toFixed(1)} ${cy.toFixed(1)} A${rx} ${ry} 0 1 0 ${(cx + rx).toFixed(1)} ${cy.toFixed(1)} A${rx} ${ry} 0 1 0 ${(cx - rx).toFixed(1)} ${cy.toFixed(1)}`;
}

const ISLAND_PATHS = COASTLINES.map(coastlinePath);
const PINS = REGIONS.flatMap((region) => region.pins.map((pin) => ({ ...pin, regionId: region.id })));

function inwardSide(lat, lng) {
  const [x, y] = project(lat, lng);
  const cx = WIDTH / 2;
  const cy = PAD_Y + ((LAT_MAX - LAT_MIN) * SCALE) / 2;
  if (Math.abs(x - cx) > Math.abs(y - cy)) return x > cx ? 'left' : 'right';
  return y > cy ? 'top' : 'bottom';
}

function tourCountLabel(count) {
  if (count == null) return null;
  return `${count} ${count === 1 ? 'tour' : 'tours'}`;
}

function destinationIncludes(field, name) {
  if (!field || !name) return false;
  const places = String(field).split(',').map((part) => part.trim().toLowerCase());
  return places.includes(name.trim().toLowerCase());
}

async function loadPublishedTours() {
  const tours = [];
  let page = 0;
  let totalPages = 1;
  while (page < totalPages && page < 20) {
    const data = await searchTours({ page, size: 50 });
    const content = data.content || [];
    tours.push(...content);
    totalPages = Number.isFinite(data.totalPages) ? data.totalPages : 1;
    if (content.length === 0) break;
    page += 1;
  }
  return tours;
}

const SriLankaMap = () => {
  const [activeId, setActiveId] = useState(null);
  const [hoverId, setHoverId] = useState(null);
  const [hoverPinId, setHoverPinId] = useState(null);
  const [zoomed, setZoomed] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [counts, setCounts] = useState({});
  const [previewTours, setPreviewTours] = useState([]);
  const [previewLoading, setPreviewLoading] = useState(false);

  const spotlightId = hoverId || activeId;
  const active = REGIONS.find((region) => region.id === activeId) || null;
  const visibleRegions = REGIONS.filter((region) => showAll || region.featured);

  useEffect(() => {
    let cancelled = false;
    loadPublishedTours().then((tours) => {
      if (cancelled) return;
      const next = {};
      REGIONS.forEach((region) => {
        const seen = new Set();
        tours.forEach((tour) => {
          if (tour?.id == null) return;
          if (region.destinations.some((name) => destinationIncludes(tour.destination, name))) {
            seen.add(tour.id);
          }
        });
        next[region.id] = seen.size;
      });
      setCounts(next);
    }).catch(() => {
      if (!cancelled) setCounts({});
    });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!active) {
      setPreviewTours([]);
      return undefined;
    }
    let cancelled = false;
    setPreviewLoading(true);
    Promise.all(active.destinations.map((name) => (
      searchTours({ destination: name, sortBy: 'bookings', sortDirection: 'desc', page: 0, size: 3 })
        .then((data) => data.content || [])
        .catch(() => [])
    ))).then((lists) => {
      if (cancelled) return;
      const seen = new Set();
      const merged = [];
      lists.flat().forEach((tour) => {
        if (tour?.id && !seen.has(tour.id)) {
          seen.add(tour.id);
          merged.push(tour);
        }
      });
      setPreviewTours(merged.slice(0, 3));
    }).finally(() => {
      if (!cancelled) setPreviewLoading(false);
    });
    return () => { cancelled = true; };
  }, [active]);

  const selectRegion = (id) => setActiveId((current) => (current === id ? null : id));

  const onKeyDown = (event) => {
    if (event.key === 'Escape') setActiveId(null);
  };

  return (
    <div onKeyDown={onKeyDown}>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(280px,42%)_minmax(0,1fr)] lg:gap-8">
        <div className="relative overflow-hidden rounded-3xl border border-gray-100 bg-[#C9DEE8] shadow-card dark:bg-[#0C182A]">
          <div className="absolute right-3 top-3 z-30 flex gap-1.5">
            <button
              type="button"
              aria-label="Zoom in"
              onClick={() => setZoomed(true)}
              disabled={zoomed}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-primary-900 shadow-sm ring-1 ring-primary-900/10 backdrop-blur disabled:opacity-40"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label="Reset view"
              onClick={() => setZoomed(false)}
              disabled={!zoomed}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-primary-900 shadow-sm ring-1 ring-primary-900/10 backdrop-blur disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          <div
            className="relative origin-center transition-transform duration-500"
            style={{ transform: `scale(${zoomed ? ZOOM : 1})` }}
          >
            <svg
              viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
              className="block h-auto w-full"
              role="img"
              aria-label="Map of Sri Lanka. Choose a place to preview experiences."
            >
              <defs>
                <filter id="sl-island-shadow" x="-20%" y="-20%" width="140%" height="140%">
                  <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#0B1730" floodOpacity="0.18" />
                </filter>
                <clipPath id="sl-island-clip">
                  {ISLAND_PATHS.map((d) => <path key={d.slice(0, 28)} d={d} />)}
                </clipPath>
              </defs>
              <rect width={WIDTH} height={HEIGHT} className="fill-[#C9DEE8] dark:fill-[#0C182A]" />
              {CONTOURS.map((contour) => (
                <path
                  key={`sea-${contour.rx}`}
                  d={ellipsePath(contour.lat, contour.lng, contour.rx, contour.ry)}
                  className="fill-none stroke-[#7FA8BA] dark:stroke-[#1C3A52]"
                  strokeWidth="1"
                  opacity="0.55"
                />
              ))}
              <g filter="url(#sl-island-shadow)">
                {ISLAND_PATHS.map((d) => (
                  <path
                    key={d.slice(0, 28)}
                    d={d}
                    className="fill-[#F4E7D6] stroke-[#1B3358] dark:fill-[#314866] dark:stroke-[#B7C7DC]"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                  />
                ))}
              </g>
              <g clipPath="url(#sl-island-clip)">
                {CONTOURS.slice(0, 3).map((contour) => (
                  <path
                    key={`land-${contour.rx}`}
                    d={ellipsePath(contour.lat, contour.lng, contour.rx * 0.72, contour.ry * 0.72)}
                    className="fill-none stroke-[#1B3358] dark:stroke-[#D5E0EE]"
                    strokeWidth="1"
                    opacity="0.14"
                  />
                ))}
                {ZONES.map((zone) => {
                  const lit = spotlightId === zone.regionId;
                  return (
                    <path
                      key={zone.id}
                      d={ellipsePath(zone.lat, zone.lng, zone.rx, zone.ry)}
                      className={`${zone.fill} transition-opacity duration-300 ${lit ? 'opacity-100' : 'opacity-55'}`}
                      stroke={lit ? '#0B1730' : 'none'}
                      strokeWidth={lit ? 1.4 : 0}
                      strokeOpacity="0.35"
                    />
                  );
                })}
              </g>
              {ZONE_LABELS.filter((label) => !activeId && !label.hideFor.includes(spotlightId)).map((label) => {
                const [x, y] = project(label.lat, label.lng);
                return (
                  <text
                    key={label.text}
                    x={x}
                    y={y}
                    textAnchor="middle"
                    className="fill-[#5C6B58] dark:fill-[#C9D6C4]"
                    style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.04em' }}
                  >
                    {label.text}
                  </text>
                );
              })}
              <g transform={`translate(${WIDTH - 46} ${HEIGHT - 42})`} className="fill-none stroke-[#5C7399] dark:stroke-[#9BB0CC]">
                <circle r="13" strokeWidth="1" />
                <path d="M0 -15 L2.4 -1.5 L0 0 L-2.4 -1.5 Z" className="fill-[#0B1730] stroke-none dark:fill-[#E4C15A]" />
                <path d="M0 15 L2.4 1.5 L0 0 L-2.4 1.5 Z" strokeWidth="1" />
                <text y="-18" textAnchor="middle" className="fill-[#5C7399] stroke-none dark:fill-[#9BB0CC]" style={{ fontSize: 9, fontWeight: 700 }}>N</text>
              </g>
            </svg>

            {PINS.map((pin) => {
              const [x, y] = project(pin.lat, pin.lng);
              const region = REGIONS.find((item) => item.id === pin.regionId);
              const regionLit = spotlightId === pin.regionId;
              const pinLit = regionLit || hoverPinId === pin.id;
              const showLabel = hoverPinId === pin.id || regionLit || (zoomed && pin.primary);
              const side = zoomed ? inwardSide(pin.lat, pin.lng) : pin.side;
              return (
                <button
                  key={pin.id}
                  type="button"
                  aria-label={`Preview experiences in ${region.name}`}
                  aria-pressed={activeId === pin.regionId}
                  onMouseEnter={() => { setHoverId(pin.regionId); setHoverPinId(pin.id); }}
                  onMouseLeave={() => { setHoverId(null); setHoverPinId(null); }}
                  onFocus={() => setHoverId(pin.regionId)}
                  onBlur={() => setHoverId((current) => (current === pin.regionId ? null : current))}
                  onClick={() => selectRegion(pin.regionId)}
                  style={{ left: `${(x / WIDTH) * 100}%`, top: `${(y / HEIGHT) * 100}%` }}
                  className={`absolute z-40 -translate-x-1/2 -translate-y-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-400 ${pinLit ? 'z-50' : ''}`}
                >
                  <span className="absolute bottom-0 left-1/2 h-3.5 w-3.5 -translate-x-1/2 translate-y-1/2">
                    <span className={`absolute inset-0 rounded-full motion-safe:animate-ping ${pinLit ? 'bg-accent-400/70' : 'bg-primary-900/25'}`} />
                  </span>
                  <svg
                    viewBox="0 0 24 30"
                    className={`h-7 w-6 drop-shadow-sm transition-transform ${pinLit ? 'scale-125 text-primary-900' : 'text-primary-800'}`}
                    aria-hidden="true"
                  >
                    <path
                      d="M12 1C6.2 1 1.5 5.6 1.5 11.3 1.5 18.2 12 29 12 29s10.5-10.8 10.5-17.7C22.5 5.6 17.8 1 12 1z"
                      className={pinLit ? 'fill-primary-900 stroke-accent-300' : 'fill-white stroke-primary-900'}
                      strokeWidth="1.4"
                    />
                    <circle cx="12" cy="11" r="3.2" className={pinLit ? 'fill-accent-300' : 'fill-accent-400'} />
                  </svg>
                  {showLabel && (
                    <span className={`pointer-events-none absolute z-20 whitespace-nowrap rounded-full bg-white/95 px-2 py-0.5 text-[11px] font-semibold text-primary-900 shadow-sm ring-1 ring-primary-900/10 backdrop-blur ${LABEL_CLASS[side] || LABEL_CLASS.top}`}>
                      {pin.label}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {active && (
            <Link
              to={`/destinations/${active.slug}`}
              className="absolute bottom-3 left-3 z-30 flex w-[168px] items-center gap-2 rounded-2xl bg-white/95 p-1.5 pr-2.5 text-primary-900 shadow-card ring-1 ring-primary-900/10 backdrop-blur"
            >
              <OptimizedImage
                src={active.image}
                alt=""
                widths={[640, 960]}
                sizes="72px"
                className="h-11 w-11 shrink-0 rounded-xl object-cover"
              />
              <span className="min-w-0">
                <span className="block text-[13px] font-semibold leading-tight">{active.name}</span>
                <span className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-primary-700">
                  {counts[active.id] == null ? 'Experiences' : `${counts[active.id]} Experiences`}
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </span>
            </Link>
          )}
        </div>

        <div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {visibleRegions.map((region) => {
              const lit = spotlightId === region.id;
              const countLabel = tourCountLabel(counts[region.id]);
              return (
                <li key={region.id}>
                  <button
                    type="button"
                    aria-pressed={activeId === region.id}
                    onMouseEnter={() => setHoverId(region.id)}
                    onMouseLeave={() => setHoverId(null)}
                    onFocus={() => setHoverId(region.id)}
                    onBlur={() => setHoverId((current) => (current === region.id ? null : current))}
                    onClick={() => selectRegion(region.id)}
                    className={`group w-full overflow-hidden rounded-2xl border bg-white text-left shadow-card transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-400 ${lit ? 'border-accent-400 ring-2 ring-accent-400/50' : 'border-gray-100 hover:border-accent-300'}`}
                  >
                    <OptimizedImage
                      src={region.image}
                      alt=""
                      widths={[640, 960]}
                      sizes="(min-width: 1024px) 240px, 50vw"
                      className="h-28 w-full object-cover"
                    />
                    <span className="block px-3 py-2.5">
                      <span className="block font-semibold leading-tight text-primary-900">{region.name}</span>
                      <span className="mt-0.5 block text-sm text-ink/70">{region.tagline}</span>
                      <span className="mt-1.5 flex items-center gap-1 text-sm font-semibold text-primary-800">
                        {countLabel || <span className="inline-block h-3 w-16 animate-pulse rounded bg-primary-100" />}
                        <ArrowRight className={`h-4 w-4 transition-opacity ${lit ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`} />
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <button
            type="button"
            onClick={() => setShowAll((current) => !current)}
            className="mt-3 text-sm font-semibold text-primary-800 hover:text-accent-700"
          >
            {showAll ? 'Show featured regions' : 'View all regions'}
          </button>
        </div>
      </div>

      {active && (
        <section
          aria-live="polite"
          className="mt-6 overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-card lg:grid lg:grid-cols-[minmax(220px,320px)_1fr]"
        >
          <OptimizedImage
            src={active.image}
            alt=""
            widths={[640, 960]}
            sizes="320px"
            className="h-48 w-full object-cover lg:h-full"
          />
          <div className="p-5 sm:p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary-600">Best season</p>
            <p className="mt-1 font-display text-2xl text-primary-900">{active.season}</p>
            <h3 className="mt-4 text-sm font-semibold uppercase tracking-wide text-ink/60">Top experiences</h3>
            {previewLoading ? (
              <p className="mt-2 text-sm text-ink/60">Looking up experiences…</p>
            ) : previewTours.length === 0 ? (
              <p className="mt-2 text-sm text-ink/70">Guides have not published experiences here yet.</p>
            ) : (
              <ul className="mt-2 space-y-1.5">
                {previewTours.map((tour) => (
                  <li key={tour.id}>
                    <Link to={`/tour/${tour.id}`} className="text-sm font-semibold text-primary-800 hover:text-accent-700">
                      {tour.title}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <Link
              to={`/destinations/${active.slug}`}
              className="mt-5 inline-flex items-center rounded-full bg-primary-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-800"
            >
              Explore {active.name} experiences
              <ArrowRight className="ml-1.5 h-4 w-4" />
            </Link>
          </div>
        </section>
      )}
    </div>
  );
};

export default SriLankaMap;
