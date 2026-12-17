import { ArrowRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MainContent, Page, Subtitle } from '@/components/layout';
import { StatusBadge } from '@/components/StatusBadge';
import UserNav from '@/components/UserNav';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useAuthFetch } from '@/hooks/useAuthFetch';
import { fmtDateTime, fmtNumber, useI18n } from '@/i18n';
import type { PlayHistoryEntry } from '@/types';

function formatPlayed(g: PlayHistoryEntry): string {
  if (g.finished_at) return fmtDateTime(g.finished_at);
  if (g.started_at) return fmtDateTime(g.started_at);
  return fmtDateTime(g.created_at);
}

export default function PlayHistory() {
  const { t } = useI18n();
  const api = useAuthFetch();
  const [games, setGames] = useState<PlayHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<{ games: PlayHistoryEntry[] }>('/api/auth/play-history')
      .then(({ ok, data }) => {
        if (ok && Array.isArray(data.games)) setGames(data.games);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [api]);

  return (
    <Page>
      <UserNav />
      <MainContent>
        <h1>{t('My games')}</h1>
        <Subtitle className="mb-6">{t('Quizzes you joined as a player')}</Subtitle>

        {loading ? (
          <p className="text-muted-foreground">{t('Loading…')}</p>
        ) : games.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-center text-muted-foreground">
              <p className="mb-4">{t("You haven't played any games yet.")}</p>
              <Button asChild>
                <a href="/play" target="_blank" rel="noopener">
                  {t('Join a game')}
                </a>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <>
            <ul className="divide-y divide-border rounded-xl border border-border md:hidden">
              {games.map((g) => (
                <li key={g.session_id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{g.quiz_title}</span>
                    <span className="mt-0.5 block text-sm text-muted-foreground">
                      PIN <code className="font-mono text-brand">{g.pin}</code> · #{g.rank}/
                      {g.player_count} · {t('{score} pts', { score: fmtNumber(g.total_score) })}
                    </span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {formatPlayed(g)}
                    </span>
                  </div>
                  <StatusBadge status={g.status} className="shrink-0" />
                  <Button variant="ghost" size="sm" asChild>
                    <Link to={`/u/my-games/${g.session_id}`}>
                      <span className="flex items-center gap-1.5">
                        {t('Results')} <ArrowRight className="size-4" />
                      </span>
                    </Link>
                  </Button>
                </li>
              ))}
            </ul>

            <div className="hidden overflow-x-auto rounded-xl border border-border md:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-muted-foreground">
                    <th className="px-4 py-3 font-medium">{t('Quiz')}</th>
                    <th className="px-4 py-3 font-medium">PIN</th>
                    <th className="px-4 py-3 font-medium">{t('Rank')}</th>
                    <th className="px-4 py-3 font-medium">{t('Score')}</th>
                    <th className="px-4 py-3 font-medium">{t('Status')}</th>
                    <th className="px-4 py-3 font-medium">{t('Played')}</th>
                    <th className="px-4 py-3 font-medium" />
                  </tr>
                </thead>
                <tbody>
                  {games.map((g) => (
                    <tr key={g.session_id} className="border-b border-border last:border-0">
                      <td className="px-4 py-3 font-semibold">{g.quiz_title}</td>
                      <td className="px-4 py-3">
                        <code className="font-mono text-brand">{g.pin}</code>
                      </td>
                      <td className="px-4 py-3">
                        #{g.rank} / {g.player_count}
                      </td>
                      <td className="px-4 py-3">{fmtNumber(g.total_score)}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={g.status} />
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{formatPlayed(g)}</td>
                      <td className="px-4 py-3">
                        <Button variant="ghost" size="sm" asChild>
                          <Link to={`/u/my-games/${g.session_id}`}>
                            <span className="flex items-center gap-1.5">
                              {t('Results')} <ArrowRight className="size-4" />
                            </span>
                          </Link>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </MainContent>
    </Page>
  );
}
