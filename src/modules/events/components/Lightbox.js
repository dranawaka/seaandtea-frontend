import React, { useEffect, useRef } from 'react';

const Lightbox = ({ images, index, onClose, onIndex }) => {
  const closeRef = useRef(null);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (event) => {
      if (event.key === 'Escape') onClose();
      if (images.length < 2) return;
      if (event.key === 'ArrowRight') onIndex((index + 1) % images.length);
      if (event.key === 'ArrowLeft') onIndex((index - 1 + images.length) % images.length);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [images.length, index, onClose, onIndex]);
  const image = images[index];
  if (!image) return null;
  const src = image.url || image;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" role="dialog" aria-modal="true" aria-label="Complete image" onClick={onClose}>
      <div className="flex max-h-full max-w-full flex-col items-center" onClick={(event) => event.stopPropagation()}>
        <img src={src} alt={image.alt || image.altText || ''} className="max-h-[90vh] max-w-[92vw] object-contain" />
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          {images.length > 1 && (
            <button type="button" className="min-h-[44px] rounded bg-white px-3 text-gray-900" onClick={() => onIndex((index - 1 + images.length) % images.length)}>Previous</button>
          )}
          <button ref={closeRef} type="button" className="min-h-[44px] rounded bg-white px-3 text-gray-900" onClick={onClose}>Close</button>
          {images.length > 1 && (
            <button type="button" className="min-h-[44px] rounded bg-white px-3 text-gray-900" onClick={() => onIndex((index + 1) % images.length)}>Next</button>
          )}
        </div>
        {image.credit && <p className="mt-2 text-sm text-white">{image.credit}</p>}
      </div>
    </div>
  );
};

export default Lightbox;
