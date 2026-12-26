import Highlight from '@tiptap/extension-highlight';
import TextAlign from '@tiptap/extension-text-align';
import { Color, TextStyle } from '@tiptap/extension-text-style';
import { Placeholder } from '@tiptap/extensions';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Code2,
  CodeXml,
  Heading1,
  Heading2,
  Heading3,
  Highlighter,
  Italic,
  List,
  ListOrdered,
  type LucideIcon,
  Palette,
  RemoveFormatting,
  Strikethrough,
  Underline as UnderlineIcon,
} from 'lucide-react';
import { useEffect, useRef } from 'react';
import { toRichHtml } from '@/components/RichText';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/utils';

interface Props {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  /** Extra classes for the editable area (e.g. larger centred text for titles). */
  contentClassName?: string;
}

function Btn({
  icon: Icon,
  label,
  active,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      // keep editor selection when clicking toolbar
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(
        'flex size-7 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground',
        active && 'bg-muted text-foreground',
      )}
    >
      <Icon className="size-4" />
    </button>
  );
}

function ColorBtn({
  icon: Icon,
  label,
  value,
  onPick,
  onClear,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  onPick: (c: string) => void;
  onClear: () => void;
}) {
  const { t } = useI18n();
  return (
    <span className="relative flex items-center">
      <label
        title={label}
        className="relative flex size-7 cursor-pointer items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        <Icon className="size-4" />
        <span
          className="absolute bottom-0.5 left-1.5 right-1.5 h-[3px] rounded-full"
          style={{ background: value || 'currentColor' }}
        />
        <input
          type="color"
          aria-label={label}
          value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#000000'}
          onChange={(e) => onPick(e.target.value)}
          className="absolute inset-0 size-full cursor-pointer opacity-0"
        />
      </label>
      {value && (
        <button
          type="button"
          title={t('Clear {label}', { label: label.toLowerCase() })}
          aria-label={t('Clear {label}', { label: label.toLowerCase() })}
          onMouseDown={(e) => e.preventDefault()}
          onClick={onClear}
          className="-ml-0.5 mr-0.5 text-[10px] leading-none text-muted-foreground hover:text-foreground"
        >
          ×
        </button>
      )}
    </span>
  );
}

const Sep = () => <span className="mx-1 h-5 w-px bg-border" aria-hidden />;

/**
 * WYSIWYG editor (TipTap). Emits HTML; empty content emits ''. Accepts legacy
 * plain text as `value` and upgrades it on first edit.
 */
