import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, Link } from 'react-router-dom';
import ScrollToTop from './ScrollToTop';

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ScrollToTop />
      <footer>
        <Link to="/contact">Contact</Link>
      </footer>
      <Routes>
        <Route path="/" element={<h1>Home</h1>} />
        <Route path="/contact" element={<h1>Get in touch</h1>} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  window.scrollTo = jest.fn();
  window.requestAnimationFrame = (callback) => {
    callback();
    return 1;
  };
  window.cancelAnimationFrame = jest.fn();
});

test('opening Contact from the footer starts at the top of the page', async () => {
  renderAt('/');
  window.scrollTo.mockClear();
  const link = screen.getByRole('link', { name: 'Contact' });
  link.focus();
  fireEvent.click(link);

  expect(screen.getByRole('heading', { name: 'Get in touch' })).toBeInTheDocument();
  expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
  expect(document.activeElement).not.toBe(screen.getByRole('link', { name: 'Contact' }));
});

test('a hash link keeps its in-page position', () => {
  renderAt('/#regions');

  expect(window.scrollTo).not.toHaveBeenCalled();
});
