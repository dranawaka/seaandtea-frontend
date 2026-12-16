import React from 'react';
import { Link } from 'react-router-dom';
import { usePageMeta } from '../../../shared/hooks/usePageMeta';
import { SHARE_IMAGE } from '../../../shared/seo/publicPages';
import { useFeatures } from '../../../shared/context/FeaturesContext';

const NotFound = () => {
  const features = useFeatures();
  usePageMeta({
    title: 'Page not found | Sea & Tea',
    description: 'This page does not exist on Sea & Tea.',
    image: SHARE_IMAGE,
    noindex: true
  });

  return (
    <div className="min-h-screen bg-sand">
      <div className="max-w-3xl mx-auto px-4 py-20 text-center sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-accent-700 mb-3">404</p>
        <h1 className="font-display text-4xl md:text-5xl font-medium text-primary-900 mb-4">Page not found</h1>
        <p className="text-lg text-ink/70 mb-8">
          That address is not a page on Sea & Tea.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link to="/" className="btn-primary">Home</Link>
          {features.tours && <Link to="/tours" className="btn-outline">Experiences</Link>}
          <Link to="/guides" className="btn-outline">Guides</Link>
          {features.shop && <Link to="/shop" className="btn-outline">Shop</Link>}
        </div>
      </div>
    </div>
  );
};

export default NotFound;
