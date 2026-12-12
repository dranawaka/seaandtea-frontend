function axis(value) {
  if (value == null || value === '') return 50;
  const number = Number(value);
  if (!Number.isFinite(number)) return 50;
  return Math.min(100, Math.max(0, Math.round(number)));
}

function coverPosition(item) {
  return `${axis(item && item.heroFocusX)}% ${axis(item && item.heroFocusY)}%`;
}

module.exports = { coverPosition, axis };
