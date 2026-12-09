import React from 'react';
import { User } from 'lucide-react';

const SIZES = {
  sm: 'h-6 w-6',
  md: 'h-9 w-9'
};

const ArticleAuthor = ({ name, imageUrl, size = 'md' }) => {
  if (!name && !imageUrl) return null;
  const dim = SIZES[size] || SIZES.md;

  return (
    <span className="inline-flex items-center gap-2 min-w-0">
      {imageUrl ? (
        <img src={imageUrl} alt="" className={`${dim} shrink-0 rounded-full object-cover`} />
      ) : (
        <span className={`${dim} inline-flex shrink-0 items-center justify-center rounded-full bg-primary-50 text-accent-700`}>
          <User className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
        </span>
      )}
      {name && <span className="truncate">{name}</span>}
    </span>
  );
};

export default ArticleAuthor;
