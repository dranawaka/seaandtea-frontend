function axis(value) {
  if (value == null || value === '') return 50;
  const number = Number(value);
  if (!Number.isFinite(number)) return 50;
  return Math.min(100, Math.max(0, Math.round(number)));
}

function zoomAxis(value) {
  if (value == null || value === '') return 100;
  const number = Number(value);
  if (!Number.isFinite(number)) return 100;
  const snapped = Math.round(number / 5) * 5;
  return Math.min(200, Math.max(100, snapped));
}

function focusAxes(item) {
  const source = item || {};
  return {
    x: axis(source.imageFocusX != null ? source.imageFocusX : source.heroFocusX),
    y: axis(source.imageFocusY != null ? source.imageFocusY : source.heroFocusY),
    zoom: zoomAxis(source.imageFocusZoom)
  };
}

function coverPosition(item) {
  const { x, y } = focusAxes(item);
  return `${x}% ${y}%`;
}

function coverStyle(item) {
  const { x, y, zoom } = focusAxes(item);
  const style = {
    objectPosition: `${x}% ${y}%`,
    transformOrigin: `${x}% ${y}%`
  };
  if (zoom > 100) style.transform = `scale(${zoom / 100})`;
  return style;
}

module.exports = { coverPosition, coverStyle, axis, zoomAxis };
