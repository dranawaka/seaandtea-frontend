import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import FeatureRoute from '../components/FeatureRoute';
import { FeaturesProvider } from './FeaturesContext';
import { getSiteFeatures } from '../config/api';

jest.mock('../config/api', () => ({ getSiteFeatures: jest.fn() }));

const renderShop = () => render(
  <FeaturesProvider>
    <MemoryRouter initialEntries={['/shop']}>
      <Routes>
        <Route path="/" element={<p>Home page</p>} />
        <Route path="/shop" element={<FeatureRoute needs={['shop']}><p>Shop page</p></FeatureRoute>} />
      </Routes>
    </MemoryRouter>
  </FeaturesProvider>
);

afterEach(() => localStorage.clear());

test('sends visitors home once the API says the feature is off, and remembers it', async () => {
  getSiteFeatures.mockResolvedValue({ shop: false });
  renderShop();
  expect(await screen.findByText('Home page')).toBeInTheDocument();
  expect(JSON.parse(localStorage.getItem('seaandtea-features'))).toEqual({ shop: false });
});

test('waits for the API instead of redirecting on an out-of-date value', async () => {
  localStorage.setItem('seaandtea-features', JSON.stringify({ shop: false }));
  getSiteFeatures.mockResolvedValue({ shop: true });
  renderShop();
  expect(screen.getByText('Loading…')).toBeInTheDocument();
  expect(await screen.findByText('Shop page')).toBeInTheDocument();
});

test('keeps the last known switches when the API cannot be reached', async () => {
  localStorage.setItem('seaandtea-features', JSON.stringify({ shop: false }));
  getSiteFeatures.mockRejectedValue(new Error('offline'));
  renderShop();
  expect(await screen.findByText('Home page')).toBeInTheDocument();
});
