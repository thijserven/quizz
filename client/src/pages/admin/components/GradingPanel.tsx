import { Check, Eye, EyeOff, X } from 'lucide-react';
import { useState } from 'react';
import { AvatarDisplay } from '@/components/AvatarPicker';
import { QuestionText } from '@/components/QuestionText';
import { MainContent } from '@/components/layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/utils';
import type { GradingPayload } from '../../../types';

interface Props {
  grading: GradingPayload;
  onGrade: (playerId: number, correct: boolean | null) => void;
  onFinish: () => void;
  onEndGame: () => void;
}

/** Host-only: every player's open answer with a check / cross to mark it right or wrong. */
export function GradingPanel({ grading, onGrade, onFinish, onEndGame }: Props) {
  const { t } = useI18n();
  const [showAnswer, setShowAnswer] = useState(false);
  const pending = grading.entries.filter((e) => e.answer && e.verdict === null).length;

  return (
    <MainContent>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <h2>{t('Check answers')}</h2>
        <div className="flex items-center gap-2">
          <Button type="button" variant="ghost" size="lg" onClick={onEndGame}>
            {t('End Game')}
          </Button>
          <Button type="button" size="lg" onClick={onFinish}>
            {t('Show results')}
            {pending > 0 && <span className="ml-1.5 text-[0.75rem] opacity-80">({pending})</span>}
          </Button>
        </div>
      </div>

      <Card className="mb-4 w-full max-w-4xl">
        <CardContent className="p-6">
          <div className="text-lg font-semibold">
            <QuestionText text={grading.text} />
          </div>
          {grading.correctAnswer && (
            <div className="mt-3">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-expanded={showAnswer}
                onClick={() => setShowAnswer((v) => !v)}
              >
                {showAnswer ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                {showAnswer ? t('Hide answer') : t('Show answer')}
              </Button>
              {showAnswer && <p className="mt-1 font-bold text-ok">{grading.correctAnswer}</p>}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="w-full max-w-4xl">
        <CardContent className="p-6">
          <ul className="flex flex-col gap-2">
            {grading.entries.map((e) => {
              const gradable = !!e.answer;
              return (
                <li
                  key={e.playerId}
                  className="flex items-center gap-3 rounded-lg border border-border px-3 py-2"
                >
                  <AvatarDisplay avatar={e.avatar} size={30} />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm text-muted-foreground">{e.username}</div>
                    <div className="break-words text-[1.05rem] font-semibold">
                      {e.answer ? (
                        e.answer
                      ) : (
                        <em className="font-normal text-muted-foreground">
                          {e.skipped ? t('Question Skipped') : t('No answer')}
                        </em>
                      )}
                    </div>
                  </div>
                  {gradable && (
                    <div className="flex shrink-0 gap-1.5">
                      <Button
                        type="button"
                        size="icon"
                        variant={e.verdict === true ? 'success' : 'outline'}
                        aria-label={t('Correct')}
                        aria-pressed={e.verdict === true}
                        onClick={() => onGrade(e.playerId, e.verdict === true ? null : true)}
                      >
                        <Check className="size-5" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant={e.verdict === false ? 'destructive' : 'outline'}
                        aria-label={t('Wrong')}
                        aria-pressed={e.verdict === false}
                        className={cn(e.verdict === false && 'ring-1 ring-destructive')}
                        onClick={() => onGrade(e.playerId, e.verdict === false ? null : false)}
                      >
                        <X className="size-5" />
                      </Button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>
    </MainContent>
  );
}
