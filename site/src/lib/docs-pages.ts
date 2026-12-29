import { docPages } from "virtual:docs-pages";
import type { DocPage } from "./docs-types";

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
