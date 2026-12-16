import React from 'react';
import { Navigate } from 'react-router-dom';
import { useFeatures } from '../context/FeaturesContext';

/** Shows a page only while every feature in `needs` is on. */
export default function FeatureRoute({ needs, fallback = '/', children }) {
  const features = useFeatures();
  if (needs.every((key) => features[key])) return children;
  if (!features.ready) return <p className="p-8">Loading…</p>;
  return <Navigate to={fallback} replace />;
}
