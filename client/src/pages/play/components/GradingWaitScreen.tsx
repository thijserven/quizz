import { PageCenter } from '@/components/layout';
import { useI18n } from '@/i18n';

/** Shown to players and the big screen while the host marks open answers. */
export function GradingWaitScreen() {
  const { t } = useI18n();
  return (
    <PageCenter>
      <h2 className="text-center text-2xl font-extrabold">
        {t('The host is checking the answers…')}
      </h2>
    </PageCenter>
  );
}
