import {
  ArrowUpDown,
  Circle,
  Diamond,
  Gauge,
  Hand,
  Hexagon,
  Link2,
  ListChecks,
  type LucideIcon,
  MapPin,
  PenLine,
  Presentation,
  Square,
  SquareDashed,
  Star,
  Target,
  ToggleLeft,
  Triangle,
  Trophy,
  Vote,
} from 'lucide-react';
import { translate } from '@/i18n';
import type { GeoPoint, ImportPayload, ImportQuestion, QuestionType } from '@/types';
export type QuestionWithKey = ImportQuestion & { _key: string };

/**
 * Unique id for client-side keys. `crypto.randomUUID` only exists on HTTPS and
 * localhost, so a host on a plain-http LAN address needs the fallback.
 */
export function uniqueId(): string {
  return (
    crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
  );
}

export function withKey(q: ImportQuestion): QuestionWithKey {
  return { ...q, _key: uniqueId() };
}

export function optionLetter(index: number): string {
  return String.fromCharCode(65 + index);
}

/**
 * Color-Quadrants design system — index-mapped answer colors + geometric glyphs.
 * A/B/C/D → Red ▲ · Blue ◆ · Gold ● · Green ■. Wraps for >4 options.
 */
export const QUAD_COLORS = ['#e2455a', '#2a7de1', '#f5a623', '#1f9d57', '#a855f7', '#0ea5e9'];
export const QUAD_GLYPHS = ['▲', '◆', '●', '■', '★', '⬢'];
/** lucide equivalents of QUAD_GLYPHS, index-matched. */
export const QUAD_ICONS: LucideIcon[] = [Triangle, Diamond, Circle, Square, Star, Hexagon];

export function quadColor(index: number): string {
  return QUAD_COLORS[index % QUAD_COLORS.length];
}

export function quadGlyph(index: number): string {
  return QUAD_GLYPHS[index % QUAD_GLYPHS.length];
}

export function quadIcon(index: number): LucideIcon {
  return QUAD_ICONS[index % QUAD_ICONS.length];
}

export function hasQuestionImage(url?: string | null): url is string {
  return typeof url === 'string' && url.trim().length > 0;
}

/**
 * True when a value looks like an image reference we can try to render as an
 * <img>: a `data:image/…` URI, or a whitespace-free http(s)/root-relative URL.
 * The file extension is intentionally optional — many image hosts (Unsplash,
 * Cloudinary, …) serve images from extensionless URLs like
 * `https://images.unsplash.com/photo-123?w=600`. Callers should still handle
 * the load-failure case (e.g. fall back to text) since a plain link also
 * matches. Used so an answer option can be an image instead of text.
 */
export function isImageUrl(value?: string | null): value is string {
  if (typeof value !== 'string') return false;
  const s = value.trim();
  if (!s || /\s/.test(s)) return false;
  if (s.startsWith('data:image/')) return true;
  return /^(?:https?:\/\/|\/)\S+$/i.test(s);
}

// Fenced code block: ```lang\n…code…\n``` (lang optional). Single source of
// truth for both the game renderer (QuestionText) and the rich-text editor's
// legacy-markdown upgrade (toRichHtml) so their split semantics can't drift apart.
const FENCE = /```([a-zA-Z0-9+#.-]*)\n?([\s\S]*?)```/g;

export interface FencedSegment {
  type: 'text' | 'code';
  lang: string;
  content: string;
}

/** Split a markdown string into alternating text / fenced-code segments. */
export function splitFenced(md: string): FencedSegment[] {
  const segments: FencedSegment[] = [];
  let last = 0;
  FENCE.lastIndex = 0;
  let m = FENCE.exec(md);
  while (m !== null) {
    if (m.index > last) {
      // Trim the newline(s) that merely separate text from the fence — the
      // serializer re-adds them, so keeping both would accumulate blank lines.
      const text = md.slice(last, m.index).replace(/\n+$/, '');
      if (text) segments.push({ type: 'text', lang: '', content: text });
    }
    segments.push({ type: 'code', lang: m[1] ?? '', content: m[2].replace(/\n$/, '') });
    last = m.index + m[0].length;
    m = FENCE.exec(md);
  }
  if (last < md.length) {
    const text = md.slice(last).replace(/^\n+/, '');
    if (text) segments.push({ type: 'text', lang: '', content: text });
  }
  return segments;
}

