const ROLE_LABELS = { START: 'Start', WAYPOINT: 'Stop', END: 'End' };

export default function RouteTimeline({ stops }) {
  const list = (stops || []).filter((stop) => String(stop?.name || '').trim() || String(stop?.formattedAddress || '').trim());
  if (!list.length) return <p className="text-sm text-ink/60">No route stops yet.</p>;
  return (
    <ol className="space-y-3">
      {list.map((stop, index) => (
        <li key={stop.stopId || `${stop.name}-${index}`} className="flex gap-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-800 text-xs font-bold text-white">{index + 1}</span>
          <div>
            <p className="text-sm font-bold text-ink">{ROLE_LABELS[stop.role] || 'Stop'} · {stop.name || 'Untitled stop'}</p>
            {stop.formattedAddress && <p className="text-sm text-ink/70">{stop.formattedAddress}</p>}
            {stop.landmarkNote && <p className="text-sm text-ink/70">{stop.landmarkNote}</p>}
            <p className="text-xs text-ink/50">
              {Number(stop.arrivalOffsetMinutes) || 0} min from the previous point · {Number(stop.dwellMinutes) || 0} min on site
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
