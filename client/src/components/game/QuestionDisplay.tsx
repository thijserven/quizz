import { ArrowDownUp, GripVertical } from 'lucide-react';
import type { ReactNode } from 'react';
import { QuadOptionGrid } from '@/components/game/QuadOptionGrid';
import { QuestionReadingCard } from '@/components/game/QuestionReadingCard';
import { TimerBar } from '@/components/game/TimerBar';
import { OptionText } from '@/components/OptionText';
import { QuestionImage } from '@/components/QuestionImage';
import { QuestionMedia } from '@/components/QuestionMedia';
import { QuestionText } from '@/components/QuestionText';
import { Card, CardContent } from '@/components/ui/card';
import { hasQuestionImage, quadColor } from '@/helpers';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/utils';
import type { QuestionPayload } from '@/types';

interface Props {
  question: QuestionPayload;
  timeLeft: number;
  answeredCount: number;
  totalPlayers: number;
  /** Skip audio/video: another device in the room is playing it. */
  hideMedia?: boolean;
  /** Skip the timer tick: another device in the room is the speaker. */
  silent?: boolean;
  /** Room-scale sizing for the presentation screen. */
  stage?: boolean;
  /** Reading phase: question alone, choices + timer come after. */
  reading?: boolean;
  readLeft?: number;
  /** Host controls shown in the top row of the full-screen (stage) layouts. */
  actions?: ReactNode;
  /** Show the image as large as possible, keeping the timer in view. */
  imageZoomed?: boolean;
  /** Host only: clicking the image toggles the zoom. Absent = image isn't clickable. */
  onToggleImageZoom?: () => void;
}

