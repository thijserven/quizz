import { Lightbulb } from 'lucide-react';
import { QuestionImage } from '@/components/QuestionImage';
import { QuestionMedia } from '@/components/QuestionMedia';
import { RichText } from '@/components/RichText';
import { hasQuestionImage, hasText } from '@/helpers';
import { useI18n } from '@/i18n';

interface Props {
  explanation?: string;
  explanationImageUrl?: string;
  explanationMediaUrl?: string;
  explanationMediaType?: 'audio' | 'video';
  className?: string;
}

export function QuestionExplanation({
  explanation,
  explanationImageUrl,
  explanationMediaUrl,
  explanationMediaType,
  className,
}: Props) {
  const { t } = useI18n();
  const hasImage = hasQuestionImage(explanationImageUrl);
  const hasMedia = !!explanationMediaType && !!explanationMediaUrl;
  if (!hasText(explanation) && !hasImage && !hasMedia) return null;

  return (
    <div className={className ?? 'mt-6 rounded-2xl border zync-gs px-6 py-5'}>
      <p className="mb-2 flex items-center gap-2 text-[0.85rem] font-bold uppercase tracking-[0.1em] text-brand">
        <Lightbulb aria-hidden className="size-4" />
        {t('Explanation')}
      </p>
      {hasText(explanation) && (
        <RichText
          html={explanation}
          className="text-[1.2rem] font-medium leading-relaxed text-foreground"
        />
      )}
      {hasImage && (
        <QuestionImage
          src={explanationImageUrl}
          alt={t('Explanation')}
          className="mx-auto mt-3 max-h-[320px] max-w-full rounded-xl object-contain"
        />
      )}
      {hasMedia && (
        <QuestionMedia url={explanationMediaUrl} kind={explanationMediaType} className="mt-3" />
      )}
    </div>
  );
}
