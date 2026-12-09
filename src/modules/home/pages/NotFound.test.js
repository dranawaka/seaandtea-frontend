import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import NotFound from './NotFound';
import Privacy from './Privacy';
import Terms from './Terms';

jest.mock('../../../shared/hooks/useSiteContact', () => ({
  useSiteContact: () => ({ emails: ['info@seaandtea.com'], phones: [], address: '', ready: true })
}));

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </MemoryRouter>
  );
}

test('an unknown address is a page not found and is hidden from search', () => {
  renderAt('/this-page-does-not-exist');
  expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  expect(document.querySelector('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
});

test('privacy and terms are real pages', () => {
  renderAt('/privacy');
  expect(screen.getByRole('heading', { name: 'Privacy policy' })).toBeInTheDocument();
  expect(screen.getAllByText(/info@seaandtea.com/).length).toBeGreaterThan(0);
  expect(screen.getByText(/does not take payment for tours/i)).toBeInTheDocument();

  renderAt('/terms');
  expect(screen.getByRole('heading', { name: 'Terms of use' })).toBeInTheDocument();
  expect(screen.getByText(/does not issue refunds/i)).toBeInTheDocument();
});
