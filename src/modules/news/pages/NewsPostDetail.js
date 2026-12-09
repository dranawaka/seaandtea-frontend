import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { getNewsByIdApi } from '../../../shared/config/api';
import { useAuth } from '../../../shared/context/AuthContext';
import { CANONICAL_HOST, usePageMeta } from '../../../shared/hooks/usePageMeta';
import { breadcrumbJsonLd } from '../../../shared/seo/google';
import { plainTextFromHtml } from '../utils/articleHtml';
import ArticleAuthor from '../components/ArticleAuthor';
import { articleTopic, formatArticleDate, formatCompactCount, readingMinutes } from '../utils/articleMeta';
import ArticleBody from '../components/ArticleBody';
import ArticleDiscussion from '../components/ArticleDiscussion';
import ArticleShare, { articlePublicUrl } from '../components/ArticleShare';

const NewsPostDetail = () => {
  const { id } = useParams();
  const { token } = useAuth();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const numId = id ? parseInt(id, 10) : null;

  useEffect(() => {
    if (!numId || Number.isNaN(numId)) {
      setError('Invalid article');
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    getNewsByIdApi(numId, token)
      .then((data) => {
        if (cancelled) return;
        if (!data) setError('Article not found or not published.');
        else setPost(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Article not found');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [numId, token]);

  const description = post
    ? (post.excerpt || plainTextFromHtml(post.body)).slice(0, 155)
    : 'Stories from Sri Lanka.';

  usePageMeta({
    title: post ? `${post.title} | Sea & Tea` : 'Article | Sea & Tea',
    description,
    canonical: numId ? `/articles/${numId}` : '/articles',
    image: post?.coverImageUrl || undefined,
    jsonLd: post ? [
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: post.title,
        description,
        mainEntityOfPage: `${CANONICAL_HOST}/articles/${numId}`,
        datePublished: post.createdAt,
        dateModified: post.updatedAt || post.createdAt,
        author: post.authorDisplayName ? {
          '@type': 'Person',
          name: post.authorDisplayName,
          image: post.authorImageUrl || undefined
        } : { '@id': `${CANONICAL_HOST}/#organization` },
        publisher: { '@id': `${CANONICAL_HOST}/#organization` },
        image: post.coverImageUrl || undefined
      },
      breadcrumbJsonLd([
        { name: 'Home', url: `${CANONICAL_HOST}/` },
        { name: 'Journal', url: `${CANONICAL_HOST}/articles` },
        { name: post.title, url: `${CANONICAL_HOST}/articles/${numId}` }
      ])
    ] : null
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-sand flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600" />
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="min-h-screen bg-sand flex items-center justify-center">
        <div className="text-center max-w-md px-4">
          <p className="text-gray-600 mb-6">{error || 'Article not found or not published.'}</p>
          <Link to="/articles" className="text-primary-700 hover:underline inline-flex items-center">
            <ArrowLeft className="h-4 w-4 mr-2" />
            All articles
          </Link>
        </div>
      </div>
    );
  }

  const topic = articleTopic(post);
  const dateStr = formatArticleDate(post.createdAt);
  const minutes = readingMinutes(plainTextFromHtml(post.body) || post.excerpt || '');
  const views = formatCompactCount(post.viewCount);
  const shareUrl = articlePublicUrl(post.id);

  return (
    <div className="journal-page min-h-screen py-10 sm:py-14">
      <article className="mx-auto max-w-3xl px-4 sm:px-6">
        <Link
          to="/articles"
          className="mb-8 inline-flex items-center text-sm font-medium text-gray-600 hover:text-primary-800"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Stories
        </Link>

        <header>
          {topic && (
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent-700">{topic.label}</p>
          )}
          <h1 className="font-display mt-2 text-4xl font-medium leading-tight text-primary-900 sm:text-5xl">
            {post.title}
          </h1>
          {post.excerpt && (
            <p className="mt-4 text-lg leading-relaxed text-ink/70">{post.excerpt}</p>
          )}
          <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-gray-500">
            {(post.authorDisplayName || post.authorImageUrl) && (
              <ArticleAuthor name={post.authorDisplayName} imageUrl={post.authorImageUrl} />
            )}
            <span>
              {[dateStr, `${minutes} min read`, `${views} ${views === '1' ? 'view' : 'views'}`].filter(Boolean).join(' · ')}
            </span>
          </div>
        </header>

        {post.coverImageUrl && (
          <img
            src={post.coverImageUrl}
            alt=""
            className="mt-8 h-72 w-full rounded-2xl object-cover shadow-card sm:h-[28rem]"
          />
        )}

        <ArticleBody html={post.body} className="journal-copy mt-10" />

        <ArticleDiscussion post={post} onChange={setPost} />

        <div className="mt-10 border-t border-gray-200 pt-6">
          <ArticleShare title={post.title} text={post.excerpt || post.title} url={shareUrl} />
        </div>
      </article>
    </div>
  );
};

export default NewsPostDetail;
