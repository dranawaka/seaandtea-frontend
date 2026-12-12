import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { getVerifiedGuidesPaginated } from '../../../shared/config/api';
import { useAuth } from '../../../shared/context/AuthContext';
import Guides from './Guides';

jest.mock('../../../shared/config/api', () => ({
  getVerifiedGuidesPaginated: jest.fn()
}));

jest.mock('../../../shared/context/AuthContext', () => ({
  useAuth: jest.fn()
}));

const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

const guides = {
  content: [
    {
      id: 1,
      userId: 9,
      userFirstName: 'Kamal',
      userLastName: 'Deshappriya',
      companyName: 'Ceylon My Dream',
      address: 'Ja-Ela',
      profileImageUrl: 'https://cdn.example/kamal.jpg',
      imageFocusX: 20,
      imageFocusY: 80,
      bio: 'Private tours and day trips across ancient cities, tea country, wildlife parks, and coastal beaches.',
      hourlyRate: '10.00',
      dailyRate: '200.00',
      responseTimeHours: 24,
      totalTours: 54,
      isAvailable: true,
      createdAt: daysAgo(3),
      languages: [
        { language: 'English', proficiencyLevel: 'NATIVE' },
        { language: 'French', proficiencyLevel: 'FLUENT' },
        { language: 'Sinhala', proficiencyLevel: 'NATIVE' }
      ],
      specialties: [
        { specialty: 'Private Tours', yearsExperience: 8 },
        { specialty: 'Wildlife Safaris', yearsExperience: 4 },
        { specialty: 'Hill Country', yearsExperience: 6 }
      ]
    },
    {
      id: 2,
      userId: 5,
      userFirstName: 'Shehan',
      userLastName: 'Croos',
      companyName: 'Pearl Paradise Tours',
      address: 'Negombo',
      bio: 'Custom Sri Lanka itineraries for couples and small groups.',
      dailyRate: 60.5,
      responseTimeHours: 2,
      totalTours: 0,
      isAvailable: false,
      createdAt: daysAgo(90),
      languages: [{ language: 'English' }],
      specialties: []
    },
    {
      id: 3,
      userId: 11,
      userFirstName: 'Anjali',
      userLastName: 'Fernando',
      address: 'Galle',
      hourlyRate: 15,
      responseTimeHours: 1,
      totalTours: 1,
      isAvailable: true,
      createdAt: daysAgo(40),
      languages: [],
      specialties: []
    }
  ],
  totalPages: 1,
  totalElements: 3
};

function Where() {
  const location = useLocation();
  return <div data-testid="where">{location.pathname}{location.search}</div>;
}

function renderGuides() {
  return render(
    <MemoryRouter initialEntries={['/guides']}>
      <Routes>
        <Route path="/guides" element={<Guides />} />
        <Route path="*" element={<Where />} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  getVerifiedGuidesPaginated.mockResolvedValue(guides);
  useAuth.mockReturnValue({ user: null, isAuthenticated: false });
});

test('renders the horizontal guide card from profile fields', async () => {
  renderGuides();

  expect(await screen.findByRole('heading', { name: 'Find your perfect Sri Lankan guide' })).toBeInTheDocument();
  expect(await screen.findByRole('option', { name: 'Ja-Ela' })).toBeInTheDocument();
  expect(screen.getByRole('option', { name: 'All Locations' })).toBeInTheDocument();

  const kamal = screen.getByRole('heading', { name: 'Kamal Deshappriya' }).closest('article');
  const photo = within(kamal).getByRole('img', { name: 'Kamal Deshappriya' });
  expect(photo).toHaveAttribute('src', 'https://cdn.example/kamal.jpg');
  expect(photo).toHaveStyle({ objectPosition: '20% 80%' });
  expect(kamal.querySelectorAll('img')).toHaveLength(1);
  expect(within(kamal).getByText('Available')).toBeInTheDocument();
  expect(within(kamal).getByText('New')).toBeInTheDocument();
  expect(within(kamal).getByText('Ceylon My Dream · Ja-Ela')).toBeInTheDocument();
  expect(within(kamal).getByText('54 tours · Replies within 24h')).toBeInTheDocument();
  expect(within(kamal).getByText('English')).toBeInTheDocument();
  expect(within(kamal).getByText('Private Tours')).toBeInTheDocument();
  expect(within(kamal).getByText('+2 more')).toBeInTheDocument();
  expect(within(kamal).queryByText(/NATIVE/)).not.toBeInTheDocument();
  expect(within(kamal).queryByText(/8y/)).not.toBeInTheDocument();
  expect(within(kamal).getByText(/From/).textContent).toBe('From $200 / day ($10/hr)');
  expect(within(kamal).getByRole('link', { name: 'View profile' })).toHaveAttribute('href', '/guide/1');
  expect(within(kamal).getByRole('link', { name: 'Message' })).toHaveAttribute('href', '/login');

  const shehan = screen.getByRole('heading', { name: 'Shehan Croos' }).closest('article');
  expect(shehan.querySelector('img')).toBeNull();
  expect(within(shehan).getByText('Local guide')).toBeInTheDocument();
  expect(within(shehan).getAllByText('S')).toHaveLength(1);
  expect(within(shehan).getByText('Unavailable')).toBeInTheDocument();
  expect(within(shehan).queryByText('New')).not.toBeInTheDocument();
  expect(within(shehan).getByText('Replies within 2h')).toBeInTheDocument();
  expect(within(shehan).queryByText(/tours/)).not.toBeInTheDocument();
  expect(within(shehan).getByText(/From/).textContent).toBe('From $60.50 / day');

  const anjali = screen.getByRole('heading', { name: 'Anjali Fernando' }).closest('article');
  expect(within(anjali).getByText('1 tour · Replies within 1h')).toBeInTheDocument();
  expect(within(anjali).getByText(/From/).textContent).toBe('From $15 /hr');
  expect(screen.queryByText('Basic Information')).not.toBeInTheDocument();
  expect(screen.queryByText('Message to arrange')).not.toBeInTheDocument();
  expect(screen.getAllByText('New')).toHaveLength(1);
});

test('a signed-in visitor messages another guide and not their own profile', async () => {
  useAuth.mockReturnValue({ user: { id: 5 }, isAuthenticated: true });
  renderGuides();

  await screen.findByRole('option', { name: 'Ja-Ela' });
  const kamal = screen.getByRole('heading', { name: 'Kamal Deshappriya' }).closest('article');
  const shehan = screen.getByRole('heading', { name: 'Shehan Croos' }).closest('article');
  expect(within(shehan).queryByRole('button', { name: 'Message' })).not.toBeInTheDocument();
  expect(within(shehan).queryByRole('link', { name: 'Message' })).not.toBeInTheDocument();
  expect(within(shehan).getAllByRole('link', { name: 'View profile' })).toHaveLength(2);

  await userEvent.click(within(kamal).getByRole('button', { name: 'Message' }));
  expect(await screen.findByTestId('where')).toHaveTextContent('/messages/new?providerType=GUIDE&providerId=1');
});
