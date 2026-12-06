const fs = require('fs');
const path = require('path');

function files(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return files(full);
    return /\.(js|jsx)$/.test(entry.name) && !entry.name.endsWith('.test.js') ? [full] : [];
  });
}

test('enquiry and chat screens do not expose contact links', () => {
  const roots = [
    path.join(__dirname, '..', 'bookings'),
    path.join(__dirname, '..', 'messages')
  ];
  const text = roots.flatMap(files).map((file) => fs.readFileSync(file, 'utf8')).join('\n');
  expect(text).not.toMatch(/tel:|mailto:|wa\.me/i);
  expect(text).not.toMatch(/book now|pay now/i);
});
