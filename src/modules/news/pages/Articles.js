import React, { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  Compass,
  Landmark,
  LayoutGrid,
  Leaf,
  MapPin,
  Waves
} from 'lucide-react';
import { listPublishedNewsApi } from '../../../shared/config/api';
import { usePageMeta } from '../../../shared/hooks/usePageMeta';
import { PAGES } from '../../../shared/seo/publicPages';
import { FeaturedStory, StoryRailCard } from '../components/StoryCards';
import { ARTICLE_TOPICS, articleTopic } from '../utils/articleMeta';

const TOPIC_ICONS = {
  culture: Landmark,
  tea: Leaf,
  coast: Waves,
  wildlife: Compass,
  local: MapPin,
  photo: Camera
};

const FILTERS = [
  { id: 'all', label: 'All stories', icon: LayoutGrid },
  ...ARTICLE_TOPICS.map((topic) => ({
    id: topic.id,
    label: topic.label,
    icon: TOPIC_ICONS[topic.id] || LayoutGrid
  }))
];

const Articles = () => {
  const [posts, setPosts] = useState([]);
  const [topic, setTopic] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  usePageMeta({
    title: PAGES.articles.title,
    description: PAGES.articles.description,
    canonical: PAGES.articles.path,
    image: PAGES.articles.image
  });

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    listPublishedNewsApi({ page: 0, size: 12 })
      .then((data) => {
        if (cancelled) return undefined;
        const first = data.content || [];
        setPosts(first);
        setError('');
        setLoading(false);
        const pages = data.totalPages || 1;
        if (pages <= 1) return;
        Promise.all(
          Array.from({ length: Math.min(pages, 5) - 1 }, (_, index) =>
            listPublishedNewsApi({ page: index + 1, size: 12 })
          )
        ).then((rest) => {
          if (cancelled) return;
          setPosts(first.concat(rest.flatMap((page) => page.content || [])));
        }).catch(() => {});
      })
      .catch((err) => {
        if (!cancelled) {
          setPosts([]);
          setError(err.message || 'Articles could not be loaded.');
          setLoading(false);
        }
      });
    return () => { cancelled = true; };
  }, []);

  const visible = useMemo(() => {
    if (topic === 'all') return posts;
    return posts.filter((post) => articleTopic(post)?.id === topic);
  }, [posts, topic]);

  const [lead, ...rest] = visible;
  const rail = rest.slice(0, 2);
  const more = rest.slice(2);

  return (
    <div className="journal-page min-h-screen py-10 sm:py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-accent-700">Stories from the island</p>
        <h1 className="font-display mt-2 text-4xl font-medium text-primary-900 sm:text-5xl">From the Island</h1>
        <p className="mt-3 max-w-2xl text-base text-ink/70">
          Guides, tea, coast roads, and the places in between. Published by the Sea & Tea editorial team.
        </p>

        <div className="mt-8 border-y border-gray-200 py-4">
          <div className="flex flex-wrap gap-2" role="toolbar" aria-label="Story topics">
            {FILTERS.map((filter) => {
              const Icon = filter.icon;
              const active = topic === filter.id;
              return (
                <button
                  key={filter.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTopic(filter.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                    active
                      ? 'journal-chip-active'
                      : 'border border-gray-200 bg-white text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {filter.label}
                </button>
              );
            })}
          </div>
        </div>

        {loading && (
          <div className="mt-16 flex justify-center">
            <div className="h-10 w-10 animate-spin rounded-full border-b-2 border-primary-600" />
          </div>
        )}

        {!loading && error && (
          <p className="mt-10 rounded-2xl border border-red-200 bg-red-50 px-6 py-4 text-red-700">{error}</p>
        )}

        {!loading && !error && posts.length === 0 && (
          <div className="mt-10 rounded-2xl border border-dashed border-primary-200 bg-white/70 px-6 py-12 text-center text-ink/70">
            Stories from the island will appear here.
          </div>
        )}

        {!loading && !error && posts.length > 0 && visible.length === 0 && (
          <div className="mt-10 rounded-2xl border border-dashed border-primary-200 bg-white/70 px-6 py-12 text-center">
            <p className="text-ink/70">No stories in this section yet.</p>
            <button
              type="button"
              onClick={() => setTopic('all')}
              className="journal-cta mt-4 inline-flex rounded-full px-4 py-2 text-sm font-semibold"
            >
              All stories
            </button>
          </div>
        )}

        {!loading && lead && (
          <>
            <div className={`mt-6 grid items-start gap-5 ${rail.length ? 'lg:grid-cols-[minmax(0,1.65fr)_minmax(260px,0.9fr)]' : ''}`}>
              <FeaturedStory post={lead} />
              {rail.length > 0 && (
                <div className="flex flex-col gap-5">
                  {rail.map((post) => (
                    <StoryRailCard key={post.id} post={post} />
                  ))}
                </div>
              )}
            </div>

            {more.length > 0 && (
              <section className="mt-10">
                <h2 className="font-display text-2xl font-medium text-primary-900">More from the island</h2>
                <div className="mt-4 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {more.map((post) => (
                    <StoryRailCard key={post.id} post={post} />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default Articles;
