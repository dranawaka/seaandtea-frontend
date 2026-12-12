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
  window.scrollTo = jest.fn();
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

test('shows each page once and the range of guides on that page', async () => {
  const roster = Array.from({ length: 11 }, (_, index) => ({
    id: index + 1,
    userId: index + 20,
    userFirstName: 'Guide',
    userLastName: String(index + 1),
    address: 'Colombo',
    isAvailable: true,
    languages: [],
    specialties: []
  }));
  getVerifiedGuidesPaginated.mockResolvedValue({
    content: roster,
    totalPages: 1,
    totalElements: 11
  });

  renderGuides();

  expect(await screen.findByText('Showing 1 to 10 of 11 guides')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Guide 1' })).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Guide 11' })).not.toBeInTheDocument();
  expect(screen.getAllByRole('button', { name: 'Page 1' })).toHaveLength(1);
  expect(screen.getByRole('button', { name: 'Page 2' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Page 1' })).toHaveAttribute('aria-current', 'page');
  expect(screen.getByRole('button', { name: /previous/i })).toBeDisabled();
  expect(screen.getByRole('button', { name: /next/i })).toBeEnabled();

  await userEvent.click(screen.getByRole('button', { name: 'Page 2' }));

  expect(screen.getByRole('heading', { name: 'Guide 11' })).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Guide 1' })).not.toBeInTheDocument();
  expect(screen.getByText('Showing 11 to 11 of 11 guides')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page');
  expect(screen.getByRole('button', { name: /next/i })).toBeDisabled();
  expect(screen.getByRole('button', { name: /previous/i })).toBeEnabled();
  expect(getVerifiedGuidesPaginated).toHaveBeenCalledTimes(1);
  expect(getVerifiedGuidesPaginated).toHaveBeenCalledWith(0, 50);

  await userEvent.selectOptions(screen.getByLabelText(/page size/i), '20');

  expect(screen.getByText('Showing 1 to 11 of 11 guides')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Guide 11' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Page 2' })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: /previous/i })).toBeDisabled();
  expect(screen.getByRole('button', { name: /next/i })).toBeDisabled();
});

test('filters the full catalog by search, location, language, specialty, and availability', async () => {
  const hidden = {
    id: 19,
    userId: 63,
    userFirstName: 'Dhanushka',
    userLastName: 'Weligamage',
    address: 'Gampola',
    bio: 'Hill country driver',
    isAvailable: true,
    languages: [{ language: 'Tamil' }],
    specialties: [{ specialty: 'Train rides' }]
  };
  getVerifiedGuidesPaginated.mockImplementation(async (page) => (
    page === 0
      ? { content: guides.content, totalPages: 2, totalElements: 4 }
      : { content: [hidden], totalPages: 2, totalElements: 4 }
  ));

  renderGuides();

  expect(await screen.findByRole('heading', { name: 'Dhanushka Weligamage' })).toBeInTheDocument();
  expect(screen.getByRole('option', { name: 'Tamil' })).toBeInTheDocument();
  expect(getVerifiedGuidesPaginated).toHaveBeenCalledWith(1, 50);

  const search = screen.getByRole('textbox', { name: 'Search guides' });
  await userEvent.type(search, 'gampola{enter}');
  expect(screen.getByRole('heading', { name: 'Dhanushka Weligamage' })).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Kamal Deshappriya' })).not.toBeInTheDocument();
  expect(screen.getByText('Showing 1 to 1 of 1 guide')).toBeInTheDocument();
  expect(screen.getByRole('option', { name: 'Ja-Ela' })).toBeInTheDocument();

  await userEvent.clear(search);
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Location' }), 'Ja-Ela');
  await userEvent.click(screen.getByRole('button', { name: /apply filters/i }));
  expect(screen.getByRole('heading', { name: 'Kamal Deshappriya' })).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Shehan Croos' })).not.toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Dhanushka Weligamage' })).not.toBeInTheDocument();

  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Location' }), '');
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Language' }), 'French');
  await userEvent.click(screen.getByRole('button', { name: /apply filters/i }));
  expect(screen.getByRole('heading', { name: 'Kamal Deshappriya' })).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Anjali Fernando' })).not.toBeInTheDocument();

  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Language' }), '');
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Specialty' }), 'Train rides');
  await userEvent.click(screen.getByRole('button', { name: /apply filters/i }));
  expect(screen.getByRole('heading', { name: 'Dhanushka Weligamage' })).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Kamal Deshappriya' })).not.toBeInTheDocument();

  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Specialty' }), '');
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Availability' }), 'false');
  await userEvent.click(screen.getByRole('button', { name: /apply filters/i }));
  expect(screen.getByRole('heading', { name: 'Shehan Croos' })).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Kamal Deshappriya' })).not.toBeInTheDocument();

  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Availability' }), '');
  await userEvent.type(search, 'zzzz');
  await userEvent.click(screen.getByRole('button', { name: /apply filters/i }));
  expect(screen.getByText('No guides found matching your criteria.')).toBeInTheDocument();
  expect(screen.getByRole('option', { name: 'Tamil' })).toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: /clear filters/i }));
  expect(screen.getByRole('heading', { name: 'Dhanushka Weligamage' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Kamal Deshappriya' })).toBeInTheDocument();
  expect(screen.getByRole('textbox', { name: 'Search guides' })).toHaveValue('');
});
