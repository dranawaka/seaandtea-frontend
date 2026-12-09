const ALLOWED_TAGS = new Set([
  'P', 'BR', 'DIV', 'SPAN', 'STRONG', 'B', 'EM', 'I', 'U',
  'H2', 'H3', 'H4', 'UL', 'OL', 'LI', 'A', 'IMG', 'BLOCKQUOTE'
]);

const DROP_WITH_CONTENTS = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'NOSCRIPT', 'TEMPLATE']);

export const ARTICLE_LIMITS = {
  TITLE: 500,
  EXCERPT: 500,
  AUTHOR_NAME: 200,
  BODY: 200000,
  IMAGES: 20
};

export function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function looksLikeHtml(value) {
  return /<\/?[a-z][\s\S]*>/i.test(String(value || ''));
}

export function isSafeHttpUrl(url) {
  return /^https?:\/\//i.test(String(url || '').trim());
}

function isSafeHref(url) {
  const value = String(url || '').trim();
  return /^https?:\/\//i.test(value) || /^mailto:/i.test(value);
}

function sanitizeChildren(sourceParent, targetParent, doc) {
  [...sourceParent.childNodes].forEach((child) => {
    if (child.nodeType === Node.TEXT_NODE) {
      targetParent.appendChild(doc.createTextNode(child.textContent || ''));
      return;
    }
    if (child.nodeType !== Node.ELEMENT_NODE) return;
    if (DROP_WITH_CONTENTS.has(child.tagName)) return;

    if (child.tagName === 'DIV') {
      const paragraph = doc.createElement('p');
      sanitizeChildren(child, paragraph, doc);
      targetParent.appendChild(paragraph);
      return;
    }

    if (!ALLOWED_TAGS.has(child.tagName) || child.tagName === 'SPAN') {
      sanitizeChildren(child, targetParent, doc);
      return;
    }

    const el = doc.createElement(child.tagName.toLowerCase());
    if (child.tagName === 'A') {
      const href = child.getAttribute('href') || '';
      if (!isSafeHref(href)) {
        sanitizeChildren(child, targetParent, doc);
        return;
      }
      el.setAttribute('href', href.trim());
      el.setAttribute('target', '_blank');
      el.setAttribute('rel', 'noopener noreferrer');
    }
    if (child.tagName === 'IMG') {
      const src = child.getAttribute('src') || '';
      if (!isSafeHttpUrl(src)) return;
      el.setAttribute('src', src.trim());
      el.setAttribute('alt', (child.getAttribute('alt') || '').slice(0, 200));
      targetParent.appendChild(el);
      return;
    }
    if (child.tagName !== 'BR') {
      sanitizeChildren(child, el, doc);
    }
    targetParent.appendChild(el);
  });
}

export function sanitizeArticleHtml(html) {
  if (typeof DOMParser === 'undefined') return '';
  const parser = new DOMParser();
  const source = parser.parseFromString(String(html || ''), 'text/html');
  const output = parser.parseFromString('', 'text/html');
  sanitizeChildren(source.body, output.body, output);
  return output.body.innerHTML.trim();
}

export function articleHtmlForDisplay(body) {
  const value = String(body || '');
  if (!value.trim()) return '';
  if (!looksLikeHtml(value)) {
    return value
      .split(/\n{2,}/)
      .map((block) => `<p>${escapeHtml(block).replace(/\n/g, '<br>')}</p>`)
      .join('');
  }
  return sanitizeArticleHtml(value);
}

function textWithBreaks(node) {
  let text = '';
  node.childNodes.forEach((child) => {
    if (child.nodeType === Node.TEXT_NODE) {
      text += child.textContent || '';
      return;
    }
    if (child.nodeType !== Node.ELEMENT_NODE) return;
    if (child.tagName === 'BR') {
      text += ' ';
      return;
    }
    text += textWithBreaks(child);
    if (['P', 'DIV', 'H2', 'H3', 'H4', 'LI', 'BLOCKQUOTE'].includes(child.tagName)) {
      text += ' ';
    }
  });
  return text;
}

export function plainTextFromHtml(html) {
  if (typeof DOMParser === 'undefined') {
    return String(html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }
  const doc = new DOMParser().parseFromString(articleHtmlForDisplay(html), 'text/html');
  return textWithBreaks(doc.body).replace(/\s+/g, ' ').trim();
}

export function countArticleImages(html) {
  return (String(html || '').match(/<img\b/gi) || []).length;
}

export function toEditorHtml(body) {
  const html = articleHtmlForDisplay(body);
  return html || '';
}
