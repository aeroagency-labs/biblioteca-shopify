"use client";

import { useEffect, useImperativeHandle, useMemo, useRef } from "react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import {
  Bold,
  Italic,
  List,
  ListOrdered,
  Quote,
  Image as ImageIcon,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

/**
 * Editor Tiptap unificado — duas modalidades:
 * - editable (default): cliente/admin escrevem; toolbar visível; image upload
 * - readOnly: render JSON Tiptap com prose styling consistente
 *
 * Conteúdo guardado como JSON serializado (string) em Convex.
 * Imagens via Convex File Storage — `generateUploadUrl` → POST → src absoluto.
 */

type Json = Record<string, unknown> | null;

function parseContent(value: string | null | undefined): Json {
  if (!value) return null;
  try {
    return JSON.parse(value) as Json;
  } catch {
    // legado / fallback para texto plano
    return {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: value }],
        },
      ],
    };
  }
}

function commonExtensions(placeholder?: string) {
  return [
    StarterKit.configure({
      heading: { levels: [2, 3] },
    }),
    Image.configure({ inline: false, allowBase64: false }),
    Placeholder.configure({
      placeholder: placeholder ?? "Escreve aqui…",
      showOnlyWhenEditable: true,
    }),
  ];
}

const PROSE_CLASSES = cn(
  "prose-editor max-w-none text-foreground/90 leading-relaxed",
  "[&_p]:my-2 [&_p]:leading-relaxed",
  "[&_h2]:font-display [&_h2]:uppercase [&_h2]:tracking-tight [&_h2]:text-2xl [&_h2]:mt-4",
  "[&_h3]:font-display [&_h3]:uppercase [&_h3]:tracking-tight [&_h3]:text-lg [&_h3]:mt-3",
  "[&_ul]:list-disc [&_ul]:ml-5 [&_ol]:list-decimal [&_ol]:ml-5",
  "[&_li]:my-1",
  "[&_blockquote]:border-l-4 [&_blockquote]:border-ink/30 [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-foreground/70",
  "[&_strong]:font-semibold",
  "[&_a]:underline [&_a]:underline-offset-2",
  "[&_img]:my-3 [&_img]:rounded-md [&_img]:border-2 [&_img]:border-ink/15 [&_img]:max-w-full [&_img]:h-auto",
  "[&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-[0.9em]",
  "[&_p.is-editor-empty:first-child]:before:content-[attr(data-placeholder)]",
  "[&_p.is-editor-empty:first-child]:before:text-muted-foreground/60",
  "[&_p.is-editor-empty:first-child]:before:float-left",
  "[&_p.is-editor-empty:first-child]:before:pointer-events-none",
  "[&_p.is-editor-empty:first-child]:before:h-0",
);

export function TiptapReadOnly({
  content,
  className,
}: {
  content: string;
  className?: string;
}) {
  const json = useMemo(() => parseContent(content), [content]);
  const editor = useEditor({
    editable: false,
    extensions: commonExtensions(),
    content: json,
    immediatelyRender: false,
  });

  useEffect(() => {
    if (!editor) return;
    editor.commands.setContent(json ?? "");
  }, [editor, json]);

  if (!editor) return null;
  return (
    <EditorContent
      editor={editor}
      className={cn(PROSE_CLASSES, className)}
    />
  );
}

type AttachmentMeta = {
  storageId: string;
  filename: string;
  contentType: string;
  size: number;
};

export type TiptapEditableHandle = {
  /** Devolve o JSON serializado actual do editor + anexos pendentes para submit. */
  flush: () => { content: string; attachments: AttachmentMeta[] } | null;
  /** Limpa conteúdo e anexos. */
  reset: () => void;
};

