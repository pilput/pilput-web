import { useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  ArrowLeft,
  FileText,
  Hash,
  ImagePlus,
  Link as LinkIcon,
  Loader2,
  Save,
  Send,
  Settings2,
  Crown,
  Sparkles,
  Upload,
  X,
} from "lucide-react";

import dynamic from "next/dynamic";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CalendarIcon, ClockIcon } from "@/components/icons/TimeIcons";
import contentStyles from "@/components/post/post-content.module.scss";
import { getUrlImage } from "@/utils/getImage";
import { authStore } from "@/stores/userStore";
import { GenerateArticleDialog, type ApplyMode, type GeneratedArticle } from "./GenerateArticleDialog";
import { cn } from "cn";

const MyEditor = dynamic(() => import("@/components/post/Editor"), {
  ssr: false,
  loading: () => (
    <div className="flex h-72 w-full items-center justify-center rounded-lg border border-dashed border-border bg-muted/40">
      <div className="flex flex-col items-center gap-2 text-muted-foreground">
        <FileText className="size-6" aria-hidden />
        <span className="text-sm">Loading editor…</span>
      </div>
    </div>
  ),
});

export const MAX_TITLE_LENGTH = 150;
export const MAX_SLUG_LENGTH = 200;
const MAX_TAGS = 5;

export interface PostEditorShellProps {
  mode: "create" | "edit";
  post: {
    title: string;
    body: string;
    slug: string;
    photo_url: string;
    tags?: string[];
  };
  published: boolean;
  author: { username: string; name: string; image: string };
  /** Optional date shown in the preview header (create mode shows today). */
  dateLabel?: string;
  errorTitle: string;
  errorImage: string;
  isUploading: boolean;
  isSaving: boolean;
  onTitleChange: (title: string) => void;
  onSlugChange: (slug: string) => void;
  onBodyChange: (body: string) => void;
  onUploadFile: (file: File) => void;
  onRemoveImage: () => void;
  /** Returns true when the tag was added (the input is then cleared). */
  onAddTag: (name: string) => boolean;
  onRemoveTag: (index: number) => void;
  onSave: (published: boolean) => void;
}

const fieldRing =
  "focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 transition-[color,box-shadow]";

