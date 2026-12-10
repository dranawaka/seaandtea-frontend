import React, { useState } from 'react';
import { initials } from '../messageFormat';

const SIZES = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-base'
};

export default function Avatar({ name, src, size = 'md' }) {
  const [failed, setFailed] = useState(false);
  const box = SIZES[size] || SIZES.md;
  if (src && !failed) {
    return (
      <img
        src={src}
        alt=""
        className={`${box} shrink-0 rounded-full object-cover`}
        onError={() => setFailed(true)}
      />
    );
  }
  return (
    <span className={`${box} inline-flex shrink-0 items-center justify-center rounded-full bg-primary-100 font-semibold text-primary-800`}>
      {initials(name)}
    </span>
  );
}
