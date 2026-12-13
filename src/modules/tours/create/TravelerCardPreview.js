import { categoryLabel, formatDuration, formatLkr, formatUsd, hasListedPrice } from '../../../shared/data/destinations';
import { routeCardLabel } from './tourListing';

export default function TravelerCardPreview({ form, guideName }) {
  const cover = (form.images || []).find((image) => image.cover) || form.images?.[0];
  const place = routeCardLabel(form.routeStops) || (form.destinations || []).slice(0, 2).join(' · ');
  const tags = [form.category, ...(form.categoryTags || [])].filter(Boolean);
  const fees = [];
  if (form.includeParkPermits) fees.push('park permits');
  if (form.includeTrainTickets) fees.push('train tickets');
  if (form.includeBottledTea) fees.push('tea');
  return (
    <aside className="space-y-4 lg:sticky lg:top-24">
      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-100 px-4 py-3 text-sm font-bold text-ink">Live Traveler Card Preview</div>
        <div className="relative">
          {cover?.url ? (
            <img src={cover.url} alt={cover.alt || form.title || 'Tour cover'} className="h-40 w-full object-cover" />
          ) : (
            <div className="flex h-40 items-center justify-center bg-sand text-sm text-ink/50">Cover photo</div>
          )}
          {hasListedPrice(form.price) && (
            <span className="absolute right-3 top-3 rounded-full bg-white px-2 py-1 text-xs font-bold text-ink">{formatUsd(form.price)} / person</span>
          )}
        </div>
        <div className="space-y-2 p-4">
          <h3 className="font-bold text-ink">{form.title || 'Tour title'}</h3>
          {guideName && <p className="text-sm text-ink/70">By {guideName}</p>}
          <div className="flex flex-wrap gap-1">
            {tags.map((tag) => (
              <span key={tag} className="rounded-full bg-primary-50 px-2 py-0.5 text-[11px] font-bold text-primary-800">{categoryLabel(tag)}</span>
            ))}
          </div>
          <p className="text-xs text-ink/70">
            {[form.durationHours ? formatDuration(form.durationHours) : null, form.maxGroupSize ? `Max ${form.maxGroupSize} people` : null, place].filter(Boolean).join(' · ')}
          </p>
          {hasListedPrice(form.price) && (
            <p className="text-sm font-bold text-ink">{formatLkr(form.price)} <span className="font-normal text-ink/60">/ person</span></p>
          )}
          {fees.length > 0 && <p className="text-xs text-ink/70">Includes {fees.join(', ')}</p>}
          {form.hotelPickupEnabled && <p className="text-xs text-ink/70">Hotel pickup available</p>}
        </div>
      </section>
    </aside>
  );
}
