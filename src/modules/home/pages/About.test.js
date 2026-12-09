import React from 'react';
import { render, screen } from '@testing-library/react';
import About from './About';

test('about does not invent traveler or satisfaction figures', () => {
  render(<About />);
  expect(screen.getByRole('heading', { name: 'How a trip is arranged' })).toBeInTheDocument();
  expect(screen.getByText(/does not take payment for tours/i)).toBeInTheDocument();
  expect(screen.queryByText(/200\+/)).not.toBeInTheDocument();
  expect(screen.queryByText(/96%/)).not.toBeInTheDocument();
  expect(screen.queryByText(/happy travelers/i)).not.toBeInTheDocument();
});
