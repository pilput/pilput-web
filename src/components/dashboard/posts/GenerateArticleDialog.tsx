import { useEffect, useId, useRef, useState } from "react";
import { AlertCircle, Crown, Loader2, RotateCcw, Sparkles, Square } from "lucide-react";

import { enhanceDiagram } from "@/components/post/enhance-diagram";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useLocalStorageValue } from "@/hooks/useLocalStorageValue";
import {
  ARTICLE_LENGTHS,
  ARTICLE_TONES,
  MAX_ARTICLE_PROMPT_LENGTH,
  parseGeneratedArticle,
  streamGenerateArticle,
  type ArticleLength,
  type ArticleTone,
} from "@/lib/ai-article";
import { DIAGRAM_LANGUAGE } from "@/lib/diagram";
import { cn } from "cn";
import { ArticleModelPicker } from "./ArticleModelPicker";

/** Remembers the author's last model choice; `""` is the backend default. */
const MODEL_STORAGE_KEY = "pilput:article-model";

const TONE_LABELS: Record<ArticleTone, string> = {
  informative: "Informative",
  professional: "Professional",
  casual: "Casual",
  storytelling: "Storytelling",
};

const LENGTH_LABELS: Record<ArticleLength, { label: string; hint: string }> = {
  short: { label: "Short", hint: "~400 words" },
  medium: { label: "Medium", hint: "~800 words" },
  long: { label: "Long", hint: "~1,500 words" },
};

export interface GeneratedArticle {
  title: string;
  body: string;
}

export type ApplyMode = "replace" | "append";

interface GenerateArticleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Regular users see a "premium feature" notice instead of the generator. */
  locked?: boolean;
  /** Current post title, sent as a working title and used to decide whether to overwrite it. */
  currentTitle: string;
  /** Whether the post already has body content (offers append vs replace). */
  hasContent: boolean;
  onApply: (article: GeneratedArticle, options: { mode: ApplyMode; useTitle: boolean }) => void;
}

type Status = "idle" | "generating" | "done" | "error";

