import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import GuideApprovalQueue from './GuideApprovalQueue';
import { DialogProvider } from '../../../shared/context/DialogContext';
import { getAdminGuides } from '../../../shared/config/api';

jest.mock('../../../shared/config/api', () => {
  const actual = jest.requireActual('../../../shared/config/api');
  return {
    ...actual,
    getAdminGuides: jest.fn()
  };
});

const pendingGuide = {
  id: 4,
  userFirstName: 'KingSix',
  userLastName: 'Dx',
  userEmail: 'kingsixdx@gmail.com',
  verificationStatus: 'PENDING',
  specialties: [{ specialty: 'Cultural tours' }, { specialty: 'Cultural Tours' }],
  languages: [{ language: 'English' }]
};

test('the approval queue opens a guide profile for review', async () => {
  getAdminGuides.mockResolvedValue([pendingGuide]);

  render(
    <MemoryRouter>
      <DialogProvider>
        <GuideApprovalQueue token="admin-token" status="PENDING" />
      </DialogProvider>
    </MemoryRouter>
  );

  const profileLinks = await screen.findAllByRole('link', { name: 'KingSix Dx' });
  expect(profileLinks[0]).toHaveAttribute('href', '/admin/guide/4');
  expect(screen.getByRole('link', { name: 'Review' })).toHaveAttribute('href', '/admin/guide/4');
  expect(screen.getByRole('link', { name: 'Edit' })).toHaveAttribute('href', '/admin/guide/4/edit');
});
