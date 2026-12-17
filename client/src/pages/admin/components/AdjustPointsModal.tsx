import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useI18n } from '@/i18n';
import type { PlayerInfo } from '../../../types';

interface Props {
  players: PlayerInfo[];
  onAdjust: (playerId: number, delta: number) => void;
  onClose: () => void;
}

export function AdjustPointsModal({ players, onAdjust, onClose }: Props) {
  const { t } = useI18n();
  const [playerId, setPlayerId] = useState(players[0]?.id ?? 0);
  const [amount, setAmount] = useState('');

  const points = Number(amount);
  const valid = Number.isInteger(points) && points > 0 && points <= 1_000_000;
  const player = players.find((p) => p.id === playerId);

  function submit(sign: 1 | -1) {
    if (!valid || !player) return;
    onAdjust(player.id, sign * points);
    setAmount('');
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('Adjust points')}
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/70 p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
    >
      <Card className="z-[201] w-full max-w-md">
        <CardContent className="p-6">
          <h2 className="mb-1">{t('Adjust points')}</h2>
          <p className="mb-4 text-sm text-muted-foreground">
            {t('Add or deduct points from a player. Totals never go below 0.')}
          </p>

          {players.length === 0 ? (
            <p className="text-muted-foreground">{t('No players.')}</p>
          ) : (
            <form
              className="flex flex-col gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                submit(1);
              }}
            >
              <label className="flex flex-col gap-1 text-sm">
                {t('Player')}
                <select
                  value={playerId}
                  onChange={(e) => setPlayerId(Number(e.target.value))}
                  className="h-10 w-full rounded-sm border border-dashed border-input bg-[var(--surface2)] px-3 text-sm"
                >
                  {players.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.username} ({t('{count} pts', { count: p.totalScore })})
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-sm" htmlFor="adjust-points-amount">
                {t('Points')}
                <Input
                  id="adjust-points-amount"
                  type="number"
                  min={1}
                  max={1000000}
                  step={1}
                  inputMode="numeric"
                  placeholder={t('e.g. 500')}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </label>
              <div className="flex gap-2">
                <Button type="submit" className="flex-1" disabled={!valid}>
                  {t('Add')}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="flex-1 text-destructive"
                  disabled={!valid}
                  onClick={() => submit(-1)}
                >
                  {t('Deduct')}
                </Button>
              </div>
            </form>
          )}

          <Button type="button" variant="ghost" className="mt-4 w-full" onClick={onClose}>
            {t('Close')}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
