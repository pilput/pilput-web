import type { MountOptions, Mounted } from "pele/lazy";

/**
 * Diagrams are stored as plain Mermaid source in
 * `<pre><code class="language-mermaid">` and rendered in the browser. This is
 * the only module that talks to the rendering engine (Pele), so it can be
 * swapped without migrating any content.
 */
export const DIAGRAM_LANGUAGE = "mermaid";

export function isDiagramLanguage(language?: string | null): boolean {
  return language?.toLowerCase() === DIAGRAM_LANGUAGE;
}

// Diagram source is untrusted: never let authors supply these options.
const RENDER_OPTIONS: MountOptions = {
  // Remote images would let an author track readers.
  images: false,
  linkRel: "noopener noreferrer nofollow ugc",
  limit: 20_000,
  maxEdges: 500,
};

/**
 * - `rendered`: the diagram is on screen
 * - `invalid`: the source can't be drawn; the engine shows the error in the container
 * - `unavailable`: the engine failed to load
 * - `stale`: superseded by a newer `render()` or `clear()`
 */
export type DiagramStatus = "rendered" | "invalid" | "unavailable" | "stale";

export interface DiagramView {
  render(source: string): Promise<DiagramStatus>;
  /** Remove the current diagram; the view can render again afterwards. */
  clear(): void;
}

/** Renders diagrams into `container`, which must be attached so it can be measured. */
export function createDiagramView(
  container: HTMLElement,
  { links = true }: { links?: boolean } = {}
): DiagramView {
  const options: MountOptions = { ...RENDER_OPTIONS, links };
  let mounted: Mounted | undefined;
  let latestRequest = 0;

  return {
    async render(source) {
      const request = ++latestRequest;

      try {
        // Loaded on demand so pages without diagrams never download the engine.
        const pele = await import("pele/lazy");
        let type: ReturnType<typeof pele.detectType> = null;
        try {
          type = pele.detectType(source);
        } catch {
          // Malformed frontmatter: let mount()/update() report it.
        }
        await pele.load(type);

        if (request !== latestRequest) return "stale";

        if (mounted) {
          // Keeps the last valid diagram visible when `source` has an error.
          mounted.update(source, options);
        } else {
          mounted = pele.mount(container, source, options);
        }
        return mounted.error == null ? "rendered" : "invalid";
      } catch {
        return request === latestRequest ? "unavailable" : "stale";
      }
    },

    clear() {
      latestRequest++;
      mounted?.destroy();
      mounted = undefined;
      container.replaceChildren();
    },
  };
}

/** Starting points offered by the editor's "Insert Diagram" menu. */
export const DIAGRAM_TEMPLATES: ReadonlyArray<{ label: string; source: string }> = [
  {
    label: "Flowchart",
    source: `flowchart LR
  A[Draft] --> B{Review}
  B -->|Approved| C[Publish]
  B -->|Changes| A`,
  },
  {
    label: "Sequence diagram",
    source: `sequenceDiagram
  participant U as User
  participant S as Server
  U->>S: Send request
  S-->>U: Return response`,
  },
  {
    label: "ER diagram",
    source: `erDiagram
  USER ||--o{ POST : writes
  POST ||--o{ COMMENT : has`,
  },
  {
    label: "Mind map",
    source: `mindmap
  root((Main idea))
    Topic A
      Detail
    Topic B`,
  },
  {
    label: "Pie chart",
    source: `pie title Traffic sources
  "Search" : 55
  "Social" : 30
  "Direct" : 15`,
  },
  {
    label: "Bar chart",
    source: `xychart-beta
  title "Monthly views"
  x-axis [Jan, Feb, Mar, Apr]
  y-axis "Views" 0 --> 400
  bar [120, 210, 180, 340]`,
  },
];
