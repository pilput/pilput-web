import { createDiagramView } from "@/lib/diagram";

import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import type { NodeView } from "@tiptap/pm/view";

import styles from "./diagram.module.scss";

const PREVIEW_DELAY_MS = 400;

/** Editable diagram source with a live preview below it. */
export function createDiagramNodeView(initialNode: ProseMirrorNode): NodeView {
  let node = initialNode;
  let timer: number | undefined;

  const dom = document.createElement("div");
  dom.className = styles.editorBlock;

  const pre = document.createElement("pre");
  const contentDOM = document.createElement("code");
  contentDOM.className = "hljs";
  contentDOM.spellcheck = false;
  pre.appendChild(contentDOM);

  const preview = document.createElement("div");
  preview.className = styles.diagram;
  preview.contentEditable = "false";
  const canvas = document.createElement("div");
  canvas.className = styles.canvas;
  const hint = document.createElement("p");
  hint.className = styles.hint;
  preview.append(canvas, hint);

  dom.append(pre, preview);

  // Links stay off so clicking the preview can't navigate away from a draft.
  const view = createDiagramView(canvas, { links: false });

  const renderPreview = async () => {
    const source = node.textContent;
    if (!source.trim()) {
      view.clear();
      hint.textContent = "Write Mermaid code above to see a preview.";
      return;
    }

    const status = await view.render(source);
    if (status !== "stale") {
      hint.textContent =
        status === "unavailable" ? "The diagram preview couldn't be loaded." : "";
    }
  };

  const schedulePreview = (delay: number) => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => void renderPreview(), delay);
  };

  // Deferred: ProseMirror attaches `dom` only after this function returns.
  schedulePreview(0);

  return {
    dom,
    contentDOM,
    update(nextNode) {
      // A different type or language needs a different node view.
      if (nextNode.type !== node.type || nextNode.attrs.language !== node.attrs.language) {
        return false;
      }
      const changed = nextNode.textContent !== node.textContent;
      node = nextNode;
      if (changed) schedulePreview(PREVIEW_DELAY_MS);
      return true;
    },
    // The engine owns the preview: hide its events and DOM changes from ProseMirror.
    stopEvent: (event) => event.target instanceof Node && preview.contains(event.target),
    ignoreMutation: (mutation) =>
      mutation.type !== "selection" && !contentDOM.contains(mutation.target),
    destroy() {
      window.clearTimeout(timer);
      view.clear();
    },
  };
}
