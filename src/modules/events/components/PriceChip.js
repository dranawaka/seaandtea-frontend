import React from 'react';
import { priceModel } from '../utils/price';

const PriceChip = ({ event }) => {
  const model = priceModel(event || {});
  return (
    <span className={`rounded-full px-2 py-1 text-xs font-semibold ${model.kind === 'free' ? 'bg-emerald-100 text-emerald-900' : 'bg-primary-50 text-primary-900 dark:bg-primary-800 dark:text-white'}`}>
      {model.kind === 'free' ? 'Free' : model.kind === 'unknown' ? 'Price not published' : 'Ticketed'}
    </span>
  );
};

export default PriceChip;
