import { docPages } from "virtual:docs-pages";
import type { DocPage } from "./docs-types";
import { seo } from "./seo";

export { docPages };

const docsBySlug = new Map<string, DocPage>(docPages.map(page => [page.slug, page]));

export function getDocBySlug(slug: string): DocPage | undefined {
  return docsBySlug.get(slug);
}

export function getIndexDoc(): DocPage {
  const indexDoc = docsBySlug.get("index");
  if (!indexDoc) {
    throw new Error("Missing index documentation page");
  }
  return indexDoc;
}

export function docHead(doc: DocPage) {
  const base = seo({
    title: doc.seoTitle,
    description: doc.description,
    path: doc.routePath
  });
  return {
    ...base,
    links: [
      ...base.links,
      {
        rel: "alternate",
        type: "text/markdown",
        href: doc.markdownPath,
        title: `${doc.title} (Markdown)`
      }
    ]
  };
}

/**
 * Check whether the client explicitly prefers `text/markdown` over `text/html`.
 * Ignores wildcards (`*\/*`) so browsers always get HTML unless they explicitly ask for Markdown.
 */
export function isMarkdownPreferred(request: Request): boolean {
  const accept = request.headers.get("accept");
  if (!accept || !accept.toLowerCase().includes("text/markdown")) {
    return false;
  }

  let markdownQ = 0;
  let htmlQ = 0;

  for (const part of accept.split(",")) {
    const [rawType, ...params] = part.trim().toLowerCase().split(";");
    const type = rawType.trim();
    let q = 1;
    for (const param of params) {
      const [key, value] = param.trim().split("=");
      if (key === "q" && value !== undefined) {
        const parsed = Number.parseFloat(value);
        if (Number.isFinite(parsed)) q = parsed;
      }
    }
    if (type === "text/markdown") markdownQ = Math.max(markdownQ, q);
    if (type === "text/html") htmlQ = Math.max(htmlQ, q);
  }

  return markdownQ > 0 && markdownQ >= htmlQ;
}

export function markdownResponse(markdown: string, varyAccept = false): Response {
  const headers: Record<string, string> = {
    "content-type": "text/markdown; charset=utf-8",
    "cache-control": "public, max-age=3600"
  };
  if (varyAccept) {
    headers.vary = "Accept";
  }
  const body = markdown.endsWith("\n") ? markdown : `${markdown}\n`;
  return new Response(body, { headers });
}