export function RichTextEditor({
  value,
  onChange,
  placeholder,
  className,
  contentClassName,
}: Props) {
  const { t } = useI18n();
  const lastEmitted = useRef(value);

  const editor = useEditor({
    extensions: [
      // StarterKit v3 ships headings, lists, blockquote, underline, strike, link.
      // horizontalRule off: its `___ ` input rule would eat fill-in-the-blank markers.
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: { openOnClick: false },
        horizontalRule: false,
      }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      Placeholder.configure({ placeholder: placeholder ?? '' }),
    ],
    content: toRichHtml(value),
    editorProps: {
      attributes: {
        class: cn('rich-text min-h-24 px-3 py-2.5 outline-none', contentClassName),
      },
    },
    onUpdate: ({ editor: ed }) => {
      const html = ed.isEmpty ? '' : ed.getHTML();
      lastEmitted.current = html;
      onChange(html);
    },
  });

  // External change (e.g. switching slides) → replace content without echoing.
  useEffect(() => {
    if (editor && value !== lastEmitted.current) {
      lastEmitted.current = value;
      editor.commands.setContent(toRichHtml(value), { emitUpdate: false });
    }
  }, [value, editor]);

  const s = useEditorState({
    editor,
    selector: ({ editor: ed }) =>
      ed
        ? {
            bold: ed.isActive('bold'),
            italic: ed.isActive('italic'),
            underline: ed.isActive('underline'),
            strike: ed.isActive('strike'),
            h1: ed.isActive('heading', { level: 1 }),
            h2: ed.isActive('heading', { level: 2 }),
            h3: ed.isActive('heading', { level: 3 }),
            ul: ed.isActive('bulletList'),
            ol: ed.isActive('orderedList'),
            code: ed.isActive('code'),
            codeBlock: ed.isActive('codeBlock'),
            left: ed.isActive({ textAlign: 'left' }),
            center: ed.isActive({ textAlign: 'center' }),
            right: ed.isActive({ textAlign: 'right' }),
            color: (ed.getAttributes('textStyle').color as string | undefined) ?? '',
            bg: (ed.getAttributes('highlight').color as string | undefined) ?? '',
          }
        : null,
  });

  if (!editor || !s) return null;
  const c = () => editor.chain().focus();

  return (
    <div
      className={cn(
        'rounded-sm border border-dashed border-input bg-[var(--surface2)] focus-within:border-solid focus-within:border-ring',
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-0.5 border-b border-border px-1.5 py-1">
        <Btn icon={Bold} label={t('Bold')} active={s.bold} onClick={() => c().toggleBold().run()} />
        <Btn
          icon={Italic}
          label={t('Italic')}
          active={s.italic}
          onClick={() => c().toggleItalic().run()}
        />
        <Btn
          icon={UnderlineIcon}
          label={t('Underline')}
          active={s.underline}
          onClick={() => c().toggleUnderline().run()}
        />
        <Btn
          icon={Strikethrough}
          label={t('Strikethrough')}
          active={s.strike}
          onClick={() => c().toggleStrike().run()}
        />
        <Sep />
        <Btn
          icon={Heading1}
          label={t('Heading 1')}
          active={s.h1}
          onClick={() => c().toggleHeading({ level: 1 }).run()}
        />
        <Btn
          icon={Heading2}
          label={t('Heading 2')}
          active={s.h2}
          onClick={() => c().toggleHeading({ level: 2 }).run()}
        />
        <Btn
          icon={Heading3}
          label={t('Heading 3')}
          active={s.h3}
          onClick={() => c().toggleHeading({ level: 3 }).run()}
        />
        <Sep />
        <Btn
          icon={List}
          label={t('Bullet list')}
          active={s.ul}
          onClick={() => c().toggleBulletList().run()}
        />
        <Btn
          icon={ListOrdered}
          label={t('Numbered list')}
          active={s.ol}
          onClick={() => c().toggleOrderedList().run()}
        />
        <Btn
          icon={CodeXml}
          label={t('Inline code')}
          active={s.code}
          onClick={() => c().toggleCode().run()}
        />
        <Btn
          icon={Code2}
          label={t('Code block')}
          active={s.codeBlock}
          onClick={() => c().toggleCodeBlock().run()}
        />
        <Sep />
        <Btn
          icon={AlignLeft}
          label={t('Align left')}
          active={s.left}
          onClick={() => c().setTextAlign('left').run()}
        />
        <Btn
          icon={AlignCenter}
          label={t('Align center')}
          active={s.center}
          onClick={() => c().setTextAlign('center').run()}
        />
        <Btn
          icon={AlignRight}
          label={t('Align right')}
          active={s.right}
          onClick={() => c().setTextAlign('right').run()}
        />
        <Sep />
        <ColorBtn
          icon={Palette}
          label={t('Text color')}
          value={s.color}
          onPick={(col) => c().setColor(col).run()}
          onClear={() => c().unsetColor().run()}
        />
        <ColorBtn
          icon={Highlighter}
          label={t('Background color')}
          value={s.bg}
          onPick={(col) => c().setHighlight({ color: col }).run()}
          onClear={() => c().unsetHighlight().run()}
        />
        <Sep />
        <Btn
          icon={RemoveFormatting}
          label={t('Clear formatting')}
          onClick={() => c().clearNodes().unsetAllMarks().run()}
        />
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