export function PostEditorShell({
  mode,
  post,
  published,
  author,
  dateLabel,
  errorTitle,
  errorImage,
  isUploading,
  isSaving,
  onTitleChange,
  onSlugChange,
  onBodyChange,
  onUploadFile,
  onRemoveImage,
  onAddTag,
  onRemoveTag,
  onSave,
}: PostEditorShellProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [tagInput, setTagInput] = useState("");
  const [generateOpen, setGenerateOpen] = useState(false);
  // AI drafts are rolling out to super admins first; everyone else sees it as premium.
  const canGenerate = authStore((state) => Boolean(state.data.is_super_admin));
  // The editor only reads `content` on mount, so bump this to load generated text.
  const [editorKey, setEditorKey] = useState(0);
  const tags = post.tags ?? [];
  const hasBody = Boolean(post.body.trim()) && post.body !== "<p></p>";

  const applyGenerated = (article: GeneratedArticle, options: { mode: ApplyMode; useTitle: boolean }) => {
    onBodyChange(options.mode === "append" && hasBody ? `${post.body}${article.body}` : article.body);
    if (options.useTitle) onTitleChange(article.title.slice(0, MAX_TITLE_LENGTH));
    setEditorKey((key) => key + 1);
    toast.success("AI draft added. Review and edit it before publishing.");
  };

  const openFilePicker = () => fileInputRef.current?.click();

  const handleDragOver = (e: DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please drop an image file");
      return;
    }
    onUploadFile(file);
  };

  const handleTagKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && tagInput.trim()) {
      e.preventDefault();
      if (onAddTag(tagInput)) setTagInput("");
    }
  };

  const statusLabel = published ? "Published" : "Draft";
  const primaryLabel = mode === "edit" && published ? "Update" : "Publish";
  const draftLabel = mode === "edit" && published ? "Revert to draft" : "Save draft";

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <h1 className="sr-only">{mode === "create" ? "New post" : "Edit post"}</h1>

      {/* Sticky action bar */}
      <div className="sticky top-16 z-20 flex items-center justify-between gap-3 rounded-xl border border-border bg-background/95 px-2 py-2 shadow-xs backdrop-blur supports-[backdrop-filter]:bg-background/80 sm:px-3">
        <div className="flex min-w-0 items-center gap-2">
          <Button
            variant="ghost"
            nativeButton={false}
            className="h-10 cursor-pointer px-2.5 text-muted-foreground hover:text-foreground"
            render={
              <Link href="/dashboard/posts">
                <ArrowLeft className="size-4" aria-hidden />
                <span className="hidden sm:inline">Posts</span>
                <span className="sr-only sm:hidden">Back to posts</span>
              </Link>
            }
          />
          <span className="h-5 w-px bg-border" aria-hidden />
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
              published
                ? "bg-primary/10 text-primary"
                : "bg-amber-500/10 text-amber-800 dark:text-amber-300",
            )}
          >
            <span
              className={cn("size-1.5 rounded-full", published ? "bg-primary" : "bg-amber-500")}
              aria-hidden
            />
            {statusLabel}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Button
            variant="outline"
            onClick={() => setGenerateOpen(true)}
            disabled={isSaving}
            className="h-10 cursor-pointer gap-1.5 border-primary/30 text-primary hover:bg-primary/5 hover:text-primary"
          >
            <Sparkles className="size-4" aria-hidden />
            <span className="hidden md:inline">Generate with AI</span>
            <span className="sr-only md:hidden">Generate with AI</span>
            {!canGenerate && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-1.5 py-0.5 text-xs font-bold uppercase tracking-wide text-amber-700 dark:text-amber-300">
                <Crown className="size-3" aria-hidden />
                <span className="hidden sm:inline">Premium</span>
              </span>
            )}
          </Button>
          <Button
            variant="outline"
            onClick={() => onSave(false)}
            disabled={isSaving || isUploading}
            className="h-10 cursor-pointer gap-1.5"
          >
            {isSaving ? (
              <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden />
            ) : (
              <Save className="size-4" aria-hidden />
            )}
            <span className="hidden sm:inline">{draftLabel}</span>
            <span className="sm:hidden">Draft</span>
          </Button>
          <Button
            onClick={() => onSave(true)}
            disabled={isSaving || isUploading}
            className="h-10 cursor-pointer gap-1.5"
          >
            {isSaving ? (
              <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden />
            ) : (
              <Send className="size-4" aria-hidden />
            )}
            {primaryLabel}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        {/* Writing canvas */}
        <article className="mx-auto w-full min-w-0 max-w-[52rem]">
          <header className={contentStyles.postHeader}>
            <nav className={contentStyles.breadcrumb} aria-label="Post location">
              <span className={contentStyles.breadcrumbLink}>@{author.username}</span>
              <span className={contentStyles.breadcrumbSep} aria-hidden>
                /
              </span>
              <span className={contentStyles.breadcrumbCurrent}>{post.title || "Untitled post"}</span>
            </nav>

            <textarea
              id="post-title"
              aria-label="Post title"
              aria-invalid={errorTitle ? true : undefined}
              aria-describedby="post-title-hint"
              onChange={(e) => {
                onTitleChange(e.target.value);
                e.target.style.height = "auto";
                e.target.style.height = `${e.target.scrollHeight}px`;
              }}
              ref={(el) => {
                if (el) {
                  el.style.height = "auto";
                  el.style.height = `${el.scrollHeight}px`;
                }
              }}
              className="mb-1 w-full resize-none rounded-md border-none bg-transparent text-3xl font-extrabold leading-tight tracking-tight text-foreground outline-none placeholder:text-muted-foreground dark:placeholder:text-muted-foreground/70 focus-visible:ring-3 focus-visible:ring-ring/50 sm:text-4xl md:text-5xl"
              value={post.title}
              placeholder="Enter your title…"
              maxLength={MAX_TITLE_LENGTH}
              rows={1}
            />
            <div
              id="post-title-hint"
              className="mb-4 flex items-center justify-between gap-3 text-xs"
            >
              <span className={errorTitle ? "text-destructive" : "text-transparent"} role={errorTitle ? "alert" : undefined}>
                {errorTitle || " "}
              </span>
              <span className="tabular-nums text-muted-foreground">
                {post.title.length}/{MAX_TITLE_LENGTH}
              </span>
            </div>

            <div className={contentStyles.postDateStrip}>
              {dateLabel && (
                <>
                  <span className={contentStyles.postDateItem}>
                    <CalendarIcon className="h-3.5 w-3.5" aria-hidden />
                    {dateLabel}
                  </span>
                  <span className={contentStyles.postDateDot} aria-hidden>
                    ·
                  </span>
                </>
              )}
              <span className={contentStyles.postDateItem}>
                <ClockIcon className="h-3.5 w-3.5" aria-hidden />
                {statusLabel}
              </span>
            </div>

            <div className={contentStyles.postMeta}>
              <div className={contentStyles.authorSection}>
                <Avatar className="h-11 w-11 shrink-0 ring-2 ring-border">
                  <AvatarImage src={author.image} alt={`@${author.username}`} />
                  <AvatarFallback className="bg-muted text-sm font-semibold text-muted-foreground">
                    {author.username ? author.username[0].toUpperCase() : "U"}
                  </AvatarFallback>
                </Avatar>
                <div className={contentStyles.authorInfo}>
                  <span className={contentStyles.authorName}>{author.name}</span>
                  <span className={contentStyles.authorUsername}>@{author.username}</span>
                </div>
              </div>
            </div>
          </header>

          {/* Cover image. The file input lives outside both branches so "Change" works too. */}
          <input
            ref={fileInputRef}
            type="file"
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onUploadFile(file);
              e.target.value = "";
            }}
            accept="image/*"
          />
          {post.photo_url ? (
            <figure
              className="relative mb-6 mt-4 aspect-video w-full overflow-hidden rounded-xl border border-border"
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              aria-busy={isUploading}
            >
              <img
                src={getUrlImage(post.photo_url)}
                alt="Post cover"
                className="absolute inset-0 h-full w-full object-cover"
                fetchPriority="high"
                decoding="async"
              />
              {(isDragging || isUploading) && (
                <div className="absolute inset-0 flex items-center justify-center bg-background/80 text-sm font-medium text-foreground">
                  {isUploading ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden />
                      Uploading…
                    </span>
                  ) : (
                    "Drop to replace cover"
                  )}
                </div>
              )}
              <div className="absolute bottom-3 right-3 flex gap-2">
                <Button
                  variant="secondary"
                  onClick={openFilePicker}
                  disabled={isUploading}
                  className="h-10 cursor-pointer border border-border bg-background/95 text-foreground shadow-sm hover:bg-background"
                >
                  <ImagePlus className="size-4" aria-hidden />
                  Change
                </Button>
                <Button
                  variant="destructive"
                  onClick={onRemoveImage}
                  disabled={isUploading}
                  className="h-10 cursor-pointer shadow-sm"
                >
                  <X className="size-4" aria-hidden />
                  Remove
                </Button>
              </div>
            </figure>
          ) : (
            <button
              type="button"
              onClick={openFilePicker}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              disabled={isUploading}
              aria-busy={isUploading}
              className={cn(
                "group mb-6 mt-4 flex h-44 w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 text-center transition-colors duration-200 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-wait",
                isDragging
                  ? "border-primary bg-primary/5"
                  : "border-border bg-muted/30 hover:border-primary/50 hover:bg-primary/5",
              )}
            >
              {isUploading ? (
                <Loader2 className="size-7 text-primary motion-safe:animate-spin" aria-hidden />
              ) : (
                <Upload
                  className="size-7 text-muted-foreground transition-colors group-hover:text-primary"
                  aria-hidden
                />
              )}
              <span className="text-sm font-semibold text-foreground">
                {isUploading ? "Uploading cover…" : isDragging ? "Drop image to upload" : "Add a cover image"}
              </span>
              <span className="text-xs text-muted-foreground">
                Drag and drop or click to upload · PNG or JPG, up to 1MB
              </span>
            </button>
          )}

          {errorImage && (
            <p role="alert" className="-mt-3 mb-4 text-sm text-destructive">
              {errorImage}
            </p>
          )}

          {!hasBody && canGenerate && (
            <div className="mt-4 flex flex-col items-start gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                  <Sparkles className="size-4" aria-hidden />
                </span>
                <div>
                  <p className="text-sm font-semibold text-foreground">Staring at a blank page?</p>
                  <p className="text-sm text-muted-foreground">Describe your idea and let AI write a first draft.</p>
                </div>
              </div>
              <Button onClick={() => setGenerateOpen(true)} className="h-9 shrink-0 cursor-pointer gap-1.5">
                <Sparkles className="size-4" aria-hidden />
                Generate draft
              </Button>
            </div>
          )}

          <div className="mt-4">
            <MyEditor
              key={editorKey}
              content={post.body}
              onchange={onBodyChange}
              placeholder="Start writing your post…"
              isInline={true}
            />
          </div>

          {tags.length > 0 && (
            <div className={contentStyles.tagsSection}>
              <p className={contentStyles.tagsSectionLabel}>Tagged in</p>
              <div className="flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <span key={tag} className={contentStyles.tagLink}>
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}
        </article>

        {/* Settings sidebar */}
        <aside className="flex flex-col gap-4 lg:sticky lg:top-36" aria-label="Post settings">
          <Card className="gap-0 rounded-xl py-0">
            <CardHeader className="border-b border-border py-4">
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <LinkIcon className="size-4 text-muted-foreground" aria-hidden />
                URL slug
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 py-4">
              <label htmlFor="post-slug" className="sr-only">
                URL slug
              </label>
              <div className={cn("flex h-10 items-center overflow-hidden rounded-md border border-input bg-background", fieldRing)}>
                <span className="max-w-[45%] shrink-0 truncate border-r border-border bg-muted px-2.5 py-2.5 text-xs text-muted-foreground">
                  /{author.username}/
                </span>
                <input
                  id="post-slug"
                  value={post.slug}
                  onChange={(e) => onSlugChange(e.target.value)}
                  className="h-full min-w-0 flex-1 bg-transparent px-2.5 text-sm text-foreground outline-none placeholder:text-muted-foreground"
                  placeholder="your-post-title"
                  maxLength={MAX_SLUG_LENGTH}
                  aria-describedby="post-slug-hint"
                />
              </div>
              <p id="post-slug-hint" className="text-xs text-muted-foreground">
                The permalink of your post. Generated from the title.
              </p>
            </CardContent>
          </Card>

          <Card className="gap-0 rounded-xl py-0">
            <CardHeader className="border-b border-border py-4">
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <Hash className="size-4 text-muted-foreground" aria-hidden />
                Tags
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 py-4">
              <div
                className={cn(
                  "flex min-h-10 flex-wrap items-center gap-1.5 rounded-md border border-input bg-background px-2 py-1.5",
                  fieldRing,
                )}
              >
                {tags.map((tag, index) => (
                  <span
                    key={`${tag}-${index}`}
                    className="inline-flex items-center gap-1 rounded-md bg-primary/10 py-0.5 pl-2 pr-0.5 text-xs font-medium text-primary"
                  >
                    {tag}
                    <button
                      type="button"
                      aria-label={`Remove tag ${tag}`}
                      onClick={() => onRemoveTag(index)}
                      className="grid size-6 cursor-pointer place-items-center rounded transition-colors hover:bg-primary/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                    >
                      <X className="size-3" aria-hidden />
                    </button>
                  </span>
                ))}
                <label htmlFor="post-tag-input" className="sr-only">
                  Add tag
                </label>
                <input
                  id="post-tag-input"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={handleTagKeyDown}
                  disabled={tags.length >= MAX_TAGS}
                  className="h-7 min-w-24 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
                  placeholder={tags.length >= MAX_TAGS ? "Tag limit reached" : "Add tag…"}
                  aria-describedby="post-tag-hint"
                />
              </div>
              <p id="post-tag-hint" className="flex justify-between text-xs text-muted-foreground">
                <span>Press Enter to add a tag</span>
                <span className="tabular-nums">
                  {tags.length}/{MAX_TAGS}
                </span>
              </p>
            </CardContent>
          </Card>

          <Card className="gap-0 rounded-xl py-0">
            <CardHeader className="border-b border-border py-4">
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <Settings2 className="size-4 text-muted-foreground" aria-hidden />
                Status
              </CardTitle>
            </CardHeader>
            <CardContent className="py-2">
              <dl className="divide-y divide-border text-sm">
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-muted-foreground">Status</dt>
                  <dd
                    className={cn(
                      "font-semibold",
                      published ? "text-primary" : "text-amber-800 dark:text-amber-300",
                    )}
                  >
                    {statusLabel}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-muted-foreground">Visibility</dt>
                  <dd className="font-medium text-foreground">{published ? "Public" : "Only you"}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>
        </aside>
      </div>

      <GenerateArticleDialog
        open={generateOpen}
        onOpenChange={setGenerateOpen}
        locked={!canGenerate}
        currentTitle={post.title}
        hasContent={hasBody}
        onApply={applyGenerated}
      />
    </div>
  );
}

export function PostEditorSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6" aria-busy aria-label="Loading post">
      <Skeleton className="h-14 w-full rounded-xl" />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="mx-auto w-full max-w-[52rem] space-y-4">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-12 w-4/5" />
          <Skeleton className="h-11 w-56" />
          <Skeleton className="aspect-video w-full rounded-xl" />
          <Skeleton className="h-72 w-full rounded-lg" />
        </div>
        <div className="space-y-4">
          <Skeleton className="h-36 rounded-xl" />
          <Skeleton className="h-36 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
        </div>
      </div>
    </div>
  );
}
