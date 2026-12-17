import { Check, Hand, X } from 'lucide-react';
import { useEffect } from 'react';
import { AvatarDisplay } from '@/components/AvatarPicker';
import { Button } from '@/components/ui/button';
import { useCountdown } from '@/hooks/useCountdown';
import { useI18n } from '@/i18n';
import type { HandRaiseState } from '@/types';

interface Props {
  hr: HandRaiseState;
  stage?: boolean;
  /** Player view: shows the raise button and "you" wording. */
  playerId?: number;
  onRaise?: () => void;
  /** Host view: shows the right/wrong buttons while someone is answering. */
  onJudge?: (correct: boolean) => void;
}

/** Live part of a hand_raise slide: raise button, raised player + countdown, verdict. */
export function HandRaisePanel({ hr, stage, playerId, onRaise, onJudge }: Props) {
  const { t } = useI18n();
  const timer = useCountdown(hr.secondsLeft);
  const { start, stop } = timer;
  // biome-ignore lint/correctness/useExhaustiveDependencies: restart only when a new hand goes up
  useEffect(() => {
    if (hr.phase === 'answering') start(hr.secondsLeft);
    else stop();
  }, [hr.phase, hr.playerId, start, stop]);

  const me = playerId !== undefined && hr.playerId === playerId;
  const big = stage ? 'text-5xl' : 'text-2xl';

  if (hr.phase === 'open') {
    return (
      <div className="flex flex-col items-center gap-3">
        {onRaise ? (
          <Button
            type="button"
            size="lg"
            className="h-24 w-full max-w-sm text-xl"
            onClick={onRaise}
          >
            <Hand className="size-7" /> {t('Raise hand')}
          </Button>
        ) : (
          <p className={`${big} font-bold`}>
            <Hand className="mr-2 inline size-[1em]" /> {t('First hand up answers')}
          </p>
        )}
        <p className="text-muted-foreground">
          {hr.points > 0 && `${t('{points} points if right.', { points: hr.points })} `}
          {hr.wrongOthersScore > 0 &&
            t('Wrong: everyone else gets {points}.', { points: hr.wrongOthersScore })}
        </p>
      </div>
    );
  }

  const who = (
    <div className="flex items-center justify-center gap-3">
      <AvatarDisplay avatar={hr.avatar} size={stage ? 72 : 48} />
      <span className={`${big} font-extrabold`}>{me ? t('You') : hr.playerName}</span>
    </div>
  );

  if (hr.phase === 'answering') {
    return (
      <div className="flex flex-col items-center gap-3">
        {who}
        <p className="text-muted-foreground">
          {me ? t('Answer out loud now!') : t('is answering out loud')}
        </p>
        <p className={`${stage ? 'text-8xl' : 'text-6xl'} font-extrabold tabular-nums`}>
          {timer.seconds}
        </p>
        {onJudge && (
          <div className="flex gap-3">
            <Button type="button" size="lg" onClick={() => onJudge(true)}>
              <Check className="size-5" /> {t('Correct')}
            </Button>
            <Button type="button" size="lg" variant="destructive" onClick={() => onJudge(false)}>
              <X className="size-5" /> {t('Wrong')}
            </Button>
          </div>
        )}
      </div>
    );
  }

  const right = hr.outcome === 'correct';
  return (
    <div className="flex flex-col items-center gap-3">
      {who}
      <p className={`${big} font-bold ${right ? 'text-emerald-500' : 'text-destructive'}`}>
        {right
          ? t('Correct! +{points}', { points: hr.points })
          : hr.wrongOthersScore > 0
            ? t('Wrong! Everyone else +{points}', { points: hr.wrongOthersScore })
            : t('Wrong!')}
      </p>
    </div>
  );
}
