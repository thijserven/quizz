import { QUESTION_TYPE_META } from '@/helpers';
import { translate } from '@/i18n';
import type { QuestionType } from '@/types';

// Re-export the shared per-type label/icon map (single source of truth with
// the lobby intro card) instead of maintaining a diverging studio copy.
export const TYPE_META = QUESTION_TYPE_META;

export const ALL_TYPES = Object.keys(QUESTION_TYPE_META) as QuestionType[];

const TYPE_SHORT: Record<QuestionType, string> = {
  multiple_choice: 'Quiz',
  multi_select: 'Multi',
  true_false: 'T/F',
  open_text: 'Text',
  closest_to: 'Slider',
  fill_blank: 'Blank',
  ordering: 'Order',
  geo: 'Map',
  matching: 'Match',
  poll: 'Poll',
  title_slide: 'Title',
  standings_slide: 'Scores',
  hand_raise: 'Hand',
};

/** Short tag shown on the slide-rail thumbnail (translated lazily at use time). */
export const typeShort = (type: QuestionType) => translate(TYPE_SHORT[type]);
