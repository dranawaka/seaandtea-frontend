import {
  articleHtmlForDisplay,
  countArticleImages,
  plainTextFromHtml,
  sanitizeArticleHtml
} from './articleHtml';

describe('article html', () => {
  test('keeps formatting, links, and images', () => {
    const html = sanitizeArticleHtml(
      '<h2>Tea country</h2><p>Visit <a href="https://seaandtea.com">Sea & Tea</a> and <strong>stay</strong>.</p><img src="https://cdn.example.com/tea.jpg" alt="Tea" onerror="alert(1)">'
    );
    expect(html).toContain('<h2>Tea country</h2>');
    expect(html).toContain('href="https://seaandtea.com"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('<strong>stay</strong>');
    expect(html).toContain('src="https://cdn.example.com/tea.jpg"');
    expect(html).not.toContain('onerror');
  });

  test('strips scripts and unsafe urls', () => {
    const html = sanitizeArticleHtml('<p>Hello</p><script>alert(1)</script><a href="javascript:alert(1)">click</a><img src="data:image/png;base64,abc">');
    expect(html).not.toContain('script');
    expect(html).not.toContain('javascript:');
    expect(html).not.toContain('data:image');
    expect(plainTextFromHtml(html)).toContain('Hello');
    expect(plainTextFromHtml(html)).toContain('click');
  });

  test('renders older plain-text posts as paragraphs', () => {
    const html = articleHtmlForDisplay('First paragraph.\n\nSecond line');
    expect(html).toBe('<p>First paragraph.</p><p>Second line</p>');
    expect(plainTextFromHtml('First paragraph.\n\nSecond line')).toBe('First paragraph. Second line');
  });

  test('counts images', () => {
    expect(countArticleImages('<p>a</p><img src="https://a.test/1.jpg"><img src="https://a.test/2.jpg">')).toBe(2);
  });
});
