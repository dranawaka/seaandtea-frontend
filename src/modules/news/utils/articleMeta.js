const TOPICS = [
  {
    id: 'culture',
    label: 'Culture & Heritage',
    keywords: ['sigiriya', 'temple', 'heritage', 'palace', 'ancient', 'culture', 'history', 'fresco', 'ruin', 'kandyan', 'polonnaruwa', 'anuradhapura', 'stupa', 'colonial', 'kingdom']
  },
  {
    id: 'tea',
    label: 'Tea Country',
    keywords: ['tea', 'ceylon', 'estate', 'flush', 'dimbula', 'nuwara', 'plantation', 'pekoe', 'hill country', 'hill-country']
  },
  {
    id: 'coast',
    label: 'Coastal & Ocean',
    keywords: ['whale', 'dolphin', 'beach', 'coast', 'mirissa', 'ocean', 'harbour', 'harbor', 'surf', 'galle', 'unawatuna', 'tangalle', 'reef', 'boat', 'lagoon']
  },
  {
    id: 'wildlife',
    label: 'Wildlife Safaris',
    keywords: ['safari', 'wildlife', 'leopard', 'elephant', 'yala', 'udawalawe', 'wilpattu', 'bird', 'jungle', 'national park']
  },
  {
    id: 'local',
    label: 'Local Insights',
    keywords: ['market', 'village', 'cuisine', 'recipe', 'street food', 'festival', 'insight', 'cook']
  },
  {
    id: 'photo',
    label: 'Photo Journals',
    keywords: ['photo journal', 'photograph', 'photography', 'gallery']
  }
];

export const ARTICLE_TOPICS = TOPICS;

function containsTerm(text, term) {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:[^a-z0-9]|$)`, 'i').test(text);
}

export function articleTopic(post) {
  const text = `${post?.title || ''} ${post?.excerpt || ''} ${post?.bodySummary || ''}`;
  let best = null;
  let bestScore = 0;
  TOPICS.forEach((topic) => {
    const score = topic.keywords.reduce((sum, word) => sum + (containsTerm(text, word) ? 1 : 0), 0);
    if (score > bestScore) {
      best = topic;
      bestScore = score;
    }
  });
  return best;
}

export function storyBlurb(post) {
  return (post?.excerpt || post?.bodySummary || '').trim();
}

export function readingMinutes(text, { summary = false } = {}) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean).length;
  if (!words) return summary ? 4 : 3;
  if (summary) return Math.max(4, Math.min(12, Math.round(words / 32)));
  return Math.max(3, Math.round(words / 200));
}

export function formatArticleDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatCompactCount(value) {
  const count = Number(value) || 0;
  if (count < 1000) return String(count);
  const scaled = count / 1000;
  const digits = scaled >= 10 ? String(Math.round(scaled)) : scaled.toFixed(1).replace(/\.0$/, '');
  return `${digits}k`;
}
