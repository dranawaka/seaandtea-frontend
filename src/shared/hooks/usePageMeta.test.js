import { render } from '@testing-library/react';
import { INDEX_ROBOTS } from '../seo/google';
import { usePageMeta } from './usePageMeta';

function Page({ title }) {
  usePageMeta({
    title,
    description: 'Season and local guides.',
    canonical: '/things-to-do',
    image: '/images/logo.webp',
    jsonLd: { '@type': 'Thing', name: 'Sea & Tea' }
  });
  return null;
}

test('usePageMeta sets tags and removes them on unmount', () => {
  const view = render(<Page title="Things to do in Sri Lanka" />);
  expect(document.title).toBe('Things to do in Sri Lanka');
  expect(document.querySelector('meta[name="description"]')).toHaveAttribute('content', 'Season and local guides.');
  expect(document.querySelector('link[rel="canonical"]')).toHaveAttribute('href', 'https://www.seaandtea.com/things-to-do');
  expect(document.querySelector('meta[property="og:image"]')).toHaveAttribute('content', 'https://www.seaandtea.com/images/logo.webp');
  expect(document.querySelector('meta[property="og:site_name"]')).toHaveAttribute('content', 'Sea & Tea');
  expect(document.querySelector('meta[name="robots"]')).toHaveAttribute('content', INDEX_ROBOTS);
  expect(document.querySelector('meta[name="googlebot"]')).toHaveAttribute('content', INDEX_ROBOTS);
  expect(document.querySelector('script[data-ttd]').textContent).toContain('Thing');
  expect(document.querySelectorAll('meta[name="description"]')).toHaveLength(1);
  view.unmount();
  expect(document.querySelector('[data-ttd-meta]')).toBeNull();
  expect(document.querySelector('script[data-ttd]')).toBeNull();
});

test('usePageMeta rewrites the existing description and keeps prerendered schema until a page replaces it', () => {
  const existing = document.createElement('meta');
  existing.setAttribute('name', 'description');
  existing.setAttribute('content', 'Homepage');
  document.head.appendChild(existing);
  const schema = document.createElement('script');
  schema.id = 'seo-page';
  schema.type = 'application/ld+json';
  schema.textContent = '{"@type":"TouristTrip"}';
  document.head.appendChild(schema);

  function Quiet() {
    usePageMeta({
      title: 'Experience | Sea & Tea',
      description: 'Still loading',
      canonical: '/tour/4'
    });
    return null;
  }

  const view = render(<Quiet />);
  expect(document.querySelectorAll('meta[name="description"]')).toHaveLength(1);
  expect(existing).toHaveAttribute('content', 'Still loading');
  expect(schema.textContent).toContain('TouristTrip');
  view.unmount();
  existing.remove();
  schema.remove();
});