/** Read-only view of the live question, shared by the host console and the big screen. */
export function QuestionDisplay({
  question,
  timeLeft,
  answeredCount,
  totalPlayers,
  hideMedia,
  silent,
  stage,
  reading = false,
  readLeft = 0,
  actions,
  imageZoomed = false,
  onToggleImageZoom,
}: Props) {
  const { t, tn } = useI18n();
  const showImage = hasQuestionImage(question.imageUrl);
  // Only these types are "pick a tile" answers — ordering/geo/fill_blank/open_text/closest_to
  // don't have a single correct option to highlight, so they get their own message below.
  const isOptionBased =
    question.questionType === 'multiple_choice' ||
    question.questionType === 'true_false' ||
    question.questionType === 'multi_select' ||
    question.questionType === 'poll';

  const options =
    question.questionType === 'true_false' && question.options.length === 0
      ? [t('True'), t('False')]
      : question.options;

  const imageClick = showImage && !question.mediaType ? onToggleImageZoom : undefined;

  if (imageZoomed && showImage && !question.mediaType && !(stage && reading)) {
    return (
      <div className="fixed inset-0 z-[70] flex flex-col gap-3 bg-background p-3 md:p-5">
        <div className="flex shrink-0 items-center gap-4">
          <span className="mono-label shrink-0">
            {t('Question {current} of {total}', {
              current: question.questionIndex + 1,
              total: question.totalQuestions,
            })}
          </span>
          {reading ? (
            <span className="flex-1 text-center text-sm font-semibold text-muted-foreground">
              {t('Reading time: choices appear in {seconds}s', { seconds: readLeft })}
            </span>
          ) : (
            <TimerBar
              timeLeft={timeLeft}
              totalSec={question.timeSec}
              className="flex-1 gap-4"
              silent={silent}
            />
          )}
          <span className="shrink-0 text-muted-foreground">
            {t('{answered} / {total} answered', { answered: answeredCount, total: totalPlayers })}
          </span>
          {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
        </div>
        <div className="flex min-h-0 flex-1 items-center justify-center">
          <QuestionImage
            src={question.imageUrl}
            alt={t('Question')}
            className="q-compact-img"
            onClick={onToggleImageZoom}
          />
        </div>
      </div>
    );
  }

  if (stage && reading) {
    return (
      <>
        {actions && <div className="fixed right-3 top-3 z-10 flex gap-2">{actions}</div>}
        <QuestionReadingCard stage question={question} readLeft={readLeft} />
      </>
    );
  }

  // Big screen, choice questions: fit the viewport with no scroll — question, then the
  // image shrinking into the space left, then the choices. Videos keep the card layout.
  if (stage && isOptionBased && question.mediaType !== 'video') {
    // No image/media: the question takes the free space instead of a blank gap.
    const hasVisual = question.mediaType ? !hideMedia : showImage;
    return (
      <div className="q-compact mx-auto max-w-[1600px]">
        <div className="flex shrink-0 items-center gap-6">
          <span className="mono-label shrink-0">
            {t('Question {current} of {total}', {
              current: question.questionIndex + 1,
              total: question.totalQuestions,
            })}
          </span>
          <TimerBar
            timeLeft={timeLeft}
            totalSec={question.timeSec}
            className="flex-1 gap-4"
            silent={silent}
          />
          <span className="shrink-0 text-2xl text-muted-foreground">
            {t('{answered} / {total} answered', { answered: answeredCount, total: totalPlayers })}
          </span>
          {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
        </div>
        <div className={cn('q-compact-text', !hasVisual && 'q-compact-text--solo')}>
          <QuestionText text={question.text} />
        </div>
        {hasVisual && (
          <div className="q-compact-media">
            {question.mediaType ? (
              <QuestionMedia url={question.mediaUrl} kind={question.mediaType} />
            ) : (
              <QuestionImage
                src={question.imageUrl}
                className="q-compact-img"
                onClick={imageClick}
              />
            )}
          </div>
        )}
        <QuadOptionGrid options={options} interactive={false} glyphSize={26} staggerSec={0.07} />
      </div>
    );
  }

  return (
    <Card className={stage ? 'w-full' : 'w-full max-w-5xl'}>
      <CardContent className="flex flex-col p-4 sm:p-8 md:p-10">
        {/* Counter row */}
        <div className="mb-4 flex items-center justify-between gap-3">
          <span className="mono-label">
            {t('Question {current} of {total}', {
              current: question.questionIndex + 1,
              total: question.totalQuestions,
            })}
          </span>
          <span className="flex items-center gap-3">
            <span className="mono-label">{question.timeSec}s</span>
            {stage && actions}
          </span>
        </div>

        {question.mediaType
          ? !hideMedia && (
              <QuestionMedia url={question.mediaUrl} kind={question.mediaType} className="mb-5" />
            )
          : showImage && (
              <QuestionImage
                src={question.imageUrl}
                className="question-image-host mb-5"
                onClick={imageClick}
              />
            )}

        {/* Big centered question */}
        <div
          className={cn('mx-auto mb-5 text-center font-extrabold', !stage && 'max-w-[820px]')}
          style={{
            fontSize: stage ? 'clamp(2rem, 4.5vw, 5rem)' : 'clamp(1.6rem, 4vw, 42px)',
            lineHeight: 1.16,
            letterSpacing: '-0.02em',
          }}
        >
          <QuestionText text={question.text} />
        </div>

        {/* Timer bar + number (reading phase: players only see the question yet) */}
        {reading ? (
          <div className="mb-2 rounded-xl border border-border bg-muted/50 px-4 py-2 text-center text-sm font-semibold text-muted-foreground">
            {t('Reading time: choices appear in {seconds}s', { seconds: readLeft })}
          </div>
        ) : (
          <TimerBar
            timeLeft={timeLeft}
            totalSec={question.timeSec}
            className="mb-2 gap-4"
            silent={silent}
          />
        )}

        <div
          className={cn(
            'mb-6 text-center text-muted-foreground',
            stage ? 'text-2xl' : 'text-[13px]',
          )}
        >
          {t('{answered} / {total} answered', { answered: answeredCount, total: totalPlayers })}
        </div>

        {isOptionBased && (
          <QuadOptionGrid options={options} interactive={false} glyphSize={26} staggerSec={0.07} />
        )}

        <div className="question-detail">
          {question.questionType === 'closest_to' && (
            <div className="rounded-xl border border-border bg-muted/50 px-4 py-3 text-center">
              <p className="text-sm text-muted-foreground">
                {t('Closest-to question — players pick a number from')}{' '}
                <strong>
                  {t('{min} to {max}', {
                    min: question.rangeMin ?? 0,
                    max: question.rangeMax ?? 100,
                  })}
                </strong>
              </p>
            </div>
          )}
          {question.questionType === 'open_text' && (
            <div className="rounded-xl border border-border bg-muted/50 px-4 py-3 text-center">
              <p className="text-sm text-muted-foreground">
                {t('Open-text question — players type their answer')}
              </p>
            </div>
          )}
          {question.questionType === 'ordering' && (
            <div
              className={cn(
                'mx-auto w-full gap-2',
                // Long lists only fit a projector side by side.
                stage && options.length > 4
                  ? 'grid max-w-4xl grid-cols-2'
                  : 'flex max-w-xl flex-col',
              )}
            >
              <p className="col-span-2 mb-1 flex items-center justify-center gap-2 text-center text-sm font-medium">
                <ArrowDownUp className="size-4 shrink-0" />
                {t('Sort these into the correct order on your phone')}
              </p>
              {options.map((opt) => (
                <div
                  key={opt}
                  className={cn(
                    'flex items-center gap-2 rounded-lg border border-border bg-[var(--surface2)] px-3',
                    stage ? 'py-1.5' : 'py-3',
                  )}
                >
                  <GripVertical className="size-5 shrink-0 text-muted-foreground" />
                  <span className="flex-1">
                    <OptionText value={opt} imgClassName="option-img-sm" />
                  </span>
                </div>
              ))}
            </div>
          )}
          {question.questionType === 'matching' && (
            <div className="mx-auto grid w-full max-w-2xl grid-cols-2 gap-6">
              <div className="flex flex-col gap-2">
                <p className="mb-1 text-center text-xs text-muted-foreground">{t('Left')}</p>
                {options.map((opt, i) => (
                  <div
                    // biome-ignore lint/suspicious/noArrayIndexKey: left items may repeat text
                    key={`left-${i}`}
                    className="flex items-center gap-2 rounded-lg border border-border bg-[var(--surface2)] p-3"
                  >
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[0.8rem] font-extrabold text-white"
                      style={{ background: quadColor(i) }}
                    >
                      {i + 1}
                    </span>
                    <span className="flex-1">
                      <OptionText value={opt} imgClassName="option-img-sm" />
                    </span>
                  </div>
                ))}
              </div>
              <div className="flex flex-col gap-2">
                <p className="mb-1 text-center text-xs text-muted-foreground">
                  {t('Right (shuffled)')}
                </p>
                {(question.rightOptions ?? []).map((opt, i) => (
                  <div
                    // biome-ignore lint/suspicious/noArrayIndexKey: shuffled right column, values may repeat
                    key={`right-${i}`}
                    className="flex items-center gap-2 rounded-lg border border-border bg-[var(--surface2)] p-3"
                  >
                    <span className="flex-1">
                      <OptionText value={opt} imgClassName="option-img-sm" />
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {question.questionType === 'geo' && (
            <div className="rounded-xl border border-border bg-muted/50 px-4 py-3 text-center">
              <p className="text-sm text-muted-foreground">
                {t('Map question — players drop a pin on the map')}
              </p>
            </div>
          )}
          {question.questionType === 'fill_blank' && (
            <div className="rounded-xl border border-border bg-muted/50 px-4 py-3 text-center">
              <p className="text-sm text-muted-foreground">
                {tn(
                  question.blankCount ?? 0,
                  'Fill-in-the-blank question — players fill in {count} blank',
                  'Fill-in-the-blank question — players fill in {count} blanks',
                )}
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
