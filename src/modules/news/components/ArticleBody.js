import React from 'react';
import { articleHtmlForDisplay } from '../utils/articleHtml';

const ArticleBody = ({ html, className = '' }) => {
  const safe = articleHtmlForDisplay(html);
  if (!safe) return null;
  return (
    <div
      className={`article-body ${className}`.trim()}
      dangerouslySetInnerHTML={{ __html: safe }}
    />
  );
};

export default ArticleBody;
