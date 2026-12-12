import React, { useRef, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { axis, coverStyle, zoomAxis } from '../../events/utils/cover';

const ANCHORS = [
  ['Top left', 0, 0],
  ['Top center', 50, 0],
  ['Top right', 100, 0],
  ['Middle left', 0, 50],
  ['Center', 50, 50],
  ['Middle right', 100, 50],
  ['Bottom left', 0, 100],
  ['Bottom center', 50, 100],
  ['Bottom right', 100, 100]
];

const clampAxis = (value) => {
  const number = Math.round(Number(value));
  if (!Number.isFinite(number)) return 0;
  return Math.min(100, Math.max(0, number));
};

function money(value) {
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) return null;
  const amount = Math.round(number * 100) / 100;
  return Number.isInteger(amount) ? `$${amount}` : `$${amount.toFixed(2)}`;
}

function formatRate(dailyRate, hourlyRate) {
  const daily = money(dailyRate);
  if (daily) return `${daily} / day`;
  const hourly = money(hourlyRate);
  if (hourly) return `${hourly} / hr`;
  return '';
}

const ring = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500';

const GuideCardPhotoEditor = ({
  url,
  alt,
  focusX,
  focusY,
  zoom,
  onChange,
  name,
  badgeLabel,
  dailyRate,
  hourlyRate,
  emptyLabel = 'Upload a photo to position it',
  idPrefix = 'guide-image'
}) => {
  const frame = useRef(null);
  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(null);
  const [controlsActive, setControlsActive] = useState(false);
  const x = axis(focusX);
  const y = axis(focusY);
  const scale = zoomAxis(zoom);
  const atDefaults = x === 50 && y === 50 && scale === 100;
  const showGrid = Boolean(url) && (hovered || dragging || controlsActive);
  const photoStyle = coverStyle({ imageFocusX: x, imageFocusY: y, imageFocusZoom: scale });
  const rate = formatRate(dailyRate, hourlyRate);

  const emit = (nextX, nextY, nextZoom = scale) => {
    onChange(clampAxis(nextX), clampAxis(nextY), zoomAxis(nextZoom));
  };

  const nudge = (event) => {
    const step = event.shiftKey ? 5 : 1;
    const delta = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step]
    }[event.key];
    if (!delta || !url) return;
    event.preventDefault();
    emit(x + delta[0], y + delta[1]);
  };

  const onPanDown = (event) => {
    if (!url || !frame.current || event.button > 0) return;
    if (event.target.closest && event.target.closest('[data-reticle]')) return;
    const box = frame.current.getBoundingClientRect();
    const origin = { x: event.clientX, y: event.clientY, focusX: x, focusY: y };
    const target = event.currentTarget;
    target.setPointerCapture(event.pointerId);
    setDragging('pan');
    const onMove = (ev) => {
      const dx = box.width ? ((ev.clientX - origin.x) / box.width) * 100 : 0;
      const dy = box.height ? ((ev.clientY - origin.y) / box.height) * 100 : 0;
      emit(origin.focusX - dx, origin.focusY - dy);
    };
    const onUp = () => {
      setDragging(null);
      target.removeEventListener('pointermove', onMove);
      target.removeEventListener('pointerup', onUp);
      target.removeEventListener('pointercancel', onUp);
    };
    target.addEventListener('pointermove', onMove);
    target.addEventListener('pointerup', onUp);
    target.addEventListener('pointercancel', onUp);
  };

  const onReticleDown = (event) => {
    if (!url || !frame.current || event.button > 0) return;
    event.stopPropagation();
    const box = frame.current.getBoundingClientRect();
    const target = event.currentTarget;
    target.setPointerCapture(event.pointerId);
    setDragging('point');
    const place = (ev) => {
      const nextX = box.width ? ((ev.clientX - box.left) / box.width) * 100 : x;
      const nextY = box.height ? ((ev.clientY - box.top) / box.height) * 100 : y;
      emit(nextX, nextY);
    };
    place(event);
    const onUp = () => {
      setDragging(null);
      target.removeEventListener('pointermove', place);
      target.removeEventListener('pointerup', onUp);
      target.removeEventListener('pointercancel', onUp);
    };
    target.addEventListener('pointermove', place);
    target.addEventListener('pointerup', onUp);
    target.addEventListener('pointercancel', onUp);
  };

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-ink/80">Card photo position</p>
          <p className="mt-1 max-w-2xl text-sm text-ink/60">
            Drag the photo or pick a focal point to frame what stays visible on the guide card. Save the profile to publish this crop.
          </p>
        </div>
        <button
          type="button"
          onClick={() => emit(50, 50, 100)}
          disabled={atDefaults}
          className={`shrink-0 rounded-full border border-primary-200 bg-transparent px-3 py-1.5 text-sm font-semibold text-primary-800 hover:bg-primary-50 disabled:cursor-not-allowed disabled:opacity-40 ${ring}`}
        >
          Reset to center
        </button>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <div
          ref={frame}
          role="group"
          tabIndex={url ? 0 : -1}
          aria-label="Drag to pan the photo, or use arrow keys to nudge the focal point"
          onPointerDown={onPanDown}
          onKeyDown={nudge}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          className={`relative aspect-[3/2] overflow-visible rounded-xl bg-gradient-to-br from-primary-900 to-primary-600 lg:col-start-1 lg:row-start-1 ${ring} ${url ? (dragging === 'pan' ? 'cursor-grabbing' : 'cursor-grab') : ''}`}
          style={{ touchAction: 'none' }}
        >
          <div className="absolute inset-0 overflow-hidden rounded-xl">
            {url ? (
              <img
                src={url}
                alt={alt || ''}
                draggable="false"
                className="pointer-events-none h-full w-full select-none object-cover"
                style={photoStyle}
              />
            ) : (
              <p className="absolute inset-0 flex items-center justify-center px-4 text-center text-sm text-white">{emptyLabel}</p>
            )}
            {showGrid && (
              <div className="pointer-events-none absolute inset-0" aria-hidden="true">
                <div className="absolute inset-y-0 left-1/3 w-px bg-white/55" />
                <div className="absolute inset-y-0 left-2/3 w-px bg-white/55" />
                <div className="absolute inset-x-0 top-1/3 h-px bg-white/55" />
                <div className="absolute inset-x-0 top-2/3 h-px bg-white/55" />
              </div>
            )}
          </div>
          {url && (
            <button
              type="button"
              data-reticle
              aria-label="Focal point"
              onPointerDown={onReticleDown}
              className={`absolute z-10 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-primary-700/85 shadow ${dragging === 'point' ? 'cursor-grabbing' : 'cursor-grab'} ${ring}`}
              style={{ left: `${x}%`, top: `${y}%` }}
            >
              <span className="pointer-events-none absolute left-1/2 top-1 h-6 w-px -translate-x-1/2 bg-white" />
              <span className="pointer-events-none absolute left-1 top-1/2 h-px w-6 -translate-y-1/2 bg-white" />
            </button>
          )}
        </div>

        <div
          className="flex flex-wrap items-center gap-4 rounded-xl border border-primary-100 bg-white px-3 py-3 lg:col-start-1 lg:row-start-2"
          onFocus={() => setControlsActive(true)}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setControlsActive(false);
          }}
        >
          <div>
            <p id={`${idPrefix}-anchors`} className="mb-1.5 text-xs font-medium text-ink/60">Focal point</p>
            <div role="group" aria-labelledby={`${idPrefix}-anchors`} className="grid grid-cols-3 gap-0.5">
              {ANCHORS.map(([label, anchorX, anchorY]) => {
                const active = x === anchorX && y === anchorY;
                return (
                  <button
                    key={label}
                    type="button"
                    aria-label={label}
                    aria-pressed={active}
                    disabled={!url}
                    onClick={() => emit(anchorX, anchorY)}
                    className={`flex h-7 w-7 items-center justify-center rounded-md disabled:cursor-not-allowed disabled:opacity-40 ${ring} ${active ? 'bg-primary-100' : 'hover:bg-primary-50'}`}
                  >
                    <span className={`h-2 w-2 rounded-full ${active ? 'bg-primary-800 ring-2 ring-primary-300' : 'bg-primary-300'}`} />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex min-w-[12rem] flex-1 items-center gap-2 text-xs font-medium text-ink/70">
            <label htmlFor={`${idPrefix}-zoom`}>Zoom</label>
            <input
              id={`${idPrefix}-zoom`}
              type="range"
              min="100"
              max="200"
              step="5"
              value={scale}
              disabled={!url}
              aria-label="Zoom"
              aria-valuetext={`${scale}%`}
              onChange={(event) => emit(x, y, event.target.value)}
              className={`min-w-0 flex-1 accent-primary-800 disabled:cursor-not-allowed ${ring}`}
            />
            <span className="w-12 text-right tabular-nums text-ink" aria-hidden="true">{scale}%</span>
          </div>

          <AxisStepper
            id={`${idPrefix}-x`}
            label="X (%)"
            value={x}
            disabled={!url}
            onValue={(next) => emit(next, y)}
          />
          <AxisStepper
            id={`${idPrefix}-y`}
            label="Y (%)"
            value={y}
            disabled={!url}
            onValue={(next) => emit(x, next)}
          />
        </div>

        <aside className="lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:self-start">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink/45">Live card preview</p>
          <div className="overflow-hidden rounded-xl border border-primary-100 bg-white shadow-card">
            <div className="relative aspect-[3/2] overflow-hidden bg-primary-900">
              {url ? (
                <img src={url} alt="" className="h-full w-full object-cover" style={photoStyle} />
              ) : (
                <p className="absolute inset-0 flex items-center justify-center px-3 text-center text-xs text-white/80">No photo yet</p>
              )}
            </div>
            <div className="space-y-2 p-3">
              <p className="text-sm font-semibold text-primary-900">{name || 'Guide'}</p>
              {badgeLabel && (
                <span className="inline-flex rounded-full bg-accent-100 px-2.5 py-0.5 text-xs font-semibold text-accent-700">
                  {badgeLabel}
                </span>
              )}
              {rate && <p className="text-sm font-semibold text-primary-900">{rate}</p>}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

function AxisStepper({ id, label, value, disabled, onValue }) {
  return (
    <div className="flex items-center gap-1.5">
      <label htmlFor={id} className="text-xs font-medium text-ink/70">{label}</label>
      <input
        id={id}
        type="number"
        min="0"
        max="100"
        step="1"
        inputMode="numeric"
        value={value}
        disabled={disabled}
        onChange={(event) => onValue(clampAxis(event.target.value))}
        className={`w-16 rounded-md border border-primary-200 bg-white px-2 py-1 text-right text-sm tabular-nums text-ink disabled:cursor-not-allowed disabled:opacity-40 ${ring}`}
      />
      <div className="flex flex-col">
        <button
          type="button"
          aria-label={`Increase ${label}`}
          disabled={disabled || value >= 100}
          onClick={() => onValue(clampAxis(value + 1))}
          className={`flex h-4 w-5 items-center justify-center rounded-sm text-primary-800 hover:bg-primary-50 disabled:cursor-not-allowed disabled:opacity-40 ${ring}`}
        >
          <ChevronUp className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          aria-label={`Decrease ${label}`}
          disabled={disabled || value <= 0}
          onClick={() => onValue(clampAxis(value - 1))}
          className={`flex h-4 w-5 items-center justify-center rounded-sm text-primary-800 hover:bg-primary-50 disabled:cursor-not-allowed disabled:opacity-40 ${ring}`}
        >
          <ChevronDown className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

export default GuideCardPhotoEditor;
