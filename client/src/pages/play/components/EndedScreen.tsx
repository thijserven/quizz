import { Flag, Gamepad2, ThumbsUp, Trophy } from 'lucide-react';
import type { ReactNode } from 'react';
import { FinalLeaderboard } from '@/components/game/LeaderboardList';
import { MedalIcon } from '@/components/game/MedalIcon';
import { PageCenter, Subtitle } from '@/components/layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { fmtNumber, translate, useI18n } from '@/i18n';
import type { GameEndedPayload } from '@/types';

interface Props {
  leaderboard: GameEndedPayload['leaderboard'];
  username: string;
  onPlayAgain: () => void;
}

function getRankMessage(rank: number, total: number): { icon: ReactNode; title: string } {
  if (rank === 1) return { icon: <Trophy className="size-12" />, title: translate('Champion!') };
  if (rank === 2)
    return { icon: <MedalIcon place={2} className="size-12" />, title: translate('Almost there!') };
  if (rank === 3)
    return {
      icon: <MedalIcon place={3} className="size-12" />,
      title: translate('On the podium!'),
    };
  if (rank <= Math.ceil(total / 2))
    return { icon: <ThumbsUp className="size-12" />, title: translate('Well played!') };
  return { icon: <Gamepad2 className="size-12" />, title: translate('Nice try!') };
}

export function EndedScreen({ leaderboard, username, onPlayAgain }: Props) {
  const { t } = useI18n();
  const myRank = leaderboard.find((e) => e.username === username);
  const { icon, title } = myRank
    ? getRankMessage(myRank.rank, leaderboard.length)
    : { icon: <Flag className="size-12" />, title: translate('Game Over!') };

  return (
    <PageCenter>
      <Card className="w-full max-w-md">
        <CardContent className="p-8">
          <div className="mb-6 text-center">
            <div className="mb-3 flex justify-center">{icon}</div>
            <h1>{title}</h1>
            {myRank && (
              <Subtitle className="mt-2">
                {t('You finished {rank} with {score}', { rank: '{rank}', score: '{score}' })
                  .split(/(\{rank\}|\{score\})/)
                  .map((part) =>
                    part === '{rank}' ? (
                      <strong key={part} className="text-brand">
                        #{myRank.rank}
                      </strong>
                    ) : part === '{score}' ? (
                      <strong key={part} className="text-brand">
                        {t('{count} pts', { count: fmtNumber(myRank.totalScore) })}
                      </strong>
                    ) : (
                      part
                    ),
                  )}
              </Subtitle>
            )}
          </div>
          <h2 className="mb-4 flex items-center justify-center gap-1.5">
            <Trophy className="size-4" /> {t('Final Scores')}
          </h2>
          <FinalLeaderboard
            entries={leaderboard}
            highlightUsername={username}
            footer={
              <Button
                type="button"
                variant="default"
                size="lg"
                className="mt-6 w-full"
                onClick={onPlayAgain}
              >
                {t('Play Again')}
              </Button>
            }
          />
        </CardContent>
      </Card>
    </PageCenter>
  );
}
