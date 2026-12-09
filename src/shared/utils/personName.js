export function splitFullName(value) {
  const trimmed = String(value || '').trim().replace(/\s+/g, ' ').slice(0, 255);
  if (!trimmed) return { firstName: '', lastName: '' };
  const space = trimmed.lastIndexOf(' ');
  if (space <= 0) return { firstName: trimmed, lastName: trimmed };
  return {
    firstName: trimmed.slice(0, space).slice(0, 255),
    lastName: trimmed.slice(space + 1).slice(0, 255)
  };
}

export function joinFullName(firstName, lastName) {
  const first = String(firstName || '').trim();
  const last = String(lastName || '').trim();
  if (!first) return last;
  if (!last || last.toLowerCase() === first.toLowerCase()) return first;
  return `${first} ${last}`;
}
