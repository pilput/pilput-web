import { createDiagramNodeView } from "@/components/post/diagram-node-view";
import { HIGHLIGHT_LANGUAGES } from "@/lib/code-highlight";
import { DIAGRAM_LANGUAGE, isDiagramLanguage } from "@/lib/diagram";

import { mergeAttributes } from "@tiptap/core";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import { DOMSerializer } from "@tiptap/pm/model";
import plaintext from "highlight.js/lib/languages/plaintext";
import { createLowlight } from "lowlight";

const lowlight = createLowlight(HIGHLIGHT_LANGUAGES);

// Unregistered languages get auto-detected and colored as something else.
lowlight.register(DIAGRAM_LANGUAGE, plaintext);

lowlight.registerAlias({
  javascript: ["js", "jsx", "mjs", "cjs"],
  typescript: ["ts", "tsx"],
  python: ["py"],
  markdown: ["md"],
  bash: ["sh", "shell", "zsh"],
  xml: ["html", "svg", "vue"],
  yaml: ["yml"],
  go: ["golang"],
  rust: ["rs"],
  diff: ["patch"],
});

/**
 * Code block with highlight.js-based syntax highlighting (inline decorations), compatible with Tiptap v3.
 *
 * Default language is set to `bash` so freshly-created code blocks are
 * serialized as `<pre><code class="language-bash hljs">...</code></pre>`,
 * which lets the viewer (PostContent) actually run highlight.js on them and
 * matches the `.hljs` class `highlightCodeElement` adds for legacy posts.
 * Authors can still override the language per-block via the editor UI.
 *
 * Diagram blocks (`language-mermaid`) are saved the same way, but get a live
 * preview while editing.
 */
export const CodeBlockHighlight = CodeBlockLowlight.extend({
  renderHTML({ node, HTMLAttributes }) {
    const languageClass = node.attrs.language
      ? `${this.options.languageClassPrefix}${node.attrs.language}`
      : null;

    return [
      "pre",
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes),
      [
        "code",
        { class: ["hljs", languageClass].filter(Boolean).join(" ") },
        0,
      ],
    ];
  },

  addNodeView() {
    return ({ node }) => {
      if (isDiagramLanguage(node.attrs.language)) {
        return createDiagramNodeView(node);
      }
      // Every other language keeps its default rendering.
      return DOMSerializer.renderSpec(document, node.type.spec.toDOM!(node));
    };
  },
}).configure({
  lowlight,
  defaultLanguage: "bash",
});
