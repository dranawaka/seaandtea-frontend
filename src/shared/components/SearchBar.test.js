import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import SearchBar from './SearchBar';

function LocationProbe() {
  const location = useLocation();
  return <div>{`${location.pathname}${location.search}`}</div>;
}

function renderSearch() {
  render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="*" element={<><SearchBar /><LocationProbe /></>} />
      </Routes>
    </MemoryRouter>
  );
}

test('a single-place region searches tours with date, guests, and category', async () => {
  renderSearch();
  await userEvent.selectOptions(screen.getByLabelText('Location or region'), 'kandy');
  await userEvent.selectOptions(screen.getByLabelText('Guests'), '3');
  await userEvent.selectOptions(screen.getByLabelText('Category'), 'CULTURAL_TOURS');
  await userEvent.type(screen.getByLabelText('Dates'), '2027-03-15');
  await userEvent.click(screen.getByRole('button', { name: 'Search' }));

  expect(screen.getByText('/tours?date=2027-03-15&category=CULTURAL_TOURS&guests=3&destination=Kandy')).toBeInTheDocument();
});

test('a multi-place region opens that destination with the same trip details', async () => {
  renderSearch();
  await userEvent.selectOptions(screen.getByLabelText('Location or region'), 'ella-tea-country');
  await userEvent.selectOptions(screen.getByLabelText('Guests'), '2');
  await userEvent.click(screen.getByRole('button', { name: 'Search' }));

  expect(screen.getByText('/destinations/ella-tea-country?guests=2')).toBeInTheDocument();
});
