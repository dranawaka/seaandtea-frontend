import React, { useState } from 'react';
import { Share2 } from 'lucide-react';

const ShareButton = ({ title }) => {
  const [notice, setNotice] = useState('');
  const share = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        if (error && error.name === 'AbortError') return;
      }
    }
    await navigator.clipboard.writeText(url);
    setNotice('Link copied');
  };
  return (
    <div className="inline-flex items-center gap-2">
      <button type="button" className="btn-outline inline-flex min-h-[44px] items-center gap-2" onClick={share}>
        <Share2 aria-hidden="true" className="h-4 w-4" />
        Share
      </button>
      <span className="sr-only" aria-live="polite">{notice}</span>
    </div>
  );
};

export default ShareButton;
