import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Bookmark, Calendar, Leaf, Send, X } from 'lucide-react';
import { getVerifiedGuidesPaginated, searchTours } from '../../shared/config/api';
import { useFeatures } from '../../shared/context/FeaturesContext';
import {
  QUICK_PROMPTS,
  WELCOME_TEXT,
  answerQuestion,
  buildSystemPrompt
} from './guideChat';

const HIDDEN_PREFIXES = ['/admin', '/login', '/register', '/messages', '/auth'];

function PawIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <circle cx="7" cy="7.5" r="1.7" />
      <circle cx="12" cy="5.5" r="1.7" />
      <circle cx="17" cy="7.5" r="1.7" />
      <circle cx="5.2" cy="12" r="1.45" />
      <path d="M8.4 14.2c.5-1.3 1.8-2.1 3.6-2.1s3.1.8 3.6 2.1c.6 1.5.1 3.3-1.3 4.3-1 .7-1.7.8-2.3.8s-1.3-.1-2.3-.8c-1.4-1-1.9-2.8-1.3-4.3z" />
    </svg>
  );
}

const PROMPT_ICONS = {
  itinerary: Calendar,
  ella: Leaf,
  yala: PawIcon,
  guide: Bookmark
};

function guideList(page) {
  if (Array.isArray(page)) return page;
  return Array.isArray(page?.content) ? page.content : [];
}

export default function LocalGuideChat() {
  const features = useFeatures();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [catalog, setCatalog] = useState(null);
  const [offline, setOffline] = useState(false);
  const [messages, setMessages] = useState([{ id: 'welcome', role: 'assistant', text: WELCOME_TEXT, listings: [], actions: [] }]);
  const scroller = useRef(null);
  const field = useRef(null);
  const asked = messages.some((message) => message.role === 'user');

  useEffect(() => {
    if (!open || catalog) return undefined;
    let cancelled = false;
    Promise.allSettled([
      searchTours({ sortBy: 'bookings', sortDirection: 'desc', page: 0, size: 40 }),
      getVerifiedGuidesPaginated(0, 20)
    ]).then(([tourResult, guideResult]) => {
      if (cancelled) return;
      const tours = tourResult.status === 'fulfilled' ? (tourResult.value?.content || []) : [];
      const guides = guideResult.status === 'fulfilled' ? guideList(guideResult.value) : [];
      setOffline(tourResult.status === 'rejected');
      setCatalog({
        tours,
        guides,
        prompt: buildSystemPrompt({ tours, guides })
      });
    });
    return () => { cancelled = true; };
  }, [open, catalog]);

  useEffect(() => {
    if (!open) return undefined;
    field.current?.focus();
    return undefined;
  }, [open]);

  useEffect(() => {
    if (!scroller.current) return;
    scroller.current.scrollTop = scroller.current.scrollHeight;
  }, [messages, open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  if (HIDDEN_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
    return null;
  }

  const ask = (raw) => {
    const text = String(raw || '').trim();
    if (!text || !catalog) return;
    const answer = answerQuestion(text, { ...catalog, enquiries: features.enquiries });
    setMessages((current) => [
      ...current,
      { id: `user-${current.length}`, role: 'user', text, listings: [], actions: [] },
      { id: `assistant-${current.length}`, role: 'assistant', ...answer }
    ]);
    setInput('');
  };

  const submit = (event) => {
    event.preventDefault();
    ask(input);
  };

  if (!open) {
    return (
      <button
        type="button"
        className="fixed bottom-5 right-5 z-[70] inline-flex items-center gap-2 rounded-full bg-[#1B4332] px-4 py-3 text-sm font-semibold text-white shadow-[0_12px_30px_rgba(8,18,32,0.28)] hover:bg-[#163828]"
        onClick={() => setOpen(true)}
      >
        <Leaf className="h-4 w-4" aria-hidden="true" />
        Local Guide
      </button>
    );
  }

  const status = catalog
    ? (offline ? 'Live listings are offline, so I will not invent tours.' : 'Ayubowan! Online & ready to help.')
    : 'Checking live tours…';

  return (
    <section
      className="fixed bottom-4 right-4 z-[70] flex max-h-[min(40rem,calc(100vh-2rem))] w-[min(22rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl bg-white shadow-[0_18px_50px_rgba(8,18,32,0.28)]"
      role="dialog"
      aria-label="Sea & Tea Local Guide AI"
    >
      <header className="flex items-start gap-3 bg-[#1B4332] px-4 py-3 text-white">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15">
          <Leaf className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold leading-tight">Sea & Tea Local Guide AI</span>
          <span className="mt-0.5 block text-xs text-white/80">{status}</span>
        </span>
        <button type="button" className="rounded-full p-1 text-white/90 hover:bg-white/10" aria-label="Close guide chat" onClick={() => setOpen(false)}>
          <X className="h-4 w-4" />
        </button>
      </header>

      <div ref={scroller} className="keep-light min-h-0 flex-1 space-y-3 overflow-y-auto bg-white px-4 py-3 text-sm text-ink">
        {messages.map((message) => (
          <div key={message.id} className={message.role === 'user' ? 'flex justify-end' : ''}>
            <div className={message.role === 'user' ? 'max-w-[90%] rounded-2xl bg-primary-50 px-3 py-2 text-primary-900' : 'space-y-2'}>
              <p className="whitespace-pre-line leading-relaxed">{message.text}</p>
              {message.listings?.length > 0 && (
                <ul className="space-y-2">
                  {message.listings.map((listing) => (
                    <li key={listing.id} className="rounded-xl border border-primary-100 px-3 py-2">
                      <Link to={listing.href} className="font-semibold text-primary-800 hover:text-accent-700">{listing.title}</Link>
                      <p className="mt-0.5 text-xs text-ink/70">{listing.destination}</p>
                      <p className="text-xs text-ink/80">{listing.priceLabel}</p>
                    </li>
                  ))}
                </ul>
              )}
              {message.actions?.map((action) => (
                <Link
                  key={action.href}
                  to={action.href}
                  className="mt-1 inline-flex min-h-[40px] items-center rounded-full bg-accent-400 px-4 py-2 text-sm font-semibold text-primary-900 hover:bg-accent-500"
                >
                  {action.label}
                </Link>
              ))}
            </div>
          </div>
        ))}

        {!asked && (
          <div className="grid grid-cols-2 gap-2 pt-1">
            {QUICK_PROMPTS.map((prompt) => {
              const Icon = PROMPT_ICONS[prompt.id] || Leaf;
              return (
                <button
                  key={prompt.id}
                  type="button"
                  disabled={!catalog}
                  onClick={() => ask(prompt.query)}
                  className="flex items-center gap-2 rounded-full border border-primary-100 bg-white px-3 py-2 text-left text-xs font-semibold text-primary-900 hover:border-primary-300 disabled:opacity-60"
                >
                  <Icon className="h-4 w-4 shrink-0 text-[#1B4332]" />
                  <span>{prompt.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <form onSubmit={submit} className="keep-light flex items-center gap-2 border-t border-primary-100 bg-white px-3 py-3">
        <input
          ref={field}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Ask about tours, guides, or Ceylon tea..."
          aria-label="Ask the local guide"
          maxLength={500}
          className="min-w-0 flex-1 rounded-full border border-primary-100 px-3 py-2 text-sm text-ink outline-none focus:border-primary-400"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1 rounded-lg bg-accent-400 px-3 py-2 text-sm font-semibold text-primary-900 hover:bg-accent-500 disabled:opacity-60"
          disabled={!catalog || !input.trim()}
        >
          Send
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </form>
    </section>
  );
}
