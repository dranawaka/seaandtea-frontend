import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Newspaper } from 'lucide-react';
import ArticleAuthor from './ArticleAuthor';
import {
  articleTopic,
  formatArticleDate,
  formatCompactCount,
  readingMinutes,
  storyBlurb
} from '../utils/articleMeta';

function Cover({ post, className }) {
  if (post.coverImageUrl) {
    return <img src={post.coverImageUrl} alt="" className={className} />;
  }
  return (
    <div className={`flex items-center justify-center bg-primary-50 ${className}`}>
      <Newspaper className="h-8 w-8 text-accent-700" aria-hidden="true" />
    </div>
  );
}

export function FeaturedStory({ post }) {
  const topic = articleTopic(post);
  const blurb = storyBlurb(post);
  const minutes = readingMinutes(blurb, { summary: true });
  const author = post.authorDisplayName || post.authorName;
  const date = formatArticleDate(post.createdAt);
  const views = formatCompactCount(post.viewCount);
  const comments = Number(post.commentCount) || 0;

  return (
    <Link
      to={`/articles/${post.id}`}
      className="group flex h-full flex-col rounded-2xl border border-gray-200 bg-white p-4 shadow-card transition hover:border-primary-200 sm:p-5"
    >
      <h2 className="font-display text-[1.65rem] font-medium leading-tight text-primary-900 sm:text-3xl">
        {post.title}
      </h2>
      <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-gray-500">
        {topic && <span>{topic.label}</span>}
        {(author || post.authorImageUrl) && (
          <span className="inline-flex items-center gap-1.5">
            {topic && <span aria-hidden="true">·</span>}
            <span>By</span>
            <ArticleAuthor name={author} imageUrl={post.authorImageUrl} size="sm" />
          </span>
        )}
        <span>{(topic || author || post.authorImageUrl) ? '· ' : ''}{minutes} min read</span>
      </p>
      <div className="relative mt-4 min-h-0 flex-1 overflow-hidden rounded-xl">
        <Cover post={post} className="h-72 w-full object-cover sm:h-[26rem] lg:h-[30rem]" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-4 text-white sm:p-5">
          {blurb && (
            <p className="max-w-xl text-sm leading-snug text-white line-clamp-3 sm:text-base">{blurb}</p>
          )}
          <p className="mt-2 text-xs text-white/80">
            {[
              date,
              `${views} ${views === '1' ? 'view' : 'views'}`,
              `${comments} ${comments === 1 ? 'comment' : 'comments'}`
            ].filter(Boolean).join(' · ')}
          </p>
          <span className="journal-cta mt-3 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold">
            Read the Journal
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}

export function StoryRailCard({ post }) {
  const topic = articleTopic(post);
  const blurb = storyBlurb(post);
  const minutes = readingMinutes(blurb, { summary: true });
  const date = formatArticleDate(post.createdAt);
  const views = formatCompactCount(post.viewCount);
  const kicker = [topic?.label, `${minutes} min read`].filter(Boolean).join(' · ');

  return (
    <Link
      to={`/articles/${post.id}`}
      className="group flex h-full flex-col rounded-2xl border border-gray-200 bg-white p-3.5 shadow-card transition hover:border-primary-200 sm:p-4"
    >
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gray-500">{kicker}</p>
      <Cover post={post} className="mt-2.5 h-36 w-full rounded-lg object-cover sm:h-40" />
      <h3 className="mt-3 font-display text-xl font-medium leading-snug text-primary-900 group-hover:text-primary-700">
        {post.title}
      </h3>
      {blurb && (
        <p className="mt-1.5 flex-1 text-sm leading-relaxed text-ink/70 line-clamp-3">{blurb}</p>
      )}
      <p className="mt-3 text-xs text-gray-500">
        {[date, `${views} ${views === '1' ? 'view' : 'views'}`].filter(Boolean).join(' · ')}
      </p>
    </Link>
  );
}