export function TiptapEditor({
  placeholder,
  initialContent,
  onChange,
  handleRef,
  minHeight = 140,
}: {
  placeholder?: string;
  initialContent?: string;
  onChange?: (jsonString: string) => void;
  handleRef?: React.RefObject<TiptapEditableHandle | null>;
  minHeight?: number;
}) {
  const generateUploadUrl = useMutation(api.questions.generateUploadUrl);
  const attachmentsRef = useRef<AttachmentMeta[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const editor = useEditor({
    extensions: commonExtensions(placeholder),
    content: parseContent(initialContent ?? null),
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: cn(
          "outline-none focus:outline-none px-4 py-3",
          "min-h-[var(--tiptap-min)]",
        ),
        style: `--tiptap-min: ${minHeight}px;`,
      },
    },
    onUpdate: ({ editor: ed }) => {
      onChange?.(JSON.stringify(ed.getJSON()));
    },
  });

  useImperativeHandle(
    handleRef,
    () => ({
      flush: () => {
        if (!editor) return null;
        const json = editor.getJSON();
        return {
          content: JSON.stringify(json),
          attachments: [...attachmentsRef.current],
        };
      },
      reset: () => {
        attachmentsRef.current = [];
        editor?.commands.clearContent();
      },
    }),
    [editor],
  );

  async function handleImageUpload(file: File) {
    if (!editor) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Só aceita imagens");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Imagem demasiado grande (max 10MB)");
      return;
    }

    const id = toast.loading("A enviar imagem…");
    try {
      const uploadUrl = await generateUploadUrl();
      const res = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": file.type },
        body: file,
      });
      if (!res.ok) throw new Error("Upload falhou");
      const { storageId } = (await res.json()) as { storageId: string };

      // URL temporário só para o preview no editor; a versão final é resolvida
      // server-side ao listar attachments.
      const previewUrl = URL.createObjectURL(file);
      editor.chain().focus().setImage({ src: previewUrl, alt: file.name }).run();

      attachmentsRef.current.push({
        storageId,
        filename: file.name,
        contentType: file.type,
        size: file.size,
      });

      toast.success("Imagem anexada", { id });
    } catch (e) {
      console.error(e);
      toast.error("Falha no upload", { id });
    }
  }

  return (
    <div className="rounded-md border-2 border-ink/15 bg-card">
      <Toolbar
        editor={editor}
        onPickImage={() => fileInputRef.current?.click()}
      />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void handleImageUpload(file);
        }}
      />
      <EditorContent editor={editor} className={PROSE_CLASSES} />
    </div>
  );
}

function Toolbar({
  editor,
  onPickImage,
}: {
  editor: Editor | null;
  onPickImage: () => void;
}) {
  const Btn = ({
    onClick,
    active,
    title,
    disabled,
    children,
  }: {
    onClick: () => void;
    active?: boolean;
    title: string;
    disabled?: boolean;
    children: React.ReactNode;
  }) => (
    <button
      type="button"
      onClick={onClick}
      title={title}
      disabled={disabled || !editor}
      className={cn(
        "inline-flex size-8 items-center justify-center rounded transition",
        "hover:bg-foreground hover:text-background disabled:opacity-30 disabled:hover:bg-transparent",
        active && "bg-foreground text-background",
      )}
    >
      {children}
    </button>
  );

  return (
    <div className="flex flex-wrap items-center gap-0.5 border-b-2 border-ink/10 bg-muted/30 px-2 py-1.5">
      <Btn
        title="Negrito"
        active={editor?.isActive("bold")}
        onClick={() => editor?.chain().focus().toggleBold().run()}
      >
        <Bold className="size-4" />
      </Btn>
      <Btn
        title="Itálico"
        active={editor?.isActive("italic")}
        onClick={() => editor?.chain().focus().toggleItalic().run()}
      >
        <Italic className="size-4" />
      </Btn>
      <span className="mx-1 h-5 w-px bg-ink/15" />
      <Btn
        title="Lista"
        active={editor?.isActive("bulletList")}
        onClick={() => editor?.chain().focus().toggleBulletList().run()}
      >
        <List className="size-4" />
      </Btn>
      <Btn
        title="Lista numerada"
        active={editor?.isActive("orderedList")}
        onClick={() => editor?.chain().focus().toggleOrderedList().run()}
      >
        <ListOrdered className="size-4" />
      </Btn>
      <Btn
        title="Citação"
        active={editor?.isActive("blockquote")}
        onClick={() => editor?.chain().focus().toggleBlockquote().run()}
      >
        <Quote className="size-4" />
      </Btn>
      <span className="mx-1 h-5 w-px bg-ink/15" />
      <Btn title="Adicionar imagem" onClick={onPickImage}>
        <ImageIcon className="size-4" />
      </Btn>

      {!editor && (
        <div className="ml-auto pr-2 text-xs text-muted-foreground">
          <Loader2 className="size-3 animate-spin inline mr-1" /> a carregar…
        </div>
      )}
    </div>
  );
}
