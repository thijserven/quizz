import { useEffect, useState } from 'react';
import { hasQuestionImage } from '@/helpers';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/utils';

interface Props {
  src?: string | null;
  alt?: string;
  className?: string;
}

export function QuestionImage({ src, alt, className }: Props) {
  const { t } = useI18n();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!hasQuestionImage(src) || failed) return null;

  return (
    <img
      src={src.trim()}
      alt={alt ?? t('Question')}
      className={cn(className)}
      onError={() => setFailed(true)}
    />
  );
}
