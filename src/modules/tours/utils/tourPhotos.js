import { preferSriLankanPhoto } from '../../../shared/utils/imageUtils';

/** Cover plus two side photos are shown. The rest are opened from the "+N Photos" badge. */
export const MAX_TOUR_PHOTOS = 24;

export function orderedPhotoUrls(images) {
  const list = Array.isArray(images) ? images : [];
  const primary = [];
  const rest = [];
  list.forEach((image) => {
    const url = preferSriLankanPhoto(typeof image === 'string' ? image : (image?.imageUrl || image?.url));
    if (!url) return;
    if (image && image.isPrimary) primary.push(url);
    else rest.push(url);
  });
  const unique = [];
  [...primary, ...rest].forEach((url) => {
    if (!unique.includes(url)) unique.push(url);
  });
  return unique.slice(0, MAX_TOUR_PHOTOS);
}

export function galleryLayout(urls) {
  const photos = Array.isArray(urls) ? urls.filter(Boolean) : [];
  const side = photos.slice(1, 3);
  const shown = photos.length === 0 ? 0 : 1 + side.length;
  return {
    hero: photos[0] || null,
    side,
    extra: Math.max(0, photos.length - shown),
    firstHidden: shown
  };
}
