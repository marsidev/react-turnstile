/** The library's version, inlined at build time from packages/lib/package.json. */
declare const __LIB_VERSION__: string;

declare module "virtual:docs-nav" {
  import type { DocNavGroup } from "~/lib/docs-types";

  export const docNavGroups: DocNavGroup[];
}

declare module "virtual:docs-search" {
  import type { SearchEntry } from "~/lib/docs-types";

  export const searchEntries: SearchEntry[];
}

declare module "virtual:docs-pages" {
  import type { DocPage } from "~/lib/docs-types";

  export const docPages: DocPage[];
}
