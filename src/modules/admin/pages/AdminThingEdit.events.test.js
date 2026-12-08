import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

jest.mock('../../../shared/context/AuthContext', () => ({
  useAuth: () => ({ user: { role: 'ADMIN' }, isLoading: false, token: 'admin-token' })
}));

jest.mock('../../../shared/config/api', () => ({
  adminGetThing: jest.fn(),
  adminUpdateThing: jest.fn(),
  adminCreateThing: jest.fn(),
  adminSetThingStatus: jest.fn(),
  listThingsDestinations: jest.fn(),
  uploadThingImage: jest.fn(),
  deleteImageApi: jest.fn(),
  validateUploadFile: jest.fn(),
  UPLOAD_CONSTRAINTS: { MAX_SIZE_MB: 5, ALLOWED_TYPES: ['image/jpeg', 'image/png', 'image/webp'] }
}));

const api = require('../../../shared/config/api');
const AdminThingEdit = require('./AdminThingEdit').default;

const ravenz = {
  id: 4,
  slug: 'ravenz-2-wennappuwa',
  name: 'Ravenz 2.0',
  status: 'PUBLISHED',
  summary: 'Ravenz 2.0 at Chill Bay Restaurant in Wennappuwa.',
  description: 'A night at Chill Bay.',
  destination: { slug: 'wennappuwa', name: 'Wennappuwa' },
  type: 'MUSIC',
  tradition: 'SECULAR',
  recurrenceType: 'ONE_OFF',
  typicalStartMonth: 12,
  venueName: 'Chill Bay Restaurant',
  venueAddress: 'Wennappuwa',
  heroImageUrl: '/images/events/ravenz-2-wennappuwa.jpg',
  heroImageAlt: 'Poster for Ravenz 2.0',
  heroFocusX: 50,
  heroFocusY: 40,
  free: false,
  priceFrom: 3000,
  priceCurrency: 'LKR',
  organizerName: 'Ravenz Presents',
  tags: ['music'],
  sources: [{ url: 'https://www.spotseeker.lk', label: 'Ticket site', kind: 'PRIMARY' }],
  occurrences: [{ id: 9, year: 2026, startDate: '2026-12-12', endDate: '2026-12-13', startTime: '11:30:00', endTime: '01:30:00', dateStatus: 'CONFIRMED', statusSourceUrl: 'https://www.spotseeker.lk' }]
};

function renderEditor() {
  return render(
    <MemoryRouter initialEntries={['/admin/things-to-do/events/4/edit']}>
      <Routes>
        <Route path="/admin/things-to-do/:type/:id/edit" element={<AdminThingEdit />} />
      </Routes>
    </MemoryRouter>
  );
}

test('event editor loads the saved event and keeps the cover position on save', async () => {
  api.listThingsDestinations.mockResolvedValue([{ slug: 'wennappuwa', name: 'Wennappuwa' }]);
  api.adminGetThing.mockResolvedValue(ravenz);
  api.adminUpdateThing.mockResolvedValue({ id: 4 });

  renderEditor();

  expect(await screen.findByDisplayValue('Ravenz 2.0')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Event information' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Your progress' })).toBeInTheDocument();
  expect(screen.getByDisplayValue('Chill Bay Restaurant')).toBeInTheDocument();
  expect(screen.getByLabelText('Destination')).toHaveValue('wennappuwa');
  expect(screen.getByRole('img', { name: 'Poster for Ravenz 2.0' })).toHaveAttribute('src', '/images/events/ravenz-2-wennappuwa.jpg');
  expect(screen.getByLabelText('Horizontal')).toHaveValue('50');
  expect(screen.getByDisplayValue('2026-12-12')).toBeInTheDocument();

  fireEvent.change(screen.getByLabelText('Horizontal'), { target: { value: '20' } });
  fireEvent.change(screen.getByLabelText('Display size'), { target: { value: '70' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));

  expect(await screen.findByText('Saved.')).toBeInTheDocument();
  const body = api.adminUpdateThing.mock.calls[0][2];
  expect(body.heroFocusX).toBe(20);
  expect(body.heroFocusY).toBe(40);
  expect(body.status).toBe('PUBLISHED');
  expect(body.venueName).toBe('Chill Bay Restaurant');
  expect(body.destinationSlug).toBe('wennappuwa');
  expect(body.occurrences[0].startTime).toBe('11:30');
  expect(body.images).toEqual([
    expect.objectContaining({ url: '/images/events/ravenz-2-wennappuwa.jpg', displayWidth: 70 })
  ]);
});
