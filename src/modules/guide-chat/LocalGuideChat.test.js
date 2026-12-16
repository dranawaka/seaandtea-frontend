import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { getVerifiedGuidesPaginated, searchTours } from '../../shared/config/api';
import LocalGuideChat from './LocalGuideChat';

jest.mock('../../shared/config/api', () => ({
  searchTours: jest.fn(),
  getVerifiedGuidesPaginated: jest.fn()
}));

const ella = {
  id: 12,
  title: 'Ella tea country train',
  destination: 'Ella, Nuwara Eliya',
  category: 'TEA_TOURS',
  pricePerPerson: 40,
  guideName: 'Anjali',
  guideIsVerified: true
};

beforeEach(() => {
  searchTours.mockResolvedValue({ content: [ella] });
  getVerifiedGuidesPaginated.mockResolvedValue({
    content: [{
      id: 3,
      verificationStatus: 'VERIFIED',
      userFirstName: 'Nimal',
      userLastName: 'Perera',
      address: 'Negombo',
      averageRating: 4.8
    }]
  });
});

test('the guide quotes a live listing and offers a prefilled custom-trip action', async () => {
  render(
    <MemoryRouter>
      <LocalGuideChat />
    </MemoryRouter>
  );

  await userEvent.click(screen.getByRole('button', { name: 'Local Guide' }));
  expect(await screen.findByText(/Online & ready to help/)).toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: 'Ella & Tea Country' }));
  expect(await screen.findByRole('link', { name: 'Ella tea country train' })).toHaveAttribute('href', '/tour/12');

  await userEvent.type(screen.getByLabelText('Ask the local guide'), '15 nights Negombo to Colombo for 4 guests');
  await userEvent.click(screen.getByRole('button', { name: 'Send' }));

  const action = await screen.findByRole('link', { name: 'Ask Nimal Perera to arrange this trip' });
  const href = action.getAttribute('href');
  expect(href).toContain('guests=4');
  expect(href).toContain('nights=15');
  expect(href).toContain('guideId=3');
  expect(href).toContain('operator=guide');
  expect(href.startsWith('/tours?')).toBe(true);
});
