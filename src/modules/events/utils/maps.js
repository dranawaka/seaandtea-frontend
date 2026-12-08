function osmEmbedUrl(lat, lng) {
  const latitude = Number(lat);
  const longitude = Number(lng);
  const delta = 0.01;
  const bbox = [longitude - delta, latitude - delta, longitude + delta, latitude + delta].join('%2C');
  const marker = `${encodeURIComponent(latitude)}%2C${encodeURIComponent(longitude)}`;
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${marker}`;
}

function largerMapUrl(lat, lng) {
  return `https://www.openstreetmap.org/?mlat=${encodeURIComponent(lat)}&mlon=${encodeURIComponent(lng)}#map=16/${encodeURIComponent(lat)}/${encodeURIComponent(lng)}`;
}

function directionsUrl({ lat, lng, mapQuery }) {
  const destination = lat != null && lng != null && lat !== '' && lng !== '' ? `${lat},${lng}` : mapQuery;
  if (!destination) return null;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
}

module.exports = { osmEmbedUrl, largerMapUrl, directionsUrl };
