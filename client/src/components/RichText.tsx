import DOMPurify from 'dompurify';
import { type CSSProperties, useMemo } from 'react';
import { splitFenced } from '@/helpers';
import { cn } from '@/lib/utils';

const TAGS = [
  'p',
  'br',
  'h1',
  'h2',
  'h3',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'mark',
  'span',
  'ul',
  'ol',
  'li',
  'blockquote',
  'code',
  'pre',
  'hr',
  'a',
];

// Only these inline style declarations survive. Values are whitelisted so no
// url()/expression()/var() can smuggle in requests or layout breakage.
const COLOR = /^(#[0-9a-f]{3,8}|rgba?\([\d\s,.%/]+\)|hsla?\([\d\s,.%deg/]+\)|[a-z]+)$/i;
const STYLE_RULES: Record<string, RegExp> = {
  color: COLOR,
  'background-color': COLOR,
  'text-align': /^(left|center|right|justify)$/i,
};

function cleanStyle(style: string): string {
  return style
    .split(';')
    .map((d) => {
      const i = d.indexOf(':');
      if (i < 0) return '';
      const prop = d.slice(0, i).trim().toLowerCase();
      const val = d.slice(i + 1).trim();
      return STYLE_RULES[prop]?.test(val) ? `${prop}: ${val}` : '';
    })
    .filter(Boolean)
    .join('; ');
}

DOMPurify.addHook('afterSanitizeAttributes', (node) => {
  if (node.hasAttribute('style')) {
    const clean = cleanStyle(node.getAttribute('style') ?? '');
    if (clean) node.setAttribute('style', clean);
    else node.removeAttribute('style');
  }
  if (node.tagName === 'A') {
    node.setAttribute('target', '_blank');
    node.setAttribute('rel', 'noopener noreferrer');
  }
});

export function sanitizeRich(html: string): string {
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: TAGS,
    ALLOWED_ATTR: ['style', 'href'],
    ALLOWED_URI_REGEXP: /^(https?:|mailto:)/i,
  });
}

/** Stored text is either rich HTML (from the editor) or legacy plain text. */
export function isRichHtml(value: string): boolean {
  return /^\s*<(p|h[1-3]|ul|ol|blockquote|pre|hr)[\s>/]/i.test(value);
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const inlineCode = (line: string) => escapeHtml(line).replace(/`([^`\n]+)`/g, '<code>$1</code>');

/** Normalise stored text (plain, legacy ```fenced``` markdown, or HTML) to HTML for the editor. */
export function toRichHtml(value: string): string {
  if (isRichHtml(value)) return value;
  const segments = splitFenced(value);
  if (!segments.length) return '<p></p>';
  return segments
    .map((seg) =>
      seg.type === 'code'
        ? `<pre><code>${escapeHtml(seg.content)}</code></pre>`
        : seg.content
            .split('\n')
            .map((line) => `<p>${inlineCode(line)}</p>`)
            .join(''),
    )
    .join('');
}

/** Stored text (plain or rich HTML) as one line of plain text, for lists and previews. */
export function plainText(value: string): string {
  if (!isRichHtml(value)) return value;
  const spaced = value.replace(/<\/(p|h[1-3]|li|blockquote|pre)>|<br\s*\/?>|<hr\s*\/?>/gi, ' ');
  const text = new DOMParser().parseFromString(spaced, 'text/html').body.textContent ?? '';
  return text.replace(/\s+/g, ' ').trim();
}

/** Renders rich-text HTML safely. Plain legacy text keeps its line breaks. */
export function RichText({
  html,
  className,
  style,
}: {
  html: string;
  className?: string;
  style?: CSSProperties;
}) {
  const clean = useMemo(() => sanitizeRich(toRichHtml(html)), [html]);
  return (
    <div
      className={cn('rich-text', className)}
      style={style}
      // biome-ignore lint/security/noDangerouslySetInnerHtml: sanitised with DOMPurify above
      dangerouslySetInnerHTML={{ __html: clean }}
    />
  );
}
