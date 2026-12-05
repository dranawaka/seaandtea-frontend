import { CANONICAL_HOST } from '../../../shared/hooks/usePageMeta';
import { placeImage } from '../../../shared/data/destinations';

export function thingImage(item) {
  if (!item) return null;
  if (item.heroImageUrl) return item.heroImageUrl;
  return placeImage(item.destination?.slug);
}

export function absoluteThingImage(item) {
  const src = thingImage(item);
  if (!src) return null;
  if (/^https?:\/\//i.test(src)) return src;
  return `${CANONICAL_HOST}${src.startsWith('/') ? src : `/${src}`}`;
}
