import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export default function RouteMap({ stops, focusedId, roundTrip, readOnly, onFocus, onDrag }) {
  const node = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);

  useEffect(() => {
    if (!node.current || mapRef.current) return undefined;
    const map = L.map(node.current, { scrollWheelZoom: false }).setView([7.8731, 80.7718], 7);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap'
    }).addTo(map);
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return undefined;
    if (layerRef.current) layerRef.current.remove();
    const layer = L.layerGroup().addTo(map);
    layerRef.current = layer;
    const points = [];
    const start = (stops || [])[0];
    (stops || []).forEach((stop, index) => {
      if (stop.lat == null || stop.lng == null) return;
      const mirroredEnd = roundTrip && stop.role === 'END' && start && Number(stop.lat) === Number(start.lat) && Number(stop.lng) === Number(start.lng);
      const latlng = [Number(stop.lat), Number(stop.lng)];
      if (mirroredEnd && points.length) {
        points.push(points[0]);
        return;
      }
      points.push(latlng);
      const icon = L.divIcon({
        className: 'route-pin',
        html: `<span style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:999px;background:${focusedId === stop.stopId ? '#1B3358' : '#10203C'};color:#fff;font:700 12px sans-serif;border:2px solid #fff">${index + 1}</span>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14]
      });
      const marker = L.marker(latlng, { icon, draggable: !readOnly, keyboard: !readOnly }).addTo(layer);
      marker.on('click', () => onFocus && onFocus(stop.stopId));
      if (!readOnly) {
        marker.on('dragend', () => {
          const next = marker.getLatLng();
          onDrag && onDrag(stop.stopId, next.lat, next.lng);
        });
      }
    });
    if (points.length > 1) {
      L.polyline(points, { color: '#1B3358', weight: 3 }).addTo(layer);
    }
    if (points.length === 1) map.setView(points[0], 13);
    else if (points.length > 1) map.fitBounds(points, { padding: [24, 24], maxZoom: 13 });
    return undefined;
  }, [stops, focusedId, roundTrip, readOnly, onFocus, onDrag]);

  return <div ref={node} className="h-72 w-full rounded-xl border border-primary-100 bg-sand" />;
}
