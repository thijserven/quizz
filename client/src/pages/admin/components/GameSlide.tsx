import { ArrowRight, Eye, EyeOff, Flag } from 'lucide-react';
import { useState } from 'react';
import { SlideDisplay } from '@/components/game/SlideDisplay';
import { MainContent } from '@/components/layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useI18n } from '@/i18n';
import type { NextPreview, SlidePayload } from '../../../types';
import { UpNextCard } from './UpNextCard';

/** Host-only answer. Starts hidden: the host's laptop may be mirrored to the room. */
function HostAnswer({ answer }: { answer: string }) {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);
  return (
    <Card className="mt-4 w-full max-w-5xl">
      <CardContent className="p-3">
        <Button
          type="button"
          size="sm"
          variant="outline"
          aria-expanded={visible}
          onClick={() => setVisible((v) => !v)}
        >
          {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          {visible ? t('Hide answer') : t('Show answer')}
        </Button>
        {visible && <p className="mt-3 whitespace-pre-wrap text-lg font-semibold">{answer}</p>}
      </CardContent>
    </Card>
  );
}

interface Props {
  slide: SlidePayload;
  nextPreview: NextPreview | null;
  onNext: () => void;
  onEndGame: () => void;
  onJudge: (correct: boolean) => void;
}

/** Host view of a slide. Slides never advance on their own: this Next button is the only way on. */
export function GameSlide({ slide, nextPreview, onNext, onEndGame, onJudge }: Props) {
  const { t } = useI18n();
  return (
    <MainContent>
      <div className="mb-4 flex flex-wrap items-center justify-end gap-2">
        <Button type="button" variant="ghost" size="lg" onClick={onEndGame}>
          {t('End Game')}
        </Button>
        <Button type="button" size="lg" onClick={onNext} className="min-w-0 sm:min-w-[180px]">
          {slide.isLast ? (
            <span className="flex items-center gap-1.5">
              <Flag className="size-4" /> {t('Final Scores')}
            </span>
          ) : (
            <span className="flex items-center gap-1.5">
              {t('Next')} <ArrowRight className="size-4" />
            </span>
          )}
        </Button>
      </div>
      {nextPreview && <UpNextCard preview={nextPreview} />}
      {slide.hostAnswer && <HostAnswer answer={slide.hostAnswer} />}
      <div className="mt-6">
        <SlideDisplay slide={slide} onJudge={onJudge} />
      </div>
    </MainContent>
  );
}
