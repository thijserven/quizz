import { Languages } from 'lucide-react';
import { LANGUAGES, type Lang, useI18n } from '@/i18n';
import { cn } from '@/lib/utils';

export function LanguageSelect({ className }: { className?: string }) {
  const { lang, setLang, t } = useI18n();
  return (
    <label
      className={cn(
        'inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm text-muted-foreground hover:bg-muted hover:text-foreground',
        className,
      )}
    >
      <Languages className="size-4" aria-hidden />
      <select
        aria-label={t('Language')}
        value={lang}
        onChange={(e) => setLang(e.target.value as Lang)}
        className="cursor-pointer bg-transparent text-foreground outline-none"
      >
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code}>
            {l.label}
          </option>
        ))}
      </select>
    </label>
  );
}