/** Extract the 11-char video id from any common YouTube URL (or a bare id). */
export function parseYouTubeId(url?: string | null): string | null {
  if (!url) return null;
  const s = url.trim();
  const m = s.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/,
  );
  if (m) return m[1];
  if (/^[\w-]{11}$/.test(s)) return s;
  return null;
}

/**
 * Seconds to start playback from, read from a YouTube URL's `t`/`start` param.
 * Accepts plain seconds (`t=90`) or `1h2m3s` form. Returns 0 when absent.
 */
export function parseYouTubeStart(url?: string | null): number {
  if (!url) return 0;
  const m = url.match(/[?&#](?:t|start)=([0-9hms]+)/i);
  if (!m) return 0;
  const v = m[1];
  if (/^\d+$/.test(v)) return Number.parseInt(v, 10);
  const h = v.match(/(\d+)h/);
  const min = v.match(/(\d+)m/);
  const sec = v.match(/(\d+)s/);
  return (h ? +h[1] * 3600 : 0) + (min ? +min[1] * 60 : 0) + (sec ? +sec[1] : 0);
}

export function hasText(value?: string | null): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

/** Display label + icon for each question type. `label` is a lazy getter so it follows the language. */
export const QUESTION_TYPE_META: Record<QuestionType, { label: string; icon: LucideIcon }> = {
  multiple_choice: {
    get label() {
      return translate('Single Choice');
    },
    icon: Target,
  },
  multi_select: {
    get label() {
      return translate('Multiple Answers');
    },
    icon: ListChecks,
  },
  true_false: {
    get label() {
      return translate('True / False');
    },
    icon: ToggleLeft,
  },
  open_text: {
    get label() {
      return translate('Open Text');
    },
    icon: PenLine,
  },
  closest_to: {
    get label() {
      return translate('Closest Number');
    },
    icon: Gauge,
  },
  fill_blank: {
    get label() {
      return translate('Fill the Blank');
    },
    icon: SquareDashed,
  },
  ordering: {
    get label() {
      return translate('Put in Order');
    },
    icon: ArrowUpDown,
  },
  geo: {
    get label() {
      return translate('Locate on Map');
    },
    icon: MapPin,
  },
  matching: {
    get label() {
      return translate('Match Pairs');
    },
    icon: Link2,
  },
  poll: {
    get label() {
      return translate('Poll (vote)');
    },
    icon: Vote,
  },
  title_slide: {
    get label() {
      return translate('Title Slide');
    },
    icon: Presentation,
  },
  standings_slide: {
    get label() {
      return translate('Standings Slide');
    },
    icon: Trophy,
  },
  hand_raise: {
    get label() {
      return translate('Raise Hand');
    },
    icon: Hand,
  },
};

/** Slides are non-question entries in a quiz: no answers, no timer, no points. */
export function isSlideType(type: QuestionType | undefined): boolean {
  return type === 'title_slide' || type === 'standings_slide' || type === 'hand_raise';
}

/** Format a duration in seconds as `45s`, `2m`, or `2m 30s`. */
export function formatTime(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  if (m === 0) return `${s}s`;
  return s === 0 ? `${m}m` : `${m}m ${s}s`;
}

/** Split a comma-separated tag input into a clean list. */
export function parseTags(text: string): string[] {
  return text
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);
}

/** Deterministic hue (0–359) for a tag — same text always yields the same color. */
export function tagHue(tag: string): number {
  let h = 0;
  const key = tag.toLowerCase();
  for (let i = 0; i < key.length; i++) h = (Math.imul(h, 31) + key.charCodeAt(i)) | 0;
  return ((h % 360) + 360) % 360;
}

/** Inline style (bg/text/border) for a colored tag chip on a light surface. */
export function tagChipStyle(tag: string): {
  backgroundColor: string;
  color: string;
  borderColor: string;
} {
  const hue = tagHue(tag);
  return {
    backgroundColor: `hsl(${hue} 45% 90%)`,
    color: `hsl(${hue} 60% 24%)`,
    borderColor: `hsl(${hue} 35% 72%)`,
  };
}

/** Count the `___` blank markers (3+ underscores) in fill-in-the-blank text. */
/**
 * Reading time the game picks when a question has no explicit one: 3 words/s
 * plus 2s, 4–30s. Mirrors `autoReadSec` in server/src/utils.ts.
 */
export function autoReadSec(text: string): number {
  // Question text may be rich-text HTML: tags (and `___` blanks) aren't words.
  const words = text
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/```\w*/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.min(30, Math.max(4, Math.ceil(words / 3) + 2));
}

export function countBlanks(text: string): number {
  return (text.match(/_{3,}/g) ?? []).length;
}

export function validateClosestToQuestion(q: ImportQuestion, index: number): string | null {
  const min = q.rangeMin;
  const max = q.rangeMax;
  if (min === undefined || max === undefined) {
    return translate('Question {n} needs a range (min and max)', { n: index + 1 });
  }
  if (!Number.isInteger(min) || !Number.isInteger(max) || min >= max) {
    return translate('Question {n} needs a valid range (min must be less than max)', {
      n: index + 1,
    });
  }
  const target = Number.parseInt(q.correctAnswer ?? '', 10);
  if (!hasText(q.correctAnswer) || Number.isNaN(target)) {
    return translate('Question {n} needs a numeric correct answer', { n: index + 1 });
  }
  if (target < min || target > max) {
    return translate('Question {n} correct answer must be within the range', { n: index + 1 });
  }
  return null;
}

export function validateQuizQuestions(questions: ImportQuestion[]): string | null {
  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    const type = q.questionType ?? 'multiple_choice';
    if (isSlideType(type)) {
      if (!q.text.trim()) return translate('Slide {n} has no title', { n: i + 1 });
      if (type === 'hand_raise' && (q.timeSec ?? 0) < 1) {
        return translate('Slide {n} needs seconds to answer', { n: i + 1 });
      }
      continue;
    }
    if (!q.text.trim()) {
      return translate('Question {n} has no text', { n: i + 1 });
    }
    if (type === 'open_text' && !q.manualCheck && !q.correctAnswer?.trim()) {
      return translate('Question {n} needs a correct answer', { n: i + 1 });
    }
    if (
      (type === 'multiple_choice' || type === 'multi_select' || type === 'poll') &&
      q.options.some((o) => !o.trim())
    ) {
      return translate('Question {n} has empty options', { n: i + 1 });
    }
    if (type === 'multi_select' && (!q.correctIndices || q.correctIndices.length < 2)) {
      return translate('Question {n} needs at least 2 correct answers selected', { n: i + 1 });
    }
    if (type === 'closest_to') {
      const err = validateClosestToQuestion(q, i);
      if (err) return err;
    }
    if (type === 'fill_blank') {
      const marks = countBlanks(q.text);
      if (marks === 0) {
        return translate(
          'Question {n} needs at least one blank — write ___ (3+ underscores) in the text',
          { n: i + 1 },
        );
      }
      const blanks = q.blanks ?? [];
      if (blanks.length !== marks) {
        return translate('Question {n}: {marks} blank(s) in the text but {answers} answer set(s)', {
          n: i + 1,
          marks,
          answers: blanks.length,
        });
      }
      if (blanks.some((accepted) => accepted.filter((a) => a.trim()).length === 0)) {
        return translate('Question {n}: every blank needs at least one accepted answer', {
          n: i + 1,
        });
      }
    }
    if (type === 'ordering') {
      if (q.options.length < 2) {
        return translate('Question {n} needs at least 2 items to order', { n: i + 1 });
      }
      if (q.options.some((o) => !o.trim())) {
        return translate('Question {n} has empty items', { n: i + 1 });
      }
    }
    if (type === 'geo') {
      if (!q.geo || typeof q.geo.lat !== 'number' || typeof q.geo.lng !== 'number') {
        return translate('Question {n}: click the correct location on the map', { n: i + 1 });
      }
    }
    if (type === 'matching') {
      if (q.options.length < 2 || q.options.length > 6) {
        return translate('Question {n} needs 2-6 pairs', { n: i + 1 });
      }
      const matches = q.matches ?? [];
      if (matches.length !== q.options.length) {
        return translate('Question {n}: every left item needs a matching right item', { n: i + 1 });
      }
      if (q.options.some((o) => !o.trim()) || matches.some((m) => !m.trim())) {
        return translate('Question {n} has empty pair text', { n: i + 1 });
      }
    }
  }
  return null;
}

export function validateQuizPayload(title: string, questions: ImportQuestion[]): string | null {
  if (!title.trim()) return translate('Title is required');
  if (questions.every((q) => isSlideType(q.questionType))) {
    return translate('At least one question is required');
  }
  return validateQuizQuestions(questions);
}

export function mapDbQuestionToImport(q: {
  text: string;
  options: string[];
  correct_index: number;
  correct_indices?: number[] | null;
  base_score: number;
  time_sec: number;
  image_url?: string | null;
  explanation?: string | null;
  explanation_image_url?: string | null;
  explanation_media_url?: string | null;
  explanation_media_type?: 'audio' | 'video' | null;
  range_min?: number | null;
  range_max?: number | null;
  question_type?: QuestionType;
  correct_answer?: string | null;
  media_url?: string | null;
  media_type?: 'audio' | 'video' | null;
  blanks?: string[][] | null;
  geo?: GeoPoint | null;
  matches?: string[] | null;
  tags?: string[] | null;
  wrong_others_score?: number | null;
  ordering_partial_credit?: number | null;
  manual_check?: number | null;
  read_sec?: number | null;
}): QuestionWithKey {
  return withKey({
    text: q.text,
    options: q.options,
    correctIndex: q.correct_index,
    correctIndices: q.correct_indices ?? undefined,
    baseScore: q.base_score,
    timeSec: q.time_sec,
    imageUrl: q.image_url ?? undefined,
    explanation: q.explanation ?? undefined,
    explanationImageUrl: q.explanation_image_url ?? undefined,
    explanationMediaUrl: q.explanation_media_url ?? undefined,
    explanationMediaType: q.explanation_media_type ?? undefined,
    rangeMin: q.range_min ?? undefined,
    rangeMax: q.range_max ?? undefined,
    questionType: q.question_type ?? 'multiple_choice',
    correctAnswer: q.correct_answer ?? undefined,
    mediaUrl: q.media_url ?? undefined,
    mediaType: q.media_type ?? undefined,
    blanks: q.blanks ?? undefined,
    geo: q.geo ?? undefined,
    matches: q.matches ?? undefined,
    tags: q.tags ?? undefined,
    wrongOthersScore: q.wrong_others_score ?? undefined,
    orderingPartialCredit: q.ordering_partial_credit === 0 ? false : undefined,
    manualCheck: q.manual_check === 1 ? true : undefined,
    readSec: q.read_sec ?? undefined,
  });
}

export type { ImportPayload };

/** Base URL phones should use: the configured public URL, else this browser's origin. */
export function publicBaseUrl(publicUrl: string): string {
  return (publicUrl || window.location.origin).replace(/\/+$/, '');
}

/**
 * Copy text, returning whether it worked. `navigator.clipboard` only exists on
 * HTTPS and localhost, so a host on a plain-http LAN address needs the legacy path.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* blocked by the browser: try the legacy path */
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.append(textarea);
  textarea.select();
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    textarea.remove();
  }
}
