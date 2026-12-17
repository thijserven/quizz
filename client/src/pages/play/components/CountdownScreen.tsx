import { useEffect, useState } from 'react';
import { PageCenter } from '@/components/layout';
import { useI18n } from '@/i18n';

interface Props {
  seconds: number;
}

export function CountdownScreen({ seconds }: Props) {
  const { t } = useI18n();
  const [count, setCount] = useState(seconds);

  useEffect(() => {
    if (count <= 0) return;
    const id = setTimeout(() => setCount((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [count]);

  const label = count > 0 ? String(count) : t('GO!');

  return (
    <PageCenter className="gap-2.5">
      <div className="mono-label" style={{ letterSpacing: '0.24em', color: 'var(--text2)' }}>
        {t('Get ready…')}
      </div>
      <div className="countdown-number" key={label}>
        {label}
      </div>
      <div className="text-base text-muted-foreground">{t('First question coming up')}</div>
    </PageCenter>
  );
}
