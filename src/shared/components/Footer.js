import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, Phone, Facebook, Instagram } from 'lucide-react';
import { FEATURE_TOURS_ENABLED, FEATURE_THINGS_TO_DO_ENABLED, FEATURE_AGENCIES_ENABLED, FEATURE_EVENTS_ENABLED } from '../config/features';
import { useAuth } from '../context/AuthContext';
import { useSiteContact } from '../hooks/useSiteContact';
import { telHref } from '../utils/siteContact';

function TikTokIcon({ className }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
    </svg>
  );
}

const Footer = () => {
  const year = new Date().getFullYear();
  const { isAuthenticated, user } = useAuth();
  const { emails, phones, address, ready } = useSiteContact();
  const showBecomeGuide = user?.role !== 'GUIDE' && user?.role !== 'ADMIN';
  const becomeGuideTo = isAuthenticated ? '/guide-profile' : '/register?type=guide';
  const social = [
    { name: 'Facebook', href: 'https://www.facebook.com/seaandtea', icon: Facebook },
    { name: 'Instagram', href: 'https://www.instagram.com/seaandteacom', icon: Instagram },
    { name: 'TikTok', href: 'https://www.tiktok.com/@seatea991', icon: TikTokIcon },
  ];

  return (
    <footer className="overflow-anchor-none bg-primary-900 text-white">
      <div className="h-1 bg-accent-400" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link to="/" className="inline-block" aria-label="Sea & Tea home">
              <picture>
                <source srcSet="/images/logo-on-dark.webp" type="image/webp" />
                <img
                  src="/images/logo-on-dark.png"
                  alt="Sea & Tea"
                  width={650}
                  height={240}
                  loading="lazy"
                  decoding="async"
                  fetchpriority="low"
                  className="h-16 w-auto sm:h-20"
                />
              </picture>
            </Link>
            <p className="mt-5 max-w-sm text-primary-100 leading-relaxed">
              Discover Sri Lanka through sea, tea, and local experiences. Tours with operators on the island, from tea country to the coast.
            </p>
            <div className="mt-6 flex gap-3">
              {social.map((item) => (
                <a
                  key={item.name}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={item.name}
                  className="flex h-12 w-12 items-center justify-center rounded-full border border-white/15 text-white hover:border-white/40 hover:text-white"
                >
                  <item.icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-300">Explore</h3>
            <ul className="mt-4">
              <li><Link to="/" className="inline-flex min-h-12 items-center text-white hover:text-white">Home</Link></li>
              <li><Link to="/guides" className="inline-flex min-h-12 items-center text-white hover:text-white">Guides</Link></li>
              {showBecomeGuide && (
                <li><Link to={becomeGuideTo} className="inline-flex min-h-12 items-center text-white hover:text-white">Become a guide</Link></li>
              )}
              {FEATURE_AGENCIES_ENABLED && (
                <li><Link to="/agencies" className="inline-flex min-h-12 items-center text-white hover:text-white">For agencies</Link></li>
              )}
              {FEATURE_TOURS_ENABLED && (
                <li><Link to="/tours" className="inline-flex min-h-12 items-center text-white hover:text-white">Experiences</Link></li>
              )}
              {FEATURE_THINGS_TO_DO_ENABLED && (
                <li>
                  <Link to="/things-to-do" className="inline-flex min-h-12 items-center text-white hover:text-white">Things to do</Link>
                  {FEATURE_EVENTS_ENABLED && (
                    <ul className="pl-3">
                      <li><Link to="/events" className="inline-flex min-h-12 items-center text-white hover:text-white">Events</Link></li>
                    </ul>
                  )}
                </li>
              )}
              {!FEATURE_THINGS_TO_DO_ENABLED && FEATURE_EVENTS_ENABLED && (
                <li><Link to="/events" className="inline-flex min-h-12 items-center text-white hover:text-white">Events</Link></li>
              )}
              <li><Link to="/articles" className="inline-flex min-h-12 items-center text-white hover:text-white">Journal</Link></li>
              <li><Link to="/shop" className="inline-flex min-h-12 items-center text-white hover:text-white">Shop</Link></li>
              {FEATURE_TOURS_ENABLED && (
                <li><Link to="/wishlist" className="inline-flex min-h-12 items-center text-white hover:text-white">Wishlist</Link></li>
              )}
            </ul>
          </div>

          <div className="md:col-span-4">
            <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-300">Contact</h3>
            {ready && emails.map((email) => (
              <a key={email} href={`mailto:${email}`} className="mt-4 inline-flex min-h-12 items-center gap-3 text-white hover:text-white">
                <Mail className="h-4 w-4 text-accent-300" />
                {email}
              </a>
            ))}
            {ready && phones.map((phone) => (
              <a key={phone} href={telHref(phone)} className="mt-1 inline-flex min-h-12 items-center gap-3 text-white hover:text-white">
                <Phone className="h-4 w-4 text-accent-300" />
                {phone}
              </a>
            ))}
            {ready && address && (
              <p className="mt-4 max-w-xs whitespace-pre-line text-sm leading-relaxed text-white">{address}</p>
            )}
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-white">
              Questions about a guide, a tour, or an order come here.
            </p>
            <Link to="/contact" className="mt-2 inline-flex min-h-12 items-center text-sm font-semibold text-accent-200 hover:text-accent-100">
              Send a message
            </Link>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-sm text-white">
          <p>© {year} Sea & Tea. All rights reserved.</p>
          <p className="flex flex-wrap gap-x-4">
            <Link to="/about" className="inline-flex min-h-12 items-center hover:text-white">About</Link>
            <Link to="/privacy" className="inline-flex min-h-12 items-center hover:text-white">Privacy</Link>
            <Link to="/terms" className="inline-flex min-h-12 items-center hover:text-white">Terms</Link>
            <Link to="/contact" className="inline-flex min-h-12 items-center hover:text-white">Contact</Link>
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
