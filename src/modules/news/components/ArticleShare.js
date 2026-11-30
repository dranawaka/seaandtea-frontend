import React, { useState } from 'react';
import { Check, Facebook, Link2, Linkedin, Share2, Twitter } from 'lucide-react';
import { CANONICAL_HOST } from '../../../shared/hooks/usePageMeta';

export function articlePublicUrl(id) {
  const local = typeof window !== 'undefined'
    && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
  const host = local ? window.location.origin : CANONICAL_HOST;
  return `${host}/articles/${id}`;
}

const openShare = (url) => {
  window.open(url, '_blank', 'noopener,noreferrer,width=640,height=640');
};

const ArticleShare = ({ title, url, text }) => {
  const [copied, setCopied] = useState(false);
  const shareText = text || title || 'Sea & Tea';
  const encodedUrl = encodeURIComponent(url);
  const encodedText = encodeURIComponent(shareText);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const nativeShare = async () => {
    if (!navigator.share) {
      copyLink();
      return;
    }
    try {
      await navigator.share({ title: shareText, text: shareText, url });
    } catch {
      // The visitor dismissed the share sheet.
    }
  };

  const buttons = [
    {
      name: 'Facebook',
      icon: Facebook,
      onClick: () => openShare(`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`)
    },
    {
      name: 'X',
      icon: Twitter,
      onClick: () => openShare(`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedText}`)
    },
    {
      name: 'WhatsApp',
      icon: Share2,
      onClick: () => openShare(`https://wa.me/?text=${encodeURIComponent(`${shareText} ${url}`)}`)
    },
    {
      name: 'LinkedIn',
      icon: Linkedin,
      onClick: () => openShare(`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`)
    }
  ];

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm font-medium text-gray-600 mr-1">Share</span>
      {typeof navigator !== 'undefined' && navigator.share && (
        <button
          type="button"
          onClick={nativeShare}
          className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-700 hover:border-primary-300 hover:text-primary-800"
        >
          <Share2 className="h-4 w-4" />
          Share
        </button>
      )}
      {buttons.map((item) => (
        <button
          key={item.name}
          type="button"
          onClick={item.onClick}
          className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-700 hover:border-primary-300 hover:text-primary-800"
          aria-label={`Share on ${item.name}`}
        >
          <item.icon className="h-4 w-4" />
          {item.name}
        </button>
      ))}
      <button
        type="button"
        onClick={copyLink}
        className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-700 hover:border-primary-300 hover:text-primary-800"
      >
        {copied ? <Check className="h-4 w-4 text-green-600" /> : <Link2 className="h-4 w-4" />}
        {copied ? 'Copied' : 'Copy link'}
      </button>
    </div>
  );
};

export default ArticleShare;
