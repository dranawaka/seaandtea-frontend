import React from 'react';
import { Link } from 'react-router-dom';
import { usePageMeta } from '../../../shared/hooks/usePageMeta';
import { useSiteContact } from '../../../shared/hooks/useSiteContact';
import { SHARE_IMAGE } from '../../../shared/seo/publicPages';

const DocumentPage = ({ page }) => {
  const { emails } = useSiteContact();
  const email = emails[0];
  usePageMeta({
    title: page.title,
    description: page.description,
    canonical: page.path,
    image: page.image || SHARE_IMAGE
  });

  return (
    <div className="min-h-screen bg-sand">
      <article className="max-w-3xl mx-auto px-4 py-16 sm:px-6 lg:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-accent-700 mb-3">Sea & Tea</p>
        <h1 className="font-display text-4xl font-medium text-primary-900 mb-4">{page.heading}</h1>
        <p className="text-lg text-ink/70 mb-10">{page.description}</p>
        <div className="space-y-8">
          {(page.sections || []).map((section) => (
            <section key={section.heading}>
              <h2 className="text-2xl font-semibold text-primary-900 mb-3">{section.heading}</h2>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph} className="text-ink/80 leading-relaxed mb-3">{paragraph}</p>
              ))}
            </section>
          ))}
        </div>
        <p className="mt-12 text-sm text-ink/60">
          Questions: {email
            ? <a className="font-semibold text-primary-800 hover:text-accent-700" href={`mailto:${email}`}>{email}</a>
            : <Link className="font-semibold text-primary-800 hover:text-accent-700" to="/contact">the contact page</Link>}
        </p>
      </article>
    </div>
  );
};

export default DocumentPage;
