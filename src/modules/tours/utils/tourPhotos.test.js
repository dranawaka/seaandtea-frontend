import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PhotoGrid } from '../pages/TourDetail';
import { galleryLayout, orderedPhotoUrls, MAX_TOUR_PHOTOS } from './tourPhotos';

describe('orderedPhotoUrls', () => {
  test('puts the cover photo first and drops duplicates', () => {
    const urls = orderedPhotoUrls([
      { imageUrl: 'https://cdn.example/b.jpg', isPrimary: false },
      { imageUrl: 'https://cdn.example/a.jpg', isPrimary: true },
      { url: 'https://cdn.example/a.jpg' },
      { imageUrl: 'https://cdn.example/c.jpg' }
    ]);
    expect(urls).toEqual([
      'https://cdn.example/a.jpg',
      'https://cdn.example/b.jpg',
      'https://cdn.example/c.jpg'
    ]);
  });
});

describe('galleryLayout', () => {
  test('shows a cover, two side photos, and the count of the rest', () => {
    const photos = Array.from({ length: 21 }, (_, index) => `https://cdn.example/${index}.jpg`);
    const layout = galleryLayout(photos);
    expect(layout.hero).toBe(photos[0]);
    expect(layout.side).toEqual([photos[1], photos[2]]);
    expect(layout.extra).toBe(18);
    expect(layout.firstHidden).toBe(3);
  });

  test('hides the extra count when every photo is already on screen', () => {
    const layout = galleryLayout(['https://cdn.example/a.jpg', 'https://cdn.example/b.jpg']);
    expect(layout.side).toEqual(['https://cdn.example/b.jpg']);
    expect(layout.extra).toBe(0);
  });

  test('keeps at most the tour photo limit', () => {
    const images = Array.from({ length: 40 }, (_, index) => ({ imageUrl: `https://cdn.example/${index}.jpg` }));
    expect(orderedPhotoUrls(images)).toHaveLength(MAX_TOUR_PHOTOS);
  });
});

describe('PhotoGrid', () => {
  test('shows the cover, two side photos, and opens the rest from the count', async () => {
    const photos = Array.from({ length: 21 }, (_, index) => `https://cdn.example/${index}.jpg`);
    render(<PhotoGrid images={photos} title="Ancient Cities" />);

    expect(screen.getByRole('button', { name: 'View cover photo, 1 of 21' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'View photo 2 of 21' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'View photo 3 of 21' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'View photo 4 of 21' })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Show 18 more photos' }));

    expect(screen.getByRole('dialog', { name: 'Tour photos' })).toBeInTheDocument();
    expect(screen.getByText('4 / 21')).toBeInTheDocument();
  });
});
