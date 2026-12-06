import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, ChevronLeft, ChevronRight, Eye, Newspaper } from 'lucide-react';
import { listPublishedNewsApi } from '../../../shared/config/api';
import { usePageMeta } from '../../../shared/hooks/usePageMeta';

const PAGE_SIZE = 9;

const Articles = () => {
  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  usePageMeta({
    title: 'Articles | Sea & Tea',
    description: 'Stories from Sri Lanka: tea country, the coast, and the people who live here.',
    canonical: '/articles'
  });

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    listPublishedNewsApi({ page, size: PAGE_SIZE })
      .then((data) => {
        if (cancelled) return;
        setPosts(data.content || []);
        setTotalPages(data.totalPages || 0);
        setError('');
      })
      .catch((err) => {
        if (!cancelled) {
          setPosts([]);
          setError(err.message || 'Articles could not be loaded.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [page]);

  return (
    <div className="min-h-screen bg-sand py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-accent-700">Stories</p>
        <h1 className="font-display text-4xl md:text-5xl font-medium text-primary-900 mt-2">From the island</h1>
        <p className="mt-3 max-w-2xl text-ink/70">Guides, tea, coast roads, and the places in between. Published by the Sea & Tea team.</p>

        {loading && (
          <div className="mt-12 flex justify-center">
            <div className="h-10 w-10 animate-spin rounded-full border-b-2 border-primary-600" />
          </div>
        )}

        {!loading && error && (
          <p className="mt-10 rounded-2xl border border-red-200 bg-red-50 px-6 py-4 text-red-700">{error}</p>
        )}

        {!loading && !error && posts.length === 0 && (
          <div className="mt-10 rounded-2xl border border-dashed border-primary-200 px-6 py-10 text-ink/70">
            Stories from the island will appear here.
          </div>
        )}

        {!loading && posts.length > 0 && (
          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <Link
                key={post.id}
                to={`/articles/${post.id}`}
                className="flex h-full flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-card hover:border-accent-300"
              >
                {post.coverImageUrl ? (
                  <img src={post.coverImageUrl} alt="" className="h-48 w-full object-cover" />
                ) : (
                  <div className="flex h-48 items-center justify-center bg-primary-50">
                    <Newspaper className="h-8 w-8 text-accent-700" />
                  </div>
                )}
                <div className="flex flex-1 flex-col p-6">
                  <h2 className="font-display text-2xl font-medium text-primary-900 line-clamp-2">{post.title}</h2>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-ink/70 line-clamp-3">
                    {post.excerpt || post.bodySummary || 'Read the article'}
                  </p>
                  <p className="mt-4 flex flex-wrap items-center gap-3 text-xs text-gray-500">
                    {post.createdAt && (
                      <span className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5" />
                        {new Date(post.createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                      </span>
                    )}
                    <span className="flex items-center gap-1.5">
                      <Eye className="h-3.5 w-3.5" />
                      {post.viewCount || 0} {(post.viewCount || 0) === 1 ? 'view' : 'views'}
                    </span>
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="mt-8 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setPage((current) => Math.max(0, current - 1))}
              disabled={page <= 0}
              className="inline-flex items-center rounded-full border border-gray-300 bg-white px-4 py-2 text-sm disabled:opacity-40"
            >
              <ChevronLeft className="mr-1 h-4 w-4" /> Newer
            </button>
            <span className="text-sm text-gray-500">Page {page + 1} of {totalPages}</span>
            <button
              type="button"
              onClick={() => setPage((current) => current + 1)}
              disabled={page >= totalPages - 1}
              className="inline-flex items-center rounded-full border border-gray-300 bg-white px-4 py-2 text-sm disabled:opacity-40"
            >
              Older <ChevronRight className="ml-1 h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Articles;
