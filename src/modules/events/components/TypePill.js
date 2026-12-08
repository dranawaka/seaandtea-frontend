import React from 'react';
import { pretty } from '../../thingstodo/utils/labels';

const TypePill = ({ type, tradition }) => (
  <p className="text-xs font-semibold uppercase tracking-wide text-primary-800 dark:text-accent-200">
    <span className="rounded-full bg-primary-50 px-2 py-1 dark:bg-primary-900">{pretty(type)}</span>
    {tradition && tradition !== 'SECULAR' && (
      <span className="ml-2 rounded-full bg-sand px-2 py-1 text-ink dark:bg-primary-800 dark:text-sand">{pretty(tradition)}</span>
    )}
  </p>
);

export default TypePill;
