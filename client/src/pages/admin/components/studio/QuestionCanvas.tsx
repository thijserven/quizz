import { Check, GripVertical, ImageIcon, Plus, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { MapPicker } from '@/components/GeoMap';
import { Input, IntegerInput } from '@/components/Input';
import { MediaPicker } from '@/components/MediaPicker';
import { RichTextEditor } from '@/components/RichTextEditor';
import { Button } from '@/components/ui/button';
import { countBlanks, isImageUrl, optionLetter, quadColor, quadIcon } from '@/helpers';
import { usePointerReorder } from '@/hooks/usePointerReorder';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/utils';
import type { ImportQuestion } from '@/types';
import { MediaZone } from './MediaZone';
import type { questionOps } from './questionOps';

interface Props {
  q: ImportQuestion;
  ops: ReturnType<typeof questionOps>;
  onChange: (field: keyof ImportQuestion, value: unknown) => void;
}

export function QuestionCanvas({ q, ops, onChange }: Props) {
  const { t } = useI18n();
  const { type } = ops;

  // closest_to range defaults are owned by normalizeQuestion/setType in
  // questionOps — no mount-scoped repair needed here.

  // Keep fill_blank answer rows in sync with the number of ___ markers.
  const blankCount = countBlanks(q.text);
  useEffect(() => {
    if (type !== 'fill_blank') return;
    const cur = q.blanks ?? [];
    if (cur.length !== blankCount) {
      onChange(
        'blanks',
        Array.from({ length: blankCount }, (_, i) => cur[i] ?? []),
      );
    }
  }, [type, blankCount, q.blanks, onChange]);

  const choiceMode = type === 'multiple_choice' || type === 'multi_select' || type === 'poll';

  if (type === 'title_slide' || type === 'standings_slide' || type === 'hand_raise') {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
        <RichTextEditor
          className="mb-5"
          contentClassName="min-h-16 text-center text-2xl font-extrabold tracking-tight"
          value={q.text}
          onChange={(v) => onChange('text', v)}
          placeholder={t('Start typing your title…')}
        />
        {type !== 'standings_slide' ? (
          <>
            <MediaZone
              q={q}
              ops={ops}
              allow={['image', 'gif']}
              label={t('Add an image to this slide (optional)')}
            />
            <p className="mb-2 text-sm font-medium">{t('Body text (optional)')}</p>
            <RichTextEditor
              value={q.explanation ?? ''}
              onChange={(v) => onChange('explanation', v || undefined)}
              placeholder={t('What are the next questions about?')}
            />
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            {t('Everyone sees the current leaderboard under this title.')}
          </p>
        )}
        {type === 'hand_raise' && (
          <Input
            label={t('Answer (only you see this, on your host screen)')}
            value={q.correctAnswer ?? ''}
            onChange={(e) => onChange('correctAnswer', e.target.value || undefined)}
            placeholder={t('e.g. Paris')}
          />
        )}
        <p className="mt-3 text-sm text-muted-foreground">
          {type === 'hand_raise'
            ? t(
                'Players get a raise-hand button. The first hand up answers out loud, then you judge them right or wrong. Set the answer time and points in the properties panel.',
              )
            : t("Players don't answer anything here. The slide stays up until the host moves on.")}
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Question text — rich text (formatting, colours, code). */}
      <RichTextEditor
        className="mb-5"
        contentClassName="min-h-16 text-center text-2xl font-extrabold tracking-tight"
        value={q.text}
        onChange={(v) => onChange('text', v)}
        placeholder={t('Start typing your question…')}
      />

      <MediaZone
        q={q}
        ops={ops}
        allow={type === 'geo' ? ['image', 'gif', 'video'] : undefined}
        label={type === 'geo' ? t('Add a photo — players guess where it was taken') : undefined}
      />

      {choiceMode && (
        <ChoiceTiles
          q={q}
          ops={ops}
          onChange={onChange}
          multi={type === 'multi_select'}
          poll={type === 'poll'}
        />
      )}

      {type === 'true_false' && (
        <div className="grid grid-cols-2 gap-4">
          {[t('True'), t('False')].map((label, i) => (
            <button
              key={label}
              type="button"
              onClick={() => onChange('correctIndex', i)}
              className={cn(
                'flex h-24 items-center justify-center gap-2 rounded-2xl text-xl font-extrabold text-white transition-all',
                i === 0 ? 'bg-emerald-500' : 'bg-rose-500',
                q.correctIndex === i
                  ? 'ring-4 ring-offset-2 ring-offset-background'
                  : 'opacity-60 hover:opacity-100',
                q.correctIndex === i && (i === 0 ? 'ring-emerald-300' : 'ring-rose-300'),
              )}
            >
              {i === 0 ? <Check className="size-6" /> : <X className="size-6" />} {label}
            </button>
          ))}
        </div>
      )}

      {type === 'open_text' && (
        <Input
          label={q.manualCheck ? t('Correct Answer (shown to the host)') : t('Correct Answer *')}
          value={q.correctAnswer ?? ''}
          onChange={(e) => onChange('correctAnswer', e.target.value)}
          placeholder={t('e.g. Paris (case-insensitive)')}
        />
      )}

      {type === 'closest_to' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <IntegerInput
              noMargin
              label={t('Range Min *')}
              value={q.rangeMin ?? 1}
              onValueChange={(value) => onChange('rangeMin', value)}
            />
            <IntegerInput
              noMargin
              label={t('Range Max *')}
              value={q.rangeMax ?? 100}
              onValueChange={(value) => onChange('rangeMax', value)}
            />
          </div>
          <IntegerInput
            noMargin
            label={t('Correct Answer (integer) *')}
            value={q.correctAnswer ?? ''}
            onValueChange={(value) => onChange('correctAnswer', String(value))}
            placeholder={t('Must be within the range')}
          />
          <p className="text-sm text-muted-foreground">
            {t(
              'Players type a whole number within the range. Closest guesses score the most points.',
            )}
          </p>
        </div>
      )}

      {type === 'fill_blank' && (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            {t('Write')} <code className="rounded bg-border px-1">___</code>{' '}
            {t(
              '(3+ underscores) in the question text for each blank — {count} detected. Partial credit is awarded per blank.',
              { count: blankCount },
            )}
          </p>
          {blankCount === 0 && (
            <p className="text-sm text-destructive">
              {t('Add ___ to the question text above to create a blank.')}
            </p>
          )}
          {Array.from({ length: blankCount }, (_, bi) => (
            <Input
              // biome-ignore lint/suspicious/noArrayIndexKey: blanks are positional by design
              key={`blank-${bi}`}
              noMargin
              label={t('Blank {n} — accepted answers (comma-separated)', { n: bi + 1 })}
              value={(q.blanks?.[bi] ?? []).join(', ')}
              onChange={(e) => ops.setBlankAccepted(bi, e.target.value)}
              placeholder={t('Paris, City of Light')}
            />
          ))}
        </div>
      )}

      {type === 'ordering' && <OrderingItems q={q} ops={ops} />}

      {type === 'matching' && <MatchingPairs q={q} ops={ops} />}

      {type === 'geo' && (
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">
            {t(
              'Click the map to set the correct location. Players drop a pin on a live map and score by real-world distance.',
            )}
          </p>
          <MapPicker value={q.geo ?? null} onChange={(p) => onChange('geo', p)} height={340} />
          {q.geo && (
            <p className="text-xs text-muted-foreground">
              {t('Correct location:')} {q.geo.lat.toFixed(4)}, {q.geo.lng.toFixed(4)}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

// ── Kahoot-style answer tiles (single + multi select) ───────────────────────────
function ChoiceTiles({
  q,
  ops,
  onChange,
  multi,
  poll = false,
}: {
  q: ImportQuestion;
  ops: ReturnType<typeof questionOps>;
  onChange: (field: keyof ImportQuestion, value: unknown) => void;
  multi: boolean;
  /** Poll: no correct answer, so the mark-correct toggle is hidden. */
  poll?: boolean;
}) {
  const { t } = useI18n();
  const opts = q.options ?? [];
  // Which answer index the media picker is open for (null = closed).
  const [pickFor, setPickFor] = useState<number | null>(null);
  return (
    <div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {opts.map((opt, oi) => {
          const correct =
            !poll && (multi ? (q.correctIndices ?? []).includes(oi) : q.correctIndex === oi);
          const Glyph = quadIcon(oi);
          return (
            <div
              // biome-ignore lint/suspicious/noArrayIndexKey: option rows are positional
              key={`opt-${oi}`}
              className={cn(
                'flex items-center overflow-hidden rounded-2xl text-white shadow-sm transition-all',
                correct ? 'ring-4 ring-white/85' : 'ring-1 ring-black/10',
              )}
              style={{ background: quadColor(oi) }}
            >
              <span className="flex h-16 w-14 shrink-0 items-center justify-center bg-black/15">
                <Glyph className="size-5 fill-current" />
              </span>
              <div className="min-w-0 flex-1 px-3">
                <input
                  value={opt}
                  onChange={(e) => ops.updateOption(oi, e.target.value)}
                  placeholder={
                    oi >= 2
                      ? t('Add answer {n} (optional)', { n: oi + 1 })
                      : t('Add answer {n}', { n: oi + 1 })
                  }
                  className="w-full bg-transparent py-4 text-[15px] font-semibold text-white outline-none placeholder:text-white/70"
                />
                {isImageUrl(opt) && (
                  <img
                    src={opt}
                    alt={t('Option {letter} preview', { letter: optionLetter(oi) })}
                    className="mb-2 max-h-[80px] max-w-full rounded-md object-contain"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                )}
              </div>
              <button
                type="button"
                onClick={() => setPickFor(oi)}
                title={t('Pick an image or GIF for this answer')}
                className="flex h-16 w-11 shrink-0 items-center justify-center text-white/75 hover:text-white"
              >
                <ImageIcon className="size-4" />
              </button>
              {!poll && (
                <button
                  type="button"
                  onClick={() =>
                    multi ? ops.toggleCorrectIndex(oi) : onChange('correctIndex', oi)
                  }
                  title={correct ? t('Correct answer') : t('Mark correct')}
                  className={cn(
                    'flex h-16 w-12 shrink-0 items-center justify-center transition-colors',
                    correct
                      ? 'bg-white/25 text-white'
                      : 'text-white/60 hover:bg-black/10 hover:text-white',
                  )}
                >
                  <Check className="size-5" />
                </button>
              )}
              {opts.length > 2 && (
                <button
                  type="button"
                  onClick={() => ops.removeOption(oi)}
                  title={t('Remove option')}
                  className="flex h-16 w-10 shrink-0 items-center justify-center text-white/60 hover:bg-black/10 hover:text-white"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-4 flex items-center justify-between">
        <Button type="button" variant="ghost" size="sm" onClick={() => ops.addOption()}>
          <Plus className="size-3.5" /> {t('Add answer')}
        </Button>
        <p className="text-xs text-muted-foreground">
          {poll
            ? t('Poll: no right answer, no points. Everyone sees the vote split.')
            : multi
              ? t('Mark every correct answer.')
              : t('Mark the correct answer.')}{' '}
          {t('Use the image button to set a picture or GIF answer.')}
        </p>
      </div>
      <MediaPicker
        open={pickFor !== null}
        allow={['image', 'gif']}
        onClose={() => setPickFor(null)}
        onPick={(m) => {
          if (pickFor !== null) ops.updateOption(pickFor, m.url);
        }}
      />
    </div>
  );
}

function OrderingItems({ q, ops }: { q: ImportQuestion; ops: ReturnType<typeof questionOps> }) {
  const { t } = useI18n();
  const opts = q.options ?? [];
  const reorder = usePointerReorder((from, to) => ops.reorderOptions(from, to));
  return (
    <div>
      <p className="mb-2 text-sm font-medium text-muted-foreground">
        {t('Items in correct order')}{' '}
        <span className="font-normal text-muted-foreground/70">
          {t('— drag to reorder; players see them shuffled and drag into order')}
        </span>
      </p>
      <div
        className={cn(reorder.dragPos !== null && 'touch-none select-none')}
        {...reorder.listProps}
      >
        {opts.map((opt, oi) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: item rows are positional
            key={`order-${oi}`}
            style={reorder.dragStyle(oi)}
            className={cn(
              'mb-2 flex items-center gap-2 rounded-lg p-1',
              reorder.dragPos === oi
                ? 'cursor-grabbing bg-muted shadow-2xl ring-2 ring-primary'
                : reorder.dragPos !== null
                  ? 'opacity-60 transition-transform'
                  : '',
            )}
          >
            <button
              type="button"
              aria-label={t('Drag to reorder')}
              {...reorder.handleProps(oi)}
              className="flex h-8 w-6 shrink-0 cursor-grab touch-none items-center justify-center text-muted-foreground active:cursor-grabbing"
            >
              <GripVertical className="size-4" />
            </button>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-border text-[0.8rem] font-extrabold text-muted-foreground">
              {oi + 1}
            </span>
            <Input
              className="mb-0 flex-1"
              noMargin
              value={opt}
              onChange={(e) => ops.updateOption(oi, e.target.value)}
              placeholder={t('Item {n}', { n: oi + 1 })}
            />
            {opts.length > 2 && (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => ops.removeOption(oi)}
                title={t('Remove item')}
              >
                <X className="size-4" />
              </Button>
            )}
          </div>
        ))}
      </div>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="mt-1"
        onClick={() => ops.addOption()}
      >
        <Plus className="size-3.5" /> {t('Add Item')}
      </Button>
    </div>
  );
}

function MatchingPairs({ q, ops }: { q: ImportQuestion; ops: ReturnType<typeof questionOps> }) {
  const { t } = useI18n();
  const opts = q.options ?? [];
  const matches = q.matches ?? [];
  return (
    <div>
      <p className="mb-2 text-sm font-medium text-muted-foreground">
        {t('Pairs (2–6)')}{' '}
        <span className="font-normal text-muted-foreground/70">
          {t(
            '— players match each left item to its right item; the right column is shuffled for them',
          )}
        </span>
      </p>
      {opts.map((left, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: pair rows are positional
        <div key={`pair-${i}`} className="mb-2 flex items-center gap-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-border text-[0.8rem] font-extrabold text-muted-foreground">
            {i + 1}
          </span>
          <Input
            className="mb-0 flex-1"
            noMargin
            value={left}
            onChange={(e) => ops.updateMatchLeft(i, e.target.value)}
            placeholder={t('Left {n}', { n: i + 1 })}
          />
          <span className="text-muted-foreground">↔</span>
          <Input
            className="mb-0 flex-1"
            noMargin
            value={matches[i] ?? ''}
            onChange={(e) => ops.updateMatchRight(i, e.target.value)}
            placeholder={t('Right {n}', { n: i + 1 })}
          />
          {opts.length > 2 && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => ops.removeMatchPair(i)}
              title={t('Remove pair')}
            >
              <X className="size-4" />
            </Button>
          )}
        </div>
      ))}
      {opts.length < 6 && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="mt-1"
          onClick={() => ops.addMatchPair()}
        >
          <Plus className="size-3.5" /> {t('Add Pair')}
        </Button>
      )}
    </div>
  );
}
