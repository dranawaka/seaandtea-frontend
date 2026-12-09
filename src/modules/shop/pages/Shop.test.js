import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { CartProvider } from '../../../shared/context/CartContext';
import CartDrawer from '../../../shared/components/CartDrawer';

jest.mock('../../../shared/context/AuthContext', () => ({
  useAuth: () => ({ token: null, isAuthenticated: false })
}));

jest.mock('../../../shared/config/api', () => ({
  listProductsApi: jest.fn(),
  getBestSellersApi: jest.fn(),
  getCartApi: jest.fn(),
  addCartItemApi: jest.fn(),
  updateCartItemApi: jest.fn(),
  removeCartItemApi: jest.fn(),
  getProductsApi: jest.fn(),
  getProductByIdApi: jest.fn()
}));

const api = require('../../../shared/config/api');
const Shop = require('./Shop').default;

const product = {
  id: 1,
  name: 'Ceylon Orange Pekoe',
  description: 'Black tea from Dimbula',
  imageUrls: ['https://example.com/tea.jpg'],
  currentPrice: 18,
  originalPrice: 24,
  discountPercentage: 25,
  category: 'tea',
  rating: 4.8,
  reviewCount: 86,
  isBestSeller: true
};

function renderShop() {
  return render(
    <MemoryRouter>
      <CartProvider>
        <Shop />
        <CartDrawer />
      </CartProvider>
    </MemoryRouter>
  );
}

beforeEach(() => {
  localStorage.removeItem('seaandtea_cart_v1');
  localStorage.removeItem('seaandtea_saved_products');
  api.listProductsApi.mockResolvedValue({
    content: [product],
    totalPages: 1,
    totalElements: 1
  });
});

test('the shop catalog adds a product to the cart', async () => {
  renderShop();
  expect(await screen.findByRole('heading', { name: 'Sri Lankan shop' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Ceylon Tea' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Shop Best Sellers' })).toBeInTheDocument();
  fireEvent.click(await screen.findByRole('button', { name: 'Add Ceylon Orange Pekoe to cart' }));
  expect(await screen.findByRole('dialog', { name: /Cart/ })).toBeInTheDocument();
  expect(screen.getAllByText('Ceylon Orange Pekoe').length).toBeGreaterThan(1);
  expect(screen.getByText(/\$18 each/)).toBeInTheDocument();
});

test('browsing Ceylon teas filters the catalog', async () => {
  renderShop();
  await screen.findByRole('heading', { name: 'Ceylon Orange Pekoe' });
  fireEvent.click(screen.getByRole('button', { name: 'Browse Ceylon Teas' }));
  await waitFor(() => {
    expect(api.listProductsApi).toHaveBeenCalledWith(expect.objectContaining({ category: 'tea' }));
  });
});
