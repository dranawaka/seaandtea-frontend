import React, { useRef } from 'react';
import { coverPosition } from '../../events/utils/cover';

const clamp = (value) => Math.min(100, Math.max(0, Math.round(Number(value) || 0)));

const EventCoverEditor = ({
  url,
  alt,
  focusX,
  focusY,
  displayWidth = 100,
  onChange,
  frameClassName = 'aspect-[5/2]',
  description = 'Drag the cover, or use the sliders, to choose what stays in the public frame. Click a photo below to see the whole image.',
  emptyLabel = 'No cover image yet',
  idPrefix = 'cover'
}) => {
  const frame = useRef(null);
  const onPointerDown = (event) => {
    if (!url || !frame.current) return;
    const box = frame.current.getBoundingClientRect();
    const origin = { x: event.clientX, y: event.clientY, focusX, focusY };
    const target = event.currentTarget;
    target.setPointerCapture(event.pointerId);
    const onMove = (ev) => {
      const dx = ((ev.clientX - origin.x) / box.width) * 100;
      const dy = ((ev.clientY - origin.y) / box.height) * 100;
      onChange(clamp(origin.focusX - dx), clamp(origin.focusY - dy));
    };
    const onUp = () => {
      target.removeEventListener('pointermove', onMove);
      target.removeEventListener('pointerup', onUp);
    };
    target.addEventListener('pointermove', onMove);
    target.addEventListener('pointerup', onUp);
  };
  return (
    <div>
      <p className="text-sm text-gray-600">{description}</p>
      <div
        ref={frame}
        className={`relative mt-2 max-w-full overflow-hidden rounded-xl bg-gradient-to-br from-primary-900 to-primary-600 ${frameClassName}`}
        onPointerDown={onPointerDown}
        style={{ width: `${displayWidth}%`, touchAction: 'none', cursor: url ? 'grab' : 'default' }}
      >
        {url ? (
          <img src={url} alt={alt || ''} className="pointer-events-none h-full w-full select-none object-cover" style={{ objectPosition: coverPosition({ heroFocusX: focusX, heroFocusY: focusY }) }} draggable="false" />
        ) : (
          <p className="absolute inset-0 flex items-center justify-center text-sm text-white">{emptyLabel}</p>
        )}
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="text-sm text-gray-900" htmlFor={`${idPrefix}-focus-x`}>Horizontal
          <input id={`${idPrefix}-focus-x`} className="mt-1 w-full" type="range" min="0" max="100" value={focusX} aria-valuetext={`${focusX}% from the left`} onChange={(event) => onChange(clamp(event.target.value), focusY)} />
        </label>
        <label className="text-sm text-gray-900" htmlFor={`${idPrefix}-focus-y`}>Vertical
          <input id={`${idPrefix}-focus-y`} className="mt-1 w-full" type="range" min="0" max="100" value={focusY} aria-valuetext={`${focusY}% from the top`} onChange={(event) => onChange(focusX, clamp(event.target.value))} />
        </label>
      </div>
    </div>
  );
};

export default EventCoverEditor;