export function GenerateArticleDialog({
  open,
  onOpenChange,
  locked = false,
  currentTitle,
  hasContent,
  onApply,
}: GenerateArticleDialogProps) {
  const promptId = useId();
  const [prompt, setPrompt] = useState("");
  const [tone, setTone] = useState<ArticleTone>("informative");
  const [length, setLength] = useState<ArticleLength>("medium");
  const [model, setModel] = useLocalStorageValue(MODEL_STORAGE_KEY, "");
  const [status, setStatus] = useState<Status>("idle");
  const [output, setOutput] = useState("");
  const [error, setError] = useState("");
  const [useTitle, setUseTitle] = useState(true);
  const controllerRef = useRef<AbortController | null>(null);

  const article = output ? parseGeneratedArticle(output) : null;
  const trimmedPrompt = prompt.trim();
  const canGenerate = trimmedPrompt.length >= 3 && status !== "generating";

  // Stop any in-flight request when the dialog unmounts.
  useEffect(() => () => controllerRef.current?.abort(), []);

  const generate = async () => {
    if (!canGenerate) return;
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setStatus("generating");
    setOutput("");
    setError("");
    setUseTitle(!currentTitle.trim());
    try {
      const html = await streamGenerateArticle(
        { prompt: trimmedPrompt, tone, length, title: currentTitle, model },
        { signal: controller.signal, onChunk: setOutput },
      );
      if (controller.signal.aborted) return;
      setOutput(html);
      setStatus(html.trim() ? "done" : "error");
      if (!html.trim()) setError("The AI returned an empty article. Please try again.");
    } catch (err) {
      if (controller.signal.aborted) {
        // Stopped by the user: keep whatever was written so far.
        setStatus((current) => (current === "generating" ? "done" : current));
        return;
      }
      setStatus("error");
      setError(err instanceof Error ? err.message : "Article generation failed");
    } finally {
      if (controllerRef.current === controller) controllerRef.current = null;
    }
  };

  const stop = () => controllerRef.current?.abort();

  const reset = () => {
    stop();
    setStatus("idle");
    setOutput("");
    setError("");
  };

  const apply = (mode: ApplyMode) => {
    if (!article?.body) return;
    onApply(article, { mode, useTitle: useTitle && Boolean(article.title) });
    reset();
    onOpenChange(false);
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) stop();
    onOpenChange(next);
  };

  const showPreview = status !== "idle" && (output || status === "generating");

  if (locked) {
    return (
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader className="items-center text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Crown className="size-6" aria-hidden />
            </span>
            <DialogTitle className="mt-2 text-lg font-bold">AI drafts are a premium feature</DialogTitle>
            <DialogDescription className="text-pretty">
              Describe an idea and get a full, editable article draft in seconds. We&apos;re opening it up
              to more writers soon.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button onClick={() => handleOpenChange(false)} className="w-full cursor-pointer sm:w-auto">
              Got it
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90vh] grid-rows-[auto_minmax(0,1fr)_auto] sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-bold">
            <span className="flex size-8 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
              <Sparkles className="size-4" aria-hidden />
            </span>
            Generate article with AI
          </DialogTitle>
          <DialogDescription>
            Describe your idea and get a full draft you can edit before publishing.
          </DialogDescription>
        </DialogHeader>

        <div className="-mx-1 min-h-0 overflow-y-auto px-1">
          {status === "idle" ? (
            <div className="space-y-5">
              <div className="space-y-2">
                <label htmlFor={promptId} className="text-sm font-semibold text-foreground">
                  What should the article be about?
                </label>
                <Textarea
                  id={promptId}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                      e.preventDefault();
                      void generate();
                    }
                  }}
                  rows={4}
                  maxLength={MAX_ARTICLE_PROMPT_LENGTH}
                  placeholder="e.g. A beginner's guide to halal investing: what to avoid and how to get started"
                  className="resize-none"
                />
                <p className="flex justify-between text-xs text-muted-foreground">
                  <span>Add key points, audience or angle for a better draft.</span>
                  <span className="tabular-nums">
                    {prompt.length}/{MAX_ARTICLE_PROMPT_LENGTH}
                  </span>
                </p>
              </div>

              <OptionGroup label="Tone">
                {ARTICLE_TONES.map((value) => (
                  <OptionButton key={value} selected={tone === value} onSelect={() => setTone(value)}>
                    {TONE_LABELS[value]}
                  </OptionButton>
                ))}
              </OptionGroup>

              <OptionGroup label="Length">
                {ARTICLE_LENGTHS.map((value) => (
                  <OptionButton key={value} selected={length === value} onSelect={() => setLength(value)}>
                    {LENGTH_LABELS[value].label}
                    <span className="ml-1 text-xs font-normal opacity-70">{LENGTH_LABELS[value].hint}</span>
                  </OptionButton>
                ))}
              </OptionGroup>

              <ArticleModelPicker value={model} onValueChange={setModel} />
            </div>
          ) : (
            <div className="space-y-3">
              <p
                className="flex items-center gap-2 text-sm text-muted-foreground"
                role="status"
                aria-live="polite"
              >
                {status === "generating" && (
                  <>
                    <Loader2 className="size-4 text-primary motion-safe:animate-spin" aria-hidden />
                    Writing your article…
                  </>
                )}
                {status === "done" && (
                  <>
                    <Sparkles className="size-4 text-primary" aria-hidden />
                    Draft ready. Review it, then add it to your post.
                  </>
                )}
              </p>

              {status === "error" && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
                >
                  <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <span>{error}</span>
                </div>
              )}

              {showPreview && (
                <div className="max-h-[50vh] overflow-y-auto rounded-xl border border-border bg-background p-5">
                  {article?.title && (
                    <h2 className="mb-3 text-2xl font-extrabold tracking-tight text-foreground">{article.title}</h2>
                  )}
                  {article?.body ? (
                    <ArticlePreview html={article.body} drawDiagrams={status !== "generating"} />
                  ) : (
                    <div className="space-y-2" aria-hidden>
                      <div className="h-3 w-3/4 animate-pulse rounded bg-muted" />
                      <div className="h-3 w-full animate-pulse rounded bg-muted" />
                      <div className="h-3 w-5/6 animate-pulse rounded bg-muted" />
                    </div>
                  )}
                </div>
              )}

              {status === "done" && article?.title && (
                <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
                  <input
                    type="checkbox"
                    checked={useTitle}
                    onChange={(e) => setUseTitle(e.target.checked)}
                    className="size-4 accent-(--primary)"
                  />
                  Use the generated title
                  {currentTitle.trim() && (
                    <span className="text-muted-foreground">(replaces your current title)</span>
                  )}
                </label>
              )}
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 sm:justify-between">
          {status === "idle" && (
            <>
              <Button variant="ghost" onClick={() => handleOpenChange(false)} className="cursor-pointer">
                Cancel
              </Button>
              <Button onClick={() => void generate()} disabled={!canGenerate} className="cursor-pointer gap-1.5">
                <Sparkles className="size-4" aria-hidden />
                Generate
              </Button>
            </>
          )}
          {status === "generating" && (
            <Button variant="outline" onClick={stop} className="cursor-pointer gap-1.5 sm:ml-auto">
              <Square className="size-3.5 fill-current" aria-hidden />
              Stop
            </Button>
          )}
          {(status === "done" || status === "error") && (
            <>
              <div className="flex gap-2">
                <Button variant="ghost" onClick={reset} className="cursor-pointer">
                  Edit prompt
                </Button>
                <Button variant="outline" onClick={() => void generate()} className="cursor-pointer gap-1.5">
                  <RotateCcw className="size-4" aria-hidden />
                  Regenerate
                </Button>
              </div>
              {status === "done" && article?.body && (
                <div className="flex gap-2">
                  {hasContent ? (
                    <>
                      <Button variant="outline" onClick={() => apply("append")} className="cursor-pointer">
                        Append to post
                      </Button>
                      <Button onClick={() => apply("replace")} className="cursor-pointer">
                        Replace content
                      </Button>
                    </>
                  ) : (
                    <Button onClick={() => apply("replace")} className="cursor-pointer">
                      Use this draft
                    </Button>
                  )}
                </div>
              )}
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** `html` must already be sanitized (see `parseGeneratedArticle`). */
function ArticlePreview({ html, drawDiagrams }: { html: string; drawDiagrams: boolean }) {
  const ref = useRef<HTMLDivElement>(null);

  // Wait for the full article: redrawing on every streamed chunk would flicker.
  useEffect(() => {
    const container = ref.current;
    if (!container || !drawDiagrams) return;

    const cleanups = Array.from(
      container.querySelectorAll<HTMLElement>(`pre > code.language-${DIAGRAM_LANGUAGE}`),
      (code) => enhanceDiagram(code.parentElement as HTMLPreElement, code.textContent ?? ""),
    );
    return () => cleanups.forEach((cleanup) => cleanup());
  }, [html, drawDiagrams]);

  return (
    <div
      ref={ref}
      className="prose prose-sm max-w-none dark:prose-invert"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

function OptionGroup({ label, children }: { label: string; children: React.ReactNode }) {
  const id = useId();
  return (
    <div className="space-y-2">
      <p id={id} className="text-sm font-semibold text-foreground">
        {label}
      </p>
      <div role="radiogroup" aria-labelledby={id} className="flex flex-wrap gap-2">
        {children}
      </div>
    </div>
  );
}

function OptionButton({
  selected,
  onSelect,
  children,
}: {
  selected: boolean;
  onSelect: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        "inline-flex h-9 cursor-pointer items-center rounded-full border px-3.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        selected
          ? "border-primary/40 bg-primary/10 text-primary"
          : "border-border bg-background text-muted-foreground hover:border-primary/30 hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}
