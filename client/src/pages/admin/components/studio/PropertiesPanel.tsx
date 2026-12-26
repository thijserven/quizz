import { BookOpen, ListChecks, type LucideIcon, Timer, Trophy } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { IntegerInput } from '@/components/Input';
import { MediaPicker } from '@/components/MediaPicker';
import { QuestionImage } from '@/components/QuestionImage';
import { QuestionMedia } from '@/components/QuestionMedia';
import { RichTextEditor } from '@/components/RichTextEditor';
import { TagInput } from '@/components/TagInput';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { autoReadSec, hasQuestionImage, isSlideType } from '@/helpers';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/utils';
import type { ImportQuestion } from '@/types';
import type { questionOps } from './questionOps';
import { ALL_TYPES, TYPE_META } from './types';

function SectionTitle({ icon: Icon, children }: { icon?: LucideIcon; children: ReactNode }) {
  return (
    <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-foreground">
      {Icon && <Icon className="size-3.5 text-muted-foreground" />}
      {children}
    </h4>
  );
}

interface Props {
  q: ImportQuestion;
  ops: ReturnType<typeof questionOps>;
  onChange: (field: keyof ImportQuestion, value: unknown) => void;
}

const TIME_PRESETS = [10, 20, 30, 60, 90];
const READ_PRESETS = [5, 10, 15, 20, 30];
const POINT_PRESETS: { label: string; value: number }[] = [
  { label: 'Standard', value: 500 },
  { label: 'Double', value: 1000 },
  { label: 'None', value: 0 },
];

function chip(active: boolean) {
  return cn(
    'rounded-lg border px-3 py-1.5 text-[0.8rem] font-semibold transition-colors',
    active
      ? 'border-transparent bg-primary text-primary-foreground'
      : 'border-border text-muted-foreground hover:text-foreground',
  );
}

