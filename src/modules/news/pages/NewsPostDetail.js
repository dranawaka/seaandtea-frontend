import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, MessageCircle, ThumbsUp, User } from 'lucide-react';
import { getNewsByIdApi } from '../../../shared/config/api';
import { usePageMeta } from '../../../shared/hooks/usePageMeta';
import { plainTextFromHtml } from '../utils/articleHtml';
import ArticleBody from '../components/ArticleBody';
import ArticleShare, { articlePublicUrl } from '../components/ArticleShare';

const NewsPostDetail = () => {
  const { id } = useParams();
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
    getNewsByIdApi(numId)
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
  }, [numId]);

  const description = post
    ? (post.excerpt || plainTextFromHtml(post.body)).slice(0, 155)
    : 'Stories from Sri Lanka.';

  usePageMeta({
    title: post ? `${post.title} | Sea & Tea` : 'Article | Sea & Tea',
    description,
    canonical: numId ? `/articles/${numId}` : '/articles',
    image: post?.coverImageUrl || undefined,
    jsonLd: post ? {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: post.title,
      datePublished: post.createdAt,
      dateModified: post.updatedAt || post.createdAt,
      author: post.authorDisplayName ? { '@type': 'Person', name: post.authorDisplayName } : undefined,
      image: post.coverImageUrl || undefined
    } : null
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

  const dateStr = post.createdAt
    ? new Date(post.createdAt).toLocaleDateString(undefined, { dateStyle: 'long' })
    : '';
  const shareUrl = articlePublicUrl(post.id);

  return (
    <div className="min-h-screen bg-sand py-12">
      <article className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link
          to="/articles"
          className="inline-flex items-center text-gray-600 hover:text-primary-700 mb-8 text-sm font-medium"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          All articles
        </Link>

        {post.coverImageUrl && (
          <img
            src={post.coverImageUrl}
            alt=""
            className="mb-8 h-72 w-full rounded-3xl object-cover sm:h-96"
          />
        )}

        <header className="mb-8">
          <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500 mb-4">
            {dateStr && (
              <span className="flex items-center gap-1">
                <Calendar className="h-4 w-4" />
                {dateStr}
              </span>
            )}
            {post.authorDisplayName && (
              <span className="flex items-center gap-1">
                <User className="h-4 w-4" />
                {post.authorDisplayName}
              </span>
            )}
            {(post.likeCount ?? 0) > 0 && (
              <span className="flex items-center gap-1">
                <ThumbsUp className="h-4 w-4" /> {post.likeCount}
              </span>
            )}
            {(post.commentCount ?? 0) > 0 && (
              <span className="flex items-center gap-1">
                <MessageCircle className="h-4 w-4" /> {post.commentCount}
              </span>
            )}
          </div>
          <h1 className="font-display text-4xl md:text-5xl font-medium text-primary-900 mb-4">
            {post.title}
          </h1>
          {post.excerpt && (
            <p className="text-lg leading-relaxed text-ink/70">{post.excerpt}</p>
          )}
        </header>

        <ArticleBody html={post.body} />

        <div className="mt-10 border-t border-gray-200 pt-6">
          <ArticleShare title={post.title} text={post.excerpt || post.title} url={shareUrl} />
        </div>
      </article>
    </div>
  );
};

export default NewsPostDetail;
