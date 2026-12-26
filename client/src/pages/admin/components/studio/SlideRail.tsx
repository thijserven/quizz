import { Copy, GripVertical, MoreHorizontal, Plus, Trash2 } from 'lucide-react';
import { DropdownMenu } from 'radix-ui';
import type { QuestionWithKey } from '@/helpers';
import { isSlideType, quadColor } from '@/helpers';
import { plainText } from '@/components/RichText';
import { usePointerReorder } from '@/hooks/usePointerReorder';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/utils';
import { typeShort } from './types';

interface Props {
  questions: QuestionWithKey[];
  active: number;
  onSelect: (i: number) => void;
  onAdd: () => void;
  onRemove: (i: number) => void;
  onDuplicate: (i: number) => void;
  /** Move a slide from one position to another (drag handle / arrow keys). */
  onMove?: (from: number, to: number) => void;
  /** Vertical sidebar (desktop) or horizontal strip (mobile). */
  layout?: 'vertical' | 'horizontal';
  className?: string;
}

export function SlideRail({
  questions,
  active,
  onSelect,
  onAdd,
  onRemove,
  onDuplicate,
  onMove,
  layout = 'vertical',
  className,
}: Props) {
  const { t } = useI18n();
  const horizontal = layout === 'horizontal';
  // Drag-reorder is vertical-only (the hook tracks Y); the mobile strip keeps tap-select.
  const canReorder = !horizontal && !!onMove && questions.length > 1;
  const reorder = usePointerReorder((from, to) => onMove?.(from, to), !canReorder);

  return (
    <aside
      className={cn(
        'studio-scroll shrink-0 border-border bg-muted/20',
        horizontal
          ? 'flex w-full gap-2 overflow-x-auto border-b p-2'
          : 'flex w-[210px] flex-col overflow-y-auto border-r p-3',
        className,
      )}
    >
      {!horizontal && (
        <div className="mb-3 px-1 text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground">
          {t('Slides')} · {questions.length}
        </div>
      )}

      <div
        className={cn(
          horizontal ? 'contents' : 'flex flex-col',
          reorder.dragPos !== null && 'touch-none select-none',
        )}
        {...(canReorder ? reorder.listProps : {})}
      >
        {questions.map((q, i) => {
          const type = q.questionType ?? 'multiple_choice';
          const optCount = Math.max((q.options ?? []).length, type === 'true_false' ? 2 : 1);
          return (
            <div
              key={q._key}
              className={cn(
                'group relative',
                horizontal ? 'w-[140px] shrink-0' : 'mb-2',
                reorder.dragPos === i && 'opacity-90 shadow-lg',
              )}
              style={reorder.dragStyle(i)}
            >
              <button
                type="button"
                onClick={() => onSelect(i)}
                className={cn(
                  'w-full cursor-pointer rounded-xl border p-2.5 text-left transition-colors',
                  i === active
                    ? 'border-primary bg-primary/5'
                    : 'border-border hover:border-muted-foreground/40',
                )}
              >
                <div className="mb-1.5 flex items-center justify-between">
                  <span
                    className={cn(
                      'text-xs font-extrabold',
                      canReorder && 'pl-4',
                      i === active ? 'text-primary' : 'text-muted-foreground',
                    )}
                  >
                    {i + 1}
                  </span>
                  <span className="text-[0.6rem] font-semibold uppercase tracking-wide text-muted-foreground">
                    {typeShort(type)}
                  </span>
                </div>
                <div
                  className={cn(
                    'line-clamp-2 font-medium text-foreground/80',
                    horizontal
                      ? 'mb-1.5 min-h-[2em] text-[0.65rem]'
                      : 'mb-2 min-h-[2.2em] text-[0.7rem]',
                  )}
                >
                  {plainText(q.text) ||
                    (isSlideType(type) ? t('Untitled slide') : t('Untitled question'))}
                </div>
                {!isSlideType(type) && (
                  <div className="grid grid-cols-2 gap-1">
                    {Array.from({ length: Math.min(optCount, 4) }, (_, oi) => (
                      <span
                        // biome-ignore lint/suspicious/noArrayIndexKey: decorative color bars
                        key={oi}
                        className="h-2.5 rounded-sm"
                        style={{ background: quadColor(oi) }}
                      />
                    ))}
                  </div>
                )}
              </button>
              {canReorder && (
                <button
                  type="button"
                  aria-label={t('Move slide {n} (drag, or arrow keys)', { n: i + 1 })}
                  title={t('Drag to reorder')}
                  className="absolute left-1.5 top-2.5 cursor-grab touch-none rounded text-muted-foreground/60 hover:text-foreground active:cursor-grabbing"
                  {...reorder.handleProps(i)}
                >
                  <GripVertical className="size-3.5" />
                </button>
              )}
              <DropdownMenu.Root>
                <DropdownMenu.Trigger asChild>
                  <button
                    type="button"
                    aria-label={t('Slide {n} actions', { n: i + 1 })}
                    title={t('Slide actions')}
                    className={cn(
                      'absolute -right-1.5 -top-1.5 h-5 w-5 items-center justify-center rounded-full border border-border bg-background text-foreground shadow-sm',
                      horizontal
                        ? 'flex'
                        : 'hidden group-focus-within:flex group-hover:flex data-[state=open]:flex',
                    )}
                  >
                    <MoreHorizontal className="size-3" />
                  </button>
                </DropdownMenu.Trigger>
                <DropdownMenu.Portal>
                  <DropdownMenu.Content
                    align="end"
                    sideOffset={4}
                    className="z-50 min-w-32 rounded-lg border border-border bg-popover p-1 text-sm text-popover-foreground shadow-md"
                  >
                    <DropdownMenu.Item
                      onSelect={() => onDuplicate(i)}
                      className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 outline-none data-highlighted:bg-muted"
                    >
                      <Copy className="size-3.5" /> {t('Duplicate')}
                    </DropdownMenu.Item>
                    {questions.length > 1 && (
                      <DropdownMenu.Item
                        onSelect={() => onRemove(i)}
                        className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-destructive outline-none data-highlighted:bg-destructive/10"
                      >
                        <Trash2 className="size-3.5" /> {t('Delete')}
                      </DropdownMenu.Item>
                    )}
                  </DropdownMenu.Content>
                </DropdownMenu.Portal>
              </DropdownMenu.Root>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onAdd}
        className={cn(
          'flex items-center justify-center gap-1.5 rounded-xl border-[1.5px] border-dashed border-border py-2.5 text-xs font-bold text-primary transition-colors hover:border-primary hover:bg-primary/5',
          horizontal ? 'w-[100px] shrink-0 px-2' : 'mt-1 w-full',
        )}
      >
        <Plus className="size-3.5" /> {t('Add')}
      </button>
    </aside>
  );
}
