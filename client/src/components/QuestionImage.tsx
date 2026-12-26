import { type KeyboardEvent, useEffect, useState } from 'react';
import { hasQuestionImage } from '@/helpers';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/utils';

interface Props {
  src?: string | null;
  alt?: string;
  className?: string;
  /** Makes the image a keyboard-accessible button (e.g. host zoom). */
  onClick?: () => void;
}

export function QuestionImage({ src, alt, className, onClick }: Props) {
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
      className={cn(className, onClick && 'cursor-zoom-in')}
      onError={() => setFailed(true)}
      {...(onClick && {
        role: 'button',
        tabIndex: 0,
        onClick,
        onKeyDown: (e: KeyboardEvent<HTMLImageElement>) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onClick();
          }
        },
      })}
    />
  );
}
