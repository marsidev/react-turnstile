export type InlineNode =
  | { type: "text"; value: string }
  | { type: "code"; value: string }
  | { type: "strong"; children: InlineNode[] }
  | { type: "em"; children: InlineNode[] }
  | { type: "del"; children: InlineNode[] }
  | { type: "link"; href: string; external: boolean; children: InlineNode[] };

export interface DocListItem {
  blocks: DocBlock[];
}

export interface DocListBlock {
  type: "list";
  ordered: boolean;
  items: DocListItem[];
}

export type DocBlock =
  | {
      type: "heading";
      level: 2 | 3 | 4;
      id: string;
      text: string;
      children: InlineNode[];
    }
  | {
      type: "paragraph";
      children: InlineNode[];
    }
  | DocListBlock
  | {
      type: "blockquote";
      blocks: DocBlock[];
    }
  | {
      type: "hr";
    }
  | {
      type: "code";
      lang: string;
      code: string;
      html: string;
    }
  | {
      type: "table";
      headers: InlineNode[][];
      rows: InlineNode[][][];
    }
  | {
      type: "info";
      blocks: DocBlock[];
    }
  | {
      type: "tabs";
      syncKey: string | null;
      items: Array<{
        label: string;
        value: string;
        blocks: DocBlock[];
      }>;
    };

export interface DocHeading {
  id: string;
  text: string;
  level: 2 | 3 | 4;
}

export interface DocDemoLink {
  label: string;
  description: string;
  href: string;
}

export interface DocNavLink {
  title: string;
  routePath: string;
}

export interface DocPage {
  slug: string;
  sourceFile: string;
  routePath: string;
  markdownPath: string;
  title: string;
  seoTitle: string;
  description: string;
  section: string | null;
  headings: DocHeading[];
  blocks: DocBlock[];
  markdown: string;
  prev: DocNavLink | null;
  next: DocNavLink | null;
  demoLink?: DocDemoLink;
}

export interface DocNavGroup {
  title: string;
  pages: Array<{ title: string; href: string }>;
}

export interface SearchEntry {
  id: string;
  title: string;
  breadcrumbs: string[];
  description: string;
  href: string;
  kind: "page" | "section" | "api" | "playground" | "demo";
  searchText: string;
}

export interface CompiledDocsData {
  docPages: DocPage[];
  docNavGroups: DocNavGroup[];
  searchEntries: SearchEntry[];
}
