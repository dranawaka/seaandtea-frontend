export async function geocodePlace(query) {
  const text = String(query || '').trim();
  if (text.length < 3) return null;
  const search = /sri lanka/i.test(text) ? text : `${text}, Sri Lanka`;
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(search)}`;
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) return null;
  const rows = await response.json();
  const hit = rows?.[0];
  if (!hit) return null;
  return {
    lat: Number(hit.lat),
    lng: Number(hit.lon),
    formattedAddress: hit.display_name || text
  };
}
