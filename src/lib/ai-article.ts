import { getToken } from "@/utils/Auth";
import { apiClient } from "@/utils/fetch";
import { Config } from "@/utils/getConfig";
import { sanitizeHtml } from "@/utils/sanitize";

/**
 * Client for `POST /api/ai/generate-article` (axum, echo and fiber backends).
 *
 * The endpoint streams Server-Sent Events in the same frame format as AI chat:
 *   data: {"type": "ai_chunk",    "data": "<html delta>"}
 *   data: {"type": "ai_complete", "data": {"content": "<full html>", "model": "…"}}
 *   data: {"type": "error",       "data": "<message>"}
 *   data: [DONE]
 * When AI is not configured it answers 503 with the usual JSON error envelope; an
 * unknown `model` is a 400. `GET /api/ai/models` lists the models to pick from.
 * The generated article is HTML whose first <h1> is the title.
 */

export const ARTICLE_TONES = ["informative", "professional", "casual", "storytelling"] as const;
export const ARTICLE_LENGTHS = ["short", "medium", "long"] as const;
export type ArticleTone = (typeof ARTICLE_TONES)[number];
export type ArticleLength = (typeof ARTICLE_LENGTHS)[number];

export const MAX_ARTICLE_PROMPT_LENGTH = 2000;

export interface GenerateArticleRequest {
  prompt: string;
  tone: ArticleTone;
  length: ArticleLength;
  /** Current post title, used as a working title when present. */
  title?: string;
  /** OpenRouter model id; omitted means the backend's default model. */
  model?: string;
}

/** One entry of `GET /api/ai/models`. Prices are USD per token, as strings. */
export interface AiModel {
  id: string;
  name: string;
  context_length: number | null;
  pricing: { prompt: string; completion: string };
  is_free: boolean;
}

export interface AiModelList {
  default_model: string;
  models: AiModel[];
}

/** Text-output OpenRouter models available for article generation (super admins only). */
export async function fetchArticleModels(): Promise<AiModelList> {
  const { data } = await apiClient.get<{ data?: AiModelList }>("/api/ai/models", {
    headers: { Authorization: `Bearer ${getToken() ?? ""}` },
  });
  return {
    default_model: data.data?.default_model ?? "",
    models: data.data?.models ?? [],
  };
}

/**
 * "$2.50 / $10.00 per 1M tokens" (input / output), "Free", or "Price varies" for
 * routers such as `openrouter/auto`, which OpenRouter prices as "-1".
 */
export function formatModelPrice(model: AiModel): string {
  if (model.is_free) return "Free";
  const prompt = Number(model.pricing.prompt);
  const completion = Number(model.pricing.completion);
  if (!(prompt >= 0 && completion >= 0)) return "Price varies";
  const perMillion = (perToken: number) => `$${(perToken * 1_000_000).toFixed(2)}`;
  return `${perMillion(prompt)} / ${perMillion(completion)} per 1M tokens`;
}

/** A generation can take a while for long articles; give up after this. */
const GENERATE_TIMEOUT_MS = 180_000;

export async function streamGenerateArticle(
  request: GenerateArticleRequest,
  options: { signal?: AbortSignal; onChunk: (fullText: string) => void },
): Promise<string> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  options.signal?.addEventListener("abort", abort);
  const timeoutId = setTimeout(abort, GENERATE_TIMEOUT_MS);

  const body = JSON.stringify({
    prompt: request.prompt,
    tone: request.tone,
    length: request.length,
    ...(request.title?.trim() ? { title: request.title.trim() } : {}),
    ...(request.model ? { model: request.model } : {}),
  });
  const send = (token?: string | null) =>
    fetch(`${Config.apibaseurl}/api/ai/generate-article`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream",
        Authorization: `Bearer ${token ?? getToken() ?? ""}`,
      },
      body,
      signal: controller.signal,
    });

  try {
    let response = await send();
    // Raw fetch bypasses apiClient's refresh, so retry once with a fresh token.
    if (response.status === 401) {
      const fresh = await apiClient.refreshAccessToken();
      if (fresh) response = await send(fresh);
    }
    if (!response.ok) {
      throw new Error(await errorMessageFrom(response));
    }
    const reader = response.body?.getReader();
    if (!reader) throw new Error("The server did not return a stream");

    const decoder = new TextDecoder();
    let buffer = "";
    let text = "";
    let completed: string | null = null;

    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const raw of lines) {
        const line = raw.trim();
        if (!line.startsWith("data:")) continue;
        const data = line.slice(5).trim();
        if (data === "[DONE]") return completed ?? text;

        const frame = parseJson(data);
        const type = frame && typeof frame === "object" ? (frame as { type?: unknown }).type : undefined;
        const payload = frame && typeof frame === "object" ? (frame as { data?: unknown }).data : undefined;
        if (type === "error") {
          throw new Error(stringField(payload, "message") || "Article generation failed");
        }
        if (type === "ai_complete") {
          completed = stringField(payload, "content") ?? text;
          options.onChunk(completed);
        } else if (type === "ai_chunk") {
          const delta = stringField(payload, "content");
          if (delta) {
            text += delta;
            options.onChunk(text);
          }
        }
      }
    }
    return completed ?? text;
  } finally {
    clearTimeout(timeoutId);
    options.signal?.removeEventListener("abort", abort);
  }
}

/** Splits the model's HTML into a title (first <h1>) and a sanitized body. */
export function parseGeneratedArticle(html: string): { title: string; body: string } {
  const cleaned = html
    .trim()
    .replace(/^```(?:html)?\s*/i, "")
    .replace(/```\s*$/, "")
    .trim();
  let title = "";
  const body = cleaned.replace(/<h1[^>]*>([\s\S]*?)<\/h1>/i, (_, inner: string) => {
    title = inner.replace(/<[^>]+>/g, "").trim();
    return "";
  });
  return { title: decodeEntities(title), body: sanitizeHtml(escapeDiagramSource(body.trim())) };
}

/**
 * Models sometimes leave `<` unescaped in Mermaid source (`<br/>`,
 * `<<interface>>`), which would be parsed as HTML tags and lost.
 */
function escapeDiagramSource(html: string): string {
  return html.replace(
    /(<code[^>]*\blanguage-mermaid\b[^>]*>)([\s\S]*?)(<\/code>)/gi,
    (_, open: string, source: string, close: string) =>
      open + source.replace(/</g, "&lt;") + close,
  );
}

function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function parseJson(data: string): unknown {
  try {
    return JSON.parse(data);
  } catch {
    return data;
  }
}

function stringField(payload: unknown, key: string): string | undefined {
  if (typeof payload === "string") return payload;
  if (payload && typeof payload === "object") {
    const value = (payload as Record<string, unknown>)[key];
    if (typeof value === "string") return value;
  }
  return undefined;
}

async function errorMessageFrom(response: Response): Promise<string> {
  if (response.status === 403) return "AI drafts are a premium feature.";
  try {
    const json = (await response.json()) as { message?: string; error?: string };
    if (json.message) return json.message;
    if (json.error) return json.error;
  } catch {
    // not JSON
  }
  if (response.status === 429) return "Too many requests. Please wait a moment and try again.";
  return `Article generation failed (HTTP ${response.status})`;
}
