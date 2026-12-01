import { createDiagramView } from "@/lib/diagram";

import styles from "./diagram.module.scss";

/**
 * Replaces a diagram's source with the drawing once it's near the viewport.
 * If it can't be drawn, the source stays and `onFailure` runs. Returns a
 * cleanup that removes the drawing and shows the source again.
 */
export function enhanceDiagram(
  pre: HTMLPreElement,
  source: string,
  onFailure?: () => void
): () => void {
  const figure = document.createElement("figure");
  figure.className = styles.diagram;
  figure.dataset.pending = "";
  const canvas = document.createElement("div");
  canvas.className = styles.canvas;
  figure.appendChild(canvas);
  pre.before(figure);

  const view = createDiagramView(canvas);

  const render = async () => {
    const status = await view.render(source);
    if (status === "stale") {
      return;
    }
    if (status === "rendered") {
      delete figure.dataset.pending;
      pre.hidden = true;
      return;
    }
    view.clear();
    figure.remove();
    onFailure?.();
  };

  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect();
        void render();
      }
    },
    { rootMargin: "600px 0px" }
  );
  observer.observe(pre);

  return () => {
    observer.disconnect();
    view.clear();
    figure.remove();
    pre.hidden = false;
  };
}
