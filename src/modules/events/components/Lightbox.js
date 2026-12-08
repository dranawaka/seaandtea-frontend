import React, { useEffect, useRef } from 'react';

const Lightbox = ({ images, index, onClose, onIndex }) => {
  const closeRef = useRef(null);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (event) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowRight') onIndex((index + 1) % images.length);
      if (event.key === 'ArrowLeft') onIndex((index - 1 + images.length) % images.length);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [images.length, index, onClose, onIndex]);
  const image = images[index];
  if (!image) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" role="dialog" aria-modal="true" aria-label="Photo">
      <button ref={closeRef} type="button" className="absolute right-4 top-4 min-h-[44px] rounded bg-white px-3 text-gray-900" onClick={onClose}>Close</button>
      <img src={image.url || image} alt={image.alt || image.altText || ''} className="max-h-[80vh] max-w-full rounded" />
      {image.credit && <p className="absolute bottom-4 text-sm text-white">{image.credit}</p>}
    </div>
  );
};

export default Lightbox;
