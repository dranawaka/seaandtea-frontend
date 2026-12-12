import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import AdminEditGuide from './AdminEditGuide';
import { getGuideForAdmin } from '../../../shared/config/api';

jest.mock('../../../shared/context/AuthContext', () => ({
  useAuth: () => ({
    user: { role: 'ADMIN', firstName: 'Ada', lastName: 'Admin' },
    isLoading: false,
    token: 'admin-token',
    logout: jest.fn()
  })
}));

jest.mock('../../../shared/config/api', () => {
  const actual = jest.requireActual('../../../shared/config/api');
  return {
    ...actual,
    getGuideForAdmin: jest.fn()
  };
});

const guide = {
  id: 7,
  userFirstName: 'Nimal',
  userLastName: 'Perera',
  userEmail: 'nimal@example.com',
  profilePictureUrl: 'https://cdn.example/nimal.jpg',
  bio: 'Tea country walks and village visits across the highlands of Sri Lanka.',
  address: 'Kandy',
  nationalId: '199012345678',
  licenceNumber: 'SLTDA-1',
  hourlyRate: 25,
  dailyRate: 180,
  responseTimeHours: 12,
  isAvailable: true,
  verificationStatus: 'VERIFIED',
  verificationDocuments: ['https://files.example/id.pdf'],
  specialties: [{ specialty: 'Tea Tours', yearsExperience: 8, certificationUrl: 'https://files.example/cert.pdf' }],
  languages: [{ language: 'English', proficiencyLevel: 'NATIVE' }]
};

function renderEditor() {
  return render(
    <MemoryRouter initialEntries={['/admin/guide/7/edit']}>
      <Routes>
        <Route path="/admin/guide/:id/edit" element={<AdminEditGuide />} />
      </Routes>
    </MemoryRouter>
  );
}

test('admin edits the same guide fields and can change that guide photo', async () => {
  getGuideForAdmin.mockResolvedValue(guide);
  global.fetch = jest.fn((url, options = {}) => {
    if (options.method === 'PUT') {
      return Promise.resolve({ ok: true, status: 200, json: async () => guide });
    }
    return Promise.resolve({ ok: true, status: 200, json: async () => [] });
  });
  localStorage.setItem('authToken', 'admin-token');

  renderEditor();

  expect(await screen.findByRole('heading', { name: 'Nimal Perera' })).toBeInTheDocument();
  expect(screen.getByDisplayValue('Kandy')).toBeInTheDocument();
  expect(screen.getByDisplayValue('199012345678')).toBeInTheDocument();
  expect(screen.getByDisplayValue('SLTDA-1')).toBeInTheDocument();
  expect(screen.getByDisplayValue('8')).toBeInTheDocument();
  expect(screen.getByText('Tea Tours')).toBeInTheDocument();
  expect(screen.getByText('English')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Upload Photo' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Change profile photo' })).toBeInTheDocument();
  expect(document.querySelector('img').getAttribute('src')).toBe('https://cdn.example/nimal.jpg');

  await userEvent.click(screen.getByRole('button', { name: 'Update Guide Profile' }));

  await waitFor(() => expect(screen.getByText('Guide profile updated.')).toBeInTheDocument());
  const updateCall = global.fetch.mock.calls.find(([, options]) => options && options.method === 'PUT');
  expect(updateCall[0]).toContain('/guides/7');
  const body = JSON.parse(updateCall[1].body);
  expect(body.address).toBe('Kandy');
  expect(body.nationalId).toBe('199012345678');
  expect(body.licenceNumber).toBe('SLTDA-1');
  expect(body.specialties).toEqual([
    { specialty: 'Tea Tours', yearsExperience: 8, certificationUrl: 'https://files.example/cert.pdf' }
  ]);
  expect(body.languages).toEqual([{ language: 'English', proficiencyLevel: 'NATIVE' }]);
  expect(body.verificationDocuments).toEqual(['https://files.example/id.pdf']);
  expect(body.imageFocusX).toBe(50);
  expect(body.imageFocusY).toBe(50);
  expect(body.imageFocusZoom).toBe(100);
  expect(screen.getByLabelText('X (%)')).toBeInTheDocument();
  expect(screen.getByLabelText('Y (%)')).toBeInTheDocument();
  expect(screen.getByRole('slider', { name: 'Zoom' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Reset to center' })).toBeDisabled();

  const file = new File(['photo'], 'nimal.png', { type: 'image/png' });
  const input = document.querySelector('input[type="file"]');
  await userEvent.upload(input, file);

  await waitFor(() => {
    const uploadCall = global.fetch.mock.calls.find(([, options]) => options && options.method === 'POST');
    expect(uploadCall).toBeTruthy();
    expect(uploadCall[0]).toContain('/guides/7/picture');
    expect(uploadCall[1].body).toBeInstanceOf(FormData);
  });
});