export function PropertiesPanel({ q, ops, onChange }: Props) {
  const { t } = useI18n();
  const { type } = ops;
  const supportsMulti = type === 'multiple_choice' || type === 'multi_select';
  const isSlide = isSlideType(type);
  const isHandRaise = type === 'hand_raise';
  const [pickerOpen, setPickerOpen] = useState(false);
  const hasExpImage = hasQuestionImage(q.explanationImageUrl);
  const hasExpMedia = !!q.explanationMediaType && !!q.explanationMediaUrl;

  return (
    <div className="flex flex-col gap-6 p-4">
      {/* Question type */}
      <section>
        <SectionTitle>{t('Slide type')}</SectionTitle>
        <div className="flex flex-col gap-1.5">
          {ALL_TYPES.map((st) => {
            const Icon = TYPE_META[st].icon;
            return (
              <button
                key={st}
                type="button"
                onClick={() => ops.setType(st)}
                className={cn(
                  'flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left text-[0.85rem] font-semibold transition-colors',
                  type === st
                    ? 'border-primary/60 bg-primary/10 text-foreground'
                    : 'border-border text-muted-foreground hover:text-foreground',
                )}
              >
                <Icon className="size-4 shrink-0" />
                {t(TYPE_META[st].label)}
              </button>
            );
          })}
        </div>
      </section>

      {/* Time limit */}
      {(!isSlide || isHandRaise) && (
        <section>
          <SectionTitle icon={Timer}>
            {isHandRaise ? t('Seconds to answer out loud') : t('Time limit')}
          </SectionTitle>
          <div className="flex flex-wrap gap-1.5">
            {TIME_PRESETS.map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => onChange('timeSec', sec)}
                className={chip((q.timeSec ?? 20) === sec)}
              >
                {sec}s
              </button>
            ))}
          </div>
          <IntegerInput
            noMargin
            className="mt-2"
            min={5}
            max={120}
            value={q.timeSec ?? 20}
            onValueChange={(value) => onChange('timeSec', value)}
          />
        </section>
      )}

      {/* Reading time: question alone before the answers show. Auto = from text length. */}
      {!isSlide && (
        <section>
          <SectionTitle icon={BookOpen}>{t('Reading time')}</SectionTitle>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => onChange('readSec', undefined)}
              className={chip(q.readSec === undefined)}
            >
              {t('Auto')}
            </button>
            {READ_PRESETS.map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => onChange('readSec', sec)}
                className={chip(q.readSec === sec)}
              >
                {sec}s
              </button>
            ))}
          </div>
          <IntegerInput
            noMargin
            className="mt-2"
            min={0}
            max={60}
            placeholder={t('Auto')}
            value={q.readSec ?? autoReadSec(q.text)}
            onValueChange={(value) => onChange('readSec', value)}
          />
          <p className="mt-1.5 text-xs text-muted-foreground">
            {q.readSec === undefined
              ? t('Auto: about {sec}s, based on the question length.', {
                  sec: autoReadSec(q.text),
                })
              : t('Seconds the question is shown alone before the answers appear.')}
          </p>
        </section>
      )}

      {/* Points */}
      {(!isSlide || isHandRaise) && (
        <section>
          <SectionTitle icon={Trophy}>
            {isHandRaise ? t('Points if right') : t('Points')}
          </SectionTitle>
          <div className="mb-2 flex gap-1.5">
            {POINT_PRESETS.map((p) => (
              <button
                key={t(p.label)}
                type="button"
                onClick={() => onChange('baseScore', p.value)}
                className={cn(chip(q.baseScore === p.value), 'flex-1 text-center')}
              >
                {t(p.label)}
              </button>
            ))}
          </div>
          <IntegerInput
            noMargin
            label={t('Base score')}
            min={0}
            step={50}
            value={q.baseScore}
            onValueChange={(value) => onChange('baseScore', value)}
          />
        </section>
      )}

      {isHandRaise && (
        <section>
          <SectionTitle icon={Trophy}>{t('Points for others if wrong')}</SectionTitle>
          <IntegerInput
            noMargin
            label={t('Every other player gets (0 = nobody)')}
            min={0}
            step={50}
            value={q.wrongOthersScore ?? 0}
            onValueChange={(value) => onChange('wrongOthersScore', value > 0 ? value : undefined)}
          />
        </section>
      )}

      {type === 'open_text' && (
        <section>
          <SectionTitle icon={ListChecks}>{t('Answer checking')}</SectionTitle>
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="manual-check" className="text-[0.85rem] font-semibold">
              {t('Check answer manually')}
            </Label>
            <Switch
              id="manual-check"
              checked={q.manualCheck === true}
              onCheckedChange={(on) => onChange('manualCheck', on ? true : undefined)}
            />
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">
            {q.manualCheck
              ? t('After the question the host marks every answer right or wrong.')
              : t('Answers are checked automatically against the correct answer.')}
          </p>
        </section>
      )}

      {type === 'ordering' && (
        <section>
          <SectionTitle icon={ListChecks}>{t('Ordering scoring')}</SectionTitle>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => onChange('orderingPartialCredit', undefined)}
              className={cn(chip(q.orderingPartialCredit !== false), 'flex-1 text-center')}
            >
              {t('Per item')}
            </button>
            <button
              type="button"
              onClick={() => onChange('orderingPartialCredit', false)}
              className={cn(chip(q.orderingPartialCredit === false), 'flex-1 text-center')}
            >
              {t('Full order only')}
            </button>
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">
            {q.orderingPartialCredit === false
              ? t('Points only when every item is in the right position.')
              : t('Points for each item in the right position.')}
          </p>
        </section>
      )}

      {/* Answer options mode */}
      {supportsMulti && (
        <section>
          <SectionTitle icon={ListChecks}>{t('Answer options')}</SectionTitle>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => ops.setType('multiple_choice')}
              className={cn(chip(type === 'multiple_choice'), 'flex-1 text-center')}
            >
              {t('Single select')}
            </button>
            <button
              type="button"
              onClick={() => ops.setType('multi_select')}
              className={cn(chip(type === 'multi_select'), 'flex-1 text-center')}
            >
              {t('Multi-select')}
            </button>
          </div>
        </section>
      )}

      {/* Tags */}
      {!isSlide && (
        <section>
          <TagInput
            label={t('Tags')}
            value={q.tags ?? []}
            onChange={(tags) => onChange('tags', tags)}
            placeholder={t('Type a tag, press comma…')}
          />
        </section>
      )}

      {/* Explanation */}
      {!isSlide && (
        <section>
          <p className="mb-2 text-sm font-medium">{t('Explanation (shown after timer)')}</p>
          <RichTextEditor
            value={q.explanation ?? ''}
            onChange={(v) => onChange('explanation', v || undefined)}
            placeholder={t('Why is this the answer?')}
          />
          {hasExpImage && (
            <QuestionImage
              src={q.explanationImageUrl}
              alt={t('Explanation')}
              className="mt-2 max-h-40 w-full rounded-lg object-contain"
            />
          )}
          {hasExpMedia && (
            <QuestionMedia
              url={q.explanationMediaUrl}
              kind={q.explanationMediaType}
              autoPlay={false}
              className="mt-2"
            />
          )}
          <div className="mt-2 flex gap-2">
            <Button type="button" size="sm" variant="secondary" onClick={() => setPickerOpen(true)}>
              {hasExpImage || hasExpMedia ? t('Replace media') : t('Add image, video or audio')}
            </Button>
            {(hasExpImage || hasExpMedia) && (
              <Button
                type="button"
                size="sm"
                variant="destructive"
                onClick={() => ops.clearExplanationMedia()}
              >
                {t('Remove')}
              </Button>
            )}
          </div>
          <MediaPicker
            open={pickerOpen}
            onClose={() => setPickerOpen(false)}
            onPick={(m) => ops.setExplanationMedia(m.kind, m.url)}
          />
        </section>
      )}
    </div>
  );
}
