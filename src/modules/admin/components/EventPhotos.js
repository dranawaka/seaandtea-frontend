import React, { useState } from 'react';
import ImagePicker from '../../../shared/components/ImagePicker';
import { uploadThingImage } from '../../../shared/config/api';
import Lightbox from '../../events/components/Lightbox';

const MAX_PHOTOS = 8;
const inputClass = 'mt-1 w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-gray-900';

const clampWidth = (value) => Math.min(100, Math.max(40, Math.round(Number(value) || 100)));

const EventPhotos = ({ form, set, savedId, token }) => {
  const [view, setView] = useState(null);
  const photos = form.images || [];
  const cover = photos.find((photo) => photo.url === form.heroImageUrl) || photos[0];

  const write = (next, coverUrl) => {
    const photosNext = next.slice(0, MAX_PHOTOS);
    const chosen = photosNext.find((photo) => photo.url === (coverUrl || form.heroImageUrl)) || photosNext[0];
    set('images', photosNext);
    set('heroImageUrl', chosen?.url || '');
    set('heroImageAlt', chosen?.altText || '');
    set('heroImageCredit', chosen?.credit || '');
  };

  const mergeUrls = (urls) => {
    const next = [];
    urls.slice(0, MAX_PHOTOS).forEach((url) => {
      if (!url || next.some((photo) => photo.url === url)) return;
      const existing = photos.find((photo) => photo.url === url);
      next.push(existing || { url, altText: '', credit: '', displayWidth: 100 });
    });
    write(next);
  };

  const update = (index, patch) => {
    const next = photos.map((photo, item) => (item === index ? { ...photo, ...patch } : photo));
    write(next, next[index]?.url === form.heroImageUrl ? next[index].url : form.heroImageUrl);
  };

  return (
    <div className="space-y-4">
      <ImagePicker
        value={photos.map((photo) => photo.url)}
        onChange={mergeUrls}
        maxFiles={MAX_PHOTOS}
        enableUpload={Boolean(savedId)}
        onUpload={savedId ? (file) => uploadThingImage('events', savedId, file, token) : null}
        label="Image files"
        helpText="Add up to 8 photos. Upload a file or paste an https URL or a site path such as /images/events/…"
      />
      {photos.length > 0 && (
        <ul className="space-y-4">
          {photos.map((photo, index) => {
            const isCover = photo.url === (cover && cover.url);
            return (
              <li key={photo.url} className="rounded-xl border border-gray-200 p-3">
                <button type="button" className="block max-w-full text-left" style={{ width: `${clampWidth(photo.displayWidth)}%` }} onClick={() => setView(index)} aria-label={`View complete image ${index + 1}`}>
                  <img src={photo.url} alt="" className="aspect-[4/3] w-full rounded-xl object-cover" />
                </button>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <label className="text-sm font-medium text-gray-900" htmlFor={isCover ? 'thing-alt' : `photo-alt-${index}`}>
                    Alt text
                    <input id={isCover ? 'thing-alt' : `photo-alt-${index}`} className={inputClass} value={photo.altText || ''} onChange={(event) => update(index, { altText: event.target.value })} />
                  </label>
                  <label className="text-sm font-medium text-gray-900" htmlFor={isCover ? 'thing-credit' : `photo-credit-${index}`}>
                    Credit
                    <input id={isCover ? 'thing-credit' : `photo-credit-${index}`} className={inputClass} value={photo.credit || ''} onChange={(event) => update(index, { credit: event.target.value })} />
                  </label>
                  <label className="text-sm font-medium text-gray-900 sm:col-span-2" htmlFor={`photo-size-${index}`}>
                    Display size
                    <input id={`photo-size-${index}`} className="mt-1 w-full" type="range" min="40" max="100" value={clampWidth(photo.displayWidth)} aria-valuetext={`${clampWidth(photo.displayWidth)} percent wide`} onChange={(event) => update(index, { displayWidth: clampWidth(event.target.value) })} />
                  </label>
                </div>
                <div className="mt-3 flex flex-wrap gap-3">
                  <button type="button" className="btn-outline min-h-[44px]" disabled={isCover} onClick={() => write(photos, photo.url)}>{isCover ? 'Cover' : 'Use as cover'}</button>
                  <button type="button" className="text-sm text-red-700 underline" onClick={() => write(photos.filter((item) => item.url !== photo.url))}>Remove</button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {view != null && (
        <Lightbox
          images={photos.map((photo) => ({ url: photo.url, alt: photo.altText, credit: photo.credit }))}
          index={view}
          onClose={() => setView(null)}
          onIndex={setView}
        />
      )}
    </div>
  );
};

export default EventPhotos;
