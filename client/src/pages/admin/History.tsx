import { ArrowRight, BarChart3 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MainContent, Page, Subtitle } from '@/components/layout';
import { StatusBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { fmtDateTime, useI18n } from '@/i18n';
import CreatorNav from '../../components/CreatorNav';
import { CompactSessionList } from '../../components/UserGroupCompactLists';
import { UserGroupPanel } from '../../components/UserGroupPanel';
import { useAuth } from '../../context/AuthContext';
import { groupSessionsByHost } from '../../helpers/groupByOwner';
import { useAuthFetch } from '../../hooks/useAuthFetch';
import { useCreatorBase } from '../../hooks/useCreatorBase';
import type { Session } from '../../types';

export default function History() {
  const { isSuperAdmin } = useAuth();
  const { t, tn } = useI18n();
  const api = useAuthFetch();
  const basePath = useCreatorBase();
  const showGroupedByUser = basePath === '/admin' && isSuperAdmin;
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'finished' | 'active' | 'waiting'>('all');

  useEffect(() => {
    api
      .get<Session[]>('/api/admin/sessions')
      .then(({ ok, data }) => {
        if (ok && Array.isArray(data)) setSessions(data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [api]);

  const filtered = useMemo(
    () => (filter === 'all' ? sessions : sessions.filter((s) => s.status === filter)),
    [sessions, filter],
  );

  const sessionGroups = useMemo(
    () => (showGroupedByUser ? groupSessionsByHost(filtered) : []),
    [showGroupedByUser, filtered],
  );

  const filterLabels = {
    all: t('All'),
    active: t('Active'),
    waiting: t('Waiting'),
    finished: t('Finished'),
  };

  function renderSessionRow(s: Session) {
    const dur =
      s.started_at && s.finished_at
        ? Math.round((new Date(s.finished_at).getTime() - new Date(s.started_at).getTime()) / 1000)
        : null;

    return (
      <tr key={s.id} className="border-b border-border last:border-0">
        <td className="px-4 py-3">
          <span className="font-semibold">{s.quiz_title}</span>
        </td>
        <td className="px-4 py-3">
          <code className="font-mono text-brand">{s.pin}</code>
        </td>
        <td className="px-4 py-3">{s.player_count ?? '—'}</td>
        <td className="px-4 py-3">
          <StatusBadge status={s.status} />
        </td>
        <td className="px-4 py-3 text-sm text-muted-foreground">
          {s.started_at ? fmtDateTime(s.started_at) : '—'}
        </td>
        <td className="px-4 py-3 text-sm text-muted-foreground">
          {dur != null ? t('{m}m {s}s', { m: Math.floor(dur / 60), s: dur % 60 }) : '—'}
        </td>
        <td className="px-4 py-3">
          {s.status === 'finished' ? (
            <Button variant="ghost" size="sm" asChild>
              <Link to={`${basePath}/sessions/${s.id}`}>
                <span className="flex items-center gap-1.5">
                  {t('Results')} <ArrowRight className="size-4" />
                </span>
              </Link>
            </Button>
          ) : (
            <Button size="sm" asChild>
              <Link to={`${basePath}/game/${s.id}`}>
                <span className="flex items-center gap-1.5">
                  {t('Resume')} <ArrowRight className="size-4" />
                </span>
              </Link>
            </Button>
          )}
        </td>
      </tr>
    );
  }

  function renderSessionTable(items: Session[]) {
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted-foreground">
              <th className="px-4 py-3 font-medium">{t('Quiz')}</th>
              <th className="px-4 py-3 font-medium">{t('PIN')}</th>
              <th className="px-4 py-3 font-medium">{t('Players')}</th>
              <th className="px-4 py-3 font-medium">{t('Status')}</th>
              <th className="px-4 py-3 font-medium">{t('Started')}</th>
              <th className="px-4 py-3 font-medium">{t('Duration')}</th>
              <th className="px-4 py-3 font-medium" />
            </tr>
          </thead>
          <tbody>{items.map(renderSessionRow)}</tbody>
        </table>
      </div>
    );
  }

  return (
    <Page>
      <CreatorNav />
      <MainContent>
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div>
            <h1>{showGroupedByUser ? t('All Game History') : t('Game History')}</h1>
            <Subtitle>
              {tn(sessions.length, '{count} session total', '{count} sessions total')}
              {showGroupedByUser && sessionGroups.length > 0
                ? ` · ${tn(sessionGroups.length, '{count} user', '{count} users')}`
                : ''}
            </Subtitle>
          </div>
          <div className="flex flex-wrap gap-2">
            {(['all', 'active', 'waiting', 'finished'] as const).map((f) => (
              <Button
                type="button"
                key={f}
                variant={filter === f ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setFilter(f)}
              >
                {filterLabels[f]}
              </Button>
            ))}
          </div>
        </div>

        {loading ? (
          <p className="text-muted-foreground">{t('Loading…')}</p>
        ) : filtered.length === 0 ? (
          <Card>
            <CardContent className="px-8 py-12 text-center">
              <BarChart3 className="mx-auto mb-2.5 size-10 text-muted-foreground" />
              <h2>{t('No sessions yet')}</h2>
              <Subtitle className="mt-2">
                {t('Start a game from the Dashboard to see history here')}
              </Subtitle>
            </CardContent>
          </Card>
        ) : showGroupedByUser ? (
          <div className="flex flex-col gap-4">
            {sessionGroups.map((group, index) => (
              <UserGroupPanel
                key={group.key}
                email={group.email}
                username={group.username}
                count={group.items.length}
                countLabel={group.items.length === 1 ? t('session') : t('sessions')}
                defaultOpen={index === 0}
              >
                <CompactSessionList items={group.items} basePath={basePath} />
              </UserGroupPanel>
            ))}
          </div>
        ) : (
          <>
            <Card className="w-full max-w-6xl overflow-hidden md:hidden">
              <CompactSessionList items={filtered} basePath={basePath} />
            </Card>
            <Card className="hidden w-full max-w-6xl overflow-hidden md:block">
              {renderSessionTable(filtered)}
            </Card>
          </>
        )}
      </MainContent>
    </Page>
  );
}
