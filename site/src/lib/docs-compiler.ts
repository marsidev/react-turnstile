import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  createServerHighlighter,
  type CreateHighlighterOptions
} from "@cloudflare/kumo/code/server";
import type { PhrasingContent, Root, RootContent } from "mdast";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";
import type { Plugin } from "vite";
import { navGroups } from "./constants.ts";
import type {
  CompiledDocsData,
  DocBlock,
  DocDemoLink,
  DocHeading,
  DocNavGroup,
  DocPage,
  InlineNode,
  SearchEntry
} from "./docs-types.ts";
import { SITE_URL } from "./seo.ts";

type SupportedLanguage = CreateHighlighterOptions["languages"][number];

const VIRTUAL_NAV_ID = "virtual:docs-nav";
const RESOLVED_VIRTUAL_NAV_ID = `\0${VIRTUAL_NAV_ID}`;
const VIRTUAL_SEARCH_ID = "virtual:docs-search";
const RESOLVED_VIRTUAL_SEARCH_ID = `\0${VIRTUAL_SEARCH_ID}`;
const VIRTUAL_PAGES_ID = "virtual:docs-pages";
const RESOLVED_VIRTUAL_PAGES_ID = `\0${VIRTUAL_PAGES_ID}`;

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const DOCS_CONFIG_PATH = path.join(REPO_ROOT, "docs.json");
const DOCS_DIR = path.join(REPO_ROOT, "docs");

const SUPPORTED_SHIKI_LANGS: SupportedLanguage[] = ["tsx", "typescript", "bash", "html", "json"];
const SHIKI_LANG_MAP = new Map<string, SupportedLanguage>([
  ["tsx", "tsx"],
  ["jsx", "tsx"],
  ["ts", "typescript"],
  ["typescript", "typescript"],
  ["js", "typescript"],
  ["javascript", "typescript"],
  ["bash", "bash"],
  ["sh", "bash"],
  ["shell", "bash"],
  ["html", "html"],
  ["json", "json"]
]);

const markdownParser = unified().use(remarkParse).use(remarkGfm);

const DEMO_LINKS_BY_SLUG = new Map<string, DocDemoLink>(
  navGroups.flatMap(group =>
    group.pages.flatMap(page =>
      (page.relatedDocSlugs ?? []).map(slug => [
        slug,
        {
          label:
            page.href === "/"
              ? "Try it live in the Playground"
              : `Open the live ${page.title} demo`,
          description: page.description,
          href: page.href
        }
      ])
    )
  )
);

type SidebarLeaf = [string, string];
type SidebarGroup = [string, SidebarLeaf[]];
type SidebarEntry = SidebarLeaf | SidebarGroup;

interface DocsConfig {
  name: string;
  description: string;
  sidebar: SidebarEntry[];
  variables: Record<string, string>;
}

interface SidebarDocItem {
  title: string;
  docsPath: string;
  slug: string;
  routePath: string;
  markdownPath: string;
  section: string | null;
}

interface Frontmatter {
  title?: string;
  description?: string;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function dedent(block: string): string {
  const lines = block.replace(/^\r?\n+|\r?\n+$/g, "").split(/\r?\n/);
  const indents = lines
    .filter(line => line.trim().length > 0)
    .map(line => line.match(/^([ \t]*)/)?.[1].length ?? 0);
  const minIndent = indents.length > 0 ? Math.min(...indents) : 0;
  return lines.map(line => line.slice(minIndent)).join("\n");
}

function parseFrontmatter(raw: string): { frontmatter: Frontmatter; body: string } {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n*/);
  if (!match) return { frontmatter: {}, body: raw };

  const frontmatter: Frontmatter = {};
  for (const line of match[1].split(/\r?\n/)) {
    const colon = line.indexOf(":");
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim();
    const value = line
      .slice(colon + 1)
      .trim()
      .replace(/^["']|["']$/g, "");
    if (key === "title") frontmatter.title = value;
    else if (key === "description") frontmatter.description = value;
  }

  return { frontmatter, body: raw.slice(match[0].length) };
}

function interpolateVariables(text: string, variables: Record<string, string>): string {
  let result = text;
  for (const [key, value] of Object.entries(variables)) {
    result = result.replaceAll(`{{ ${key} }}`, value);
    result = result.replaceAll(`{{${key}}}`, value);
  }
  return result;
}

function docRoutePath(docsPath: string): string {
  return docsPath === "/" ? "/docs" : `/docs${docsPath}`;
}

function docMarkdownPath(docsPath: string): string {
  return docsPath === "/" ? "/docs.md" : `/docs${docsPath}.md`;
}

function docSlugFromPath(docsPath: string): string {
  return docsPath === "/" ? "index" : docsPath.replace(/^\//, "");
}

function resolveInternalHref(rawHref: string): { href: string; external: boolean } {
  const trimmed = rawHref.trim();
  if (/^(?:javascript|data|vbscript):/i.test(trimmed)) {
    return { href: "#", external: false };
  }
  if (/^(?:https?:\/\/|mailto:)/i.test(trimmed)) {
    return { href: trimmed, external: true };
  }
  if (trimmed.startsWith("//")) {
    return { href: `https:${trimmed}`, external: true };
  }
  if (trimmed.startsWith("#")) {
    return { href: trimmed, external: false };
  }
  if (trimmed === "/") {
    return { href: "/docs", external: false };
  }
  if (/^\/(?:docs|examples)(?:$|[/?#])/.test(trimmed)) {
    return { href: trimmed, external: false };
  }
  if (trimmed.startsWith("/")) {
    return { href: `/docs${trimmed}`, external: false };
  }
  return { href: trimmed, external: false };
}

function resolveAbsoluteDocUrl(rawPath: string): string {
  const { href, external } = resolveInternalHref(rawPath);
  return external ? href : `${SITE_URL}${href}`;
}

interface ParsedTabItem {
  label: string;
  value: string;
  body: string;
}

function parseTabsBlock(tabsBlock: string): ParsedTabItem[] {
  const labels = new Map<string, string>();
  const labelRegex = /label:\s*["']([^"']+)["']\s*,\s*value:\s*["']([^"']+)["']/g;
  for (const match of tabsBlock.matchAll(labelRegex)) {
    labels.set(match[2], match[1]);
  }

  const items: ParsedTabItem[] = [];
  const itemRegex = /<TabItem\b[^>]*value=["']([^"']+)["'][^>]*>([\s\S]*?)<\/TabItem>/g;
  for (const match of tabsBlock.matchAll(itemRegex)) {
    const value = match[1];
    items.push({
      value,
      label: labels.get(value) ?? value,
      body: dedent(match[2] ?? "")
    });
  }
  return items;
}

const BLOCK_SPLIT_PATTERN = /(```[\s\S]*?```|<Tabs\b[\s\S]*?<\/Tabs>|<Info>[\s\S]*?<\/Info>)/g;

/** Convert docs MDX into clean standard Markdown for `.md`, Copy page, and `llms-full.txt`. */
function normalizeToMarkdown(body: string, variables: Record<string, string>): string {
  const interpolated = interpolateVariables(body, variables);
  const parts: string[] = [];
  let last = 0;

  const rewriteLinks = (segment: string) =>
    segment.replace(
      /(?<!!)\[([^\]]+)\]\((\/[^)\s]+)\)/g,
      (_match, label: string, linkPath: string) => `[${label}](${resolveAbsoluteDocUrl(linkPath)})`
    );

  for (const match of interpolated.matchAll(BLOCK_SPLIT_PATTERN)) {
    parts.push(rewriteLinks(interpolated.slice(last, match.index)));
    const raw = match[0];
    if (raw.startsWith("```")) {
      parts.push(raw);
    } else if (raw.startsWith("<Tabs")) {
      parts.push(
        parseTabsBlock(raw)
          .map(item => `**${item.label}:**\n\n${normalizeToMarkdown(item.body, {})}`)
          .join("\n\n")
      );
    } else {
      const inner = dedent(raw.match(/<Info>([\s\S]*?)<\/Info>/)?.[1] ?? "");
      parts.push(
        rewriteLinks(inner)
          .split("\n")
          .map(line => (line.trim().length > 0 ? `> ${line}` : ">"))
          .join("\n")
      );
    }
    last = match.index + raw.length;
  }
  parts.push(rewriteLinks(interpolated.slice(last)));

  return parts
    .join("")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replaceAll("`", "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function inlineToPlainText(nodes: InlineNode[]): string {
  return nodes
    .map(node => {
      if (node.type === "text" || node.type === "code") return node.value;
      return inlineToPlainText(node.children);
    })
    .join("");
}

function convertPhrasing(nodes: readonly PhrasingContent[]): InlineNode[] {
  const result: InlineNode[] = [];

  for (const node of nodes) {
    switch (node.type) {
      case "text": {
        result.push({ type: "text", value: node.value });
        break;
      }
      case "inlineCode": {
        result.push({ type: "code", value: node.value });
        break;
      }
      case "strong": {
        result.push({ type: "strong", children: convertPhrasing(node.children) });
        break;
      }
      case "emphasis": {
        result.push({ type: "em", children: convertPhrasing(node.children) });
        break;
      }
      case "delete": {
        result.push({ type: "del", children: convertPhrasing(node.children) });
        break;
      }
      case "link": {
        const { href, external } = resolveInternalHref(node.url);
        result.push({
          type: "link",
          href,
          external,
          children: convertPhrasing(node.children)
        });
        break;
      }
      case "break": {
        result.push({ type: "text", value: " " });
        break;
      }
      case "html": {
        result.push({ type: "text", value: node.value });
        break;
      }
      default: {
        break;
      }
    }
  }

  return result;
}

function inferTabsSyncKey(values: string[]): string | null {
  const set = new Set(values);
  if (set.has("npm") && set.has("pnpm")) return "package-manager";
  if (set.has("nextjs") && set.has("tanstack-start")) return "framework";
  return null;
}

interface ParseContext {
  highlightCode: (code: string, lang: string) => string;
  headings: DocHeading[];
  usedHeadingIds: Map<string, number>;
  isRootDocument: boolean;
  consumedPageTitle: boolean;
}

function convertMdastNodes(nodes: readonly RootContent[], ctx: ParseContext): DocBlock[] {
  const blocks: DocBlock[] = [];

  for (const node of nodes) {
    switch (node.type) {
      case "heading": {
        // Skip the page's top-level H1 (rendered in DocPageView header alongside Copy page).
        if (ctx.isRootDocument && node.depth === 1 && !ctx.consumedPageTitle) {
          ctx.consumedPageTitle = true;
          continue;
        }

        const clampedLevel = (node.depth <= 2 ? 2 : Math.min(node.depth, 4)) as 2 | 3 | 4;
        const children = convertPhrasing(node.children);
        const plainText = inlineToPlainText(children);
        const baseId = slugifyHeading(plainText) || "section";
        const seenCount = ctx.usedHeadingIds.get(baseId) ?? 0;
        ctx.usedHeadingIds.set(baseId, seenCount + 1);
        const id = seenCount === 0 ? baseId : `${baseId}-${seenCount + 1}`;

        if (ctx.isRootDocument) {
          ctx.headings.push({ id, text: plainText, level: clampedLevel });
        }
        blocks.push({
          type: "heading",
          level: clampedLevel,
          id,
          text: plainText,
          children
        });
        break;
      }
      case "paragraph": {
        blocks.push({
          type: "paragraph",
          children: convertPhrasing(node.children)
        });
        break;
      }
      case "list": {
        blocks.push({
          type: "list",
          ordered: Boolean(node.ordered),
          items: node.children.map(item => ({
            blocks: convertMdastNodes(item.children, { ...ctx, isRootDocument: false })
          }))
        });
        break;
      }
      case "blockquote": {
        blocks.push({
          type: "blockquote",
          blocks: convertMdastNodes(node.children, { ...ctx, isRootDocument: false })
        });
        break;
      }
      case "thematicBreak": {
        blocks.push({ type: "hr" });
        break;
      }
      case "code": {
        const lang = node.lang?.trim() || "text";
        const code = node.value.replace(/\n+$/, "");
        blocks.push({
          type: "code",
          lang,
          code,
          html: ctx.highlightCode(code, lang)
        });
        break;
      }
      case "table": {
        const [headerRow, ...bodyRows] = node.children;
        if (!headerRow) break;
        blocks.push({
          type: "table",
          headers: headerRow.children.map(cell => convertPhrasing(cell.children)),
          rows: bodyRows.map(row => row.children.map(cell => convertPhrasing(cell.children)))
        });
        break;
      }
      default: {
        break;
      }
    }
  }

  return blocks;
}

/** Split top-level `<Tabs>`/`<Info>` outside code fences and parse remaining Markdown via `remark`. */
function parseMdxBlocks(source: string, ctx: ParseContext): DocBlock[] {
  const blocks: DocBlock[] = [];
  const segments: Array<{ kind: "md" | "tabs" | "info"; raw: string }> = [];
  let mdBuffer = "";

  const flushMd = () => {
    if (mdBuffer.trim().length > 0) {
      segments.push({ kind: "md", raw: mdBuffer });
    }
    mdBuffer = "";
  };

  let last = 0;
  for (const match of source.matchAll(BLOCK_SPLIT_PATTERN)) {
    mdBuffer += source.slice(last, match.index);
    const raw = match[0];
    if (raw.startsWith("```")) {
      mdBuffer += raw;
    } else {
      flushMd();
      segments.push({ kind: raw.startsWith("<Tabs") ? "tabs" : "info", raw });
    }
    last = match.index + raw.length;
  }
  mdBuffer += source.slice(last);
  flushMd();

  for (const segment of segments) {
    if (segment.kind === "md") {
      const tree = markdownParser.parse(segment.raw) as Root;
      blocks.push(...convertMdastNodes(tree.children, ctx));
    } else if (segment.kind === "tabs") {
      const items = parseTabsBlock(segment.raw).map(item => ({
        label: item.label,
        value: item.value,
        blocks: parseMdxBlocks(item.body, { ...ctx, isRootDocument: false })
      }));
      if (items.length > 0) {
        blocks.push({
          type: "tabs",
          syncKey: inferTabsSyncKey(items.map(item => item.value)),
          items
        });
      }
    } else {
      const innerMatch = segment.raw.match(/<Info>([\s\S]*?)<\/Info>/);
      const inner = dedent(innerMatch?.[1] ?? "");
      blocks.push({
        type: "info",
        blocks: parseMdxBlocks(inner, { ...ctx, isRootDocument: false })
      });
    }
  }

  return blocks;
}

function blocksToPlainText(blocks: DocBlock[]): string {
  const parts: string[] = [];
  for (const block of blocks) {
    switch (block.type) {
      case "heading": {
        parts.push(block.text);
        break;
      }
      case "paragraph": {
        parts.push(inlineToPlainText(block.children));
        break;
      }
      case "list": {
        for (const item of block.items) {
          parts.push(blocksToPlainText(item.blocks));
        }
        break;
      }
      case "blockquote":
      case "info": {
        parts.push(blocksToPlainText(block.blocks));
        break;
      }
      case "code": {
        parts.push(block.code);
        break;
      }
      case "table": {
        for (const row of block.rows) {
          parts.push(row.map(cell => inlineToPlainText(cell)).join(" "));
        }
        break;
      }
      case "tabs": {
        for (const item of block.items) {
          parts.push(item.label, blocksToPlainText(item.blocks));
        }
        break;
      }
      case "hr": {
        break;
      }
    }
  }
  return parts.join(" ").replace(/\s+/g, " ").trim();
}

function firstParagraphText(blocks: DocBlock[]): string {
  for (const block of blocks) {
    if (block.type === "paragraph") {
      return inlineToPlainText(block.children);
    }
  }
  return "";
}

function flattenSidebar(entries: SidebarEntry[]): SidebarDocItem[] {
  const items: SidebarDocItem[] = [];
  for (const entry of entries) {
    const [label, target] = entry;
    if (typeof target === "string") {
      items.push({
        title: label,
        docsPath: target,
        slug: docSlugFromPath(target),
        routePath: docRoutePath(target),
        markdownPath: docMarkdownPath(target),
        section: null
      });
    } else {
      for (const [childTitle, childPath] of target) {
        items.push({
          title: childTitle,
          docsPath: childPath,
          slug: docSlugFromPath(childPath),
          routePath: docRoutePath(childPath),
          markdownPath: docMarkdownPath(childPath),
          section: label === "Examples" ? "Guides" : label
        });
      }
    }
  }
  return items;
}

function buildSearchEntries(docPages: DocPage[]): SearchEntry[] {
  const entries: SearchEntry[] = navGroups.flatMap(group =>
    group.pages.map(page => ({
      id: page.href === "/" ? "site:playground" : `demo:${page.href}`,
      title: page.href === "/" ? "Interactive Playground" : `${page.title} (Live demo)`,
      breadcrumbs: [group.title ?? page.title],
      description: page.description,
      href: page.href,
      kind: page.href === "/" ? ("playground" as const) : ("demo" as const),
      searchText: `${page.title} ${page.description} ${page.keywords}`.toLowerCase()
    }))
  );

  for (const doc of docPages) {
    const groupLabel = doc.section ?? "Documentation";
    const plainBody = blocksToPlainText(doc.blocks);

    entries.push({
      id: `page:${doc.slug}`,
      title: doc.title,
      breadcrumbs: [groupLabel],
      description: doc.description,
      href: doc.routePath,
      kind: "page",
      searchText: `${doc.title} ${doc.description} ${plainBody}`.toLowerCase()
    });

    let currentHeading: { id: string; text: string } | null = null;

    for (let idx = 0; idx < doc.blocks.length; idx++) {
      const block = doc.blocks[idx];

      if (block.type === "heading") {
        currentHeading = { id: block.id, text: block.text };
        const nextBlock = doc.blocks[idx + 1];
        const preview =
          nextBlock && nextBlock.type === "paragraph"
            ? inlineToPlainText(nextBlock.children).slice(0, 140)
            : doc.description;

        entries.push({
          id: `section:${doc.slug}#${block.id}`,
          title: block.text,
          breadcrumbs: [groupLabel, doc.title],
          description: preview,
          href: `${doc.routePath}#${block.id}`,
          kind: "section",
          searchText: `${block.text} ${doc.title} ${preview}`.toLowerCase()
        });
      }

      if (block.type === "table") {
        const headerLabels = block.headers.map(h => inlineToPlainText(h).toLowerCase());
        const firstCol = headerLabels[0] ?? "";
        const isApiTable =
          firstCol.includes("prop") || firstCol.includes("option") || firstCol.includes("method");
        if (!isApiTable) continue;

        const descIndex = headerLabels.findIndex(h => h.includes("description"));
        const anchorHref = currentHeading ? `${doc.routePath}#${currentHeading.id}` : doc.routePath;
        const breadcrumbs = currentHeading ? [doc.title, currentHeading.text] : [doc.title];

        for (const row of block.rows) {
          const name = inlineToPlainText(row[0] ?? []).trim();
          if (!name) continue;
          const desc =
            descIndex !== -1 && row[descIndex]
              ? inlineToPlainText(row[descIndex]).trim()
              : row
                  .slice(1)
                  .map(cell => inlineToPlainText(cell))
                  .join(" ");

          entries.push({
            id: `api:${doc.slug}:${currentHeading?.id ?? "root"}:${name}`,
            title: name,
            breadcrumbs,
            description: desc.length > 150 ? `${desc.slice(0, 147)}...` : desc,
            href: anchorHref,
            kind: "api",
            searchText: `${name} ${breadcrumbs.join(" ")} ${desc}`.toLowerCase()
          });
        }
      }
    }
  }

  return entries;
}

export async function compileDocs(): Promise<CompiledDocsData> {
  const config = JSON.parse(readFileSync(DOCS_CONFIG_PATH, "utf8")) as DocsConfig;
  const sidebarItems = flattenSidebar(config.sidebar);
  const highlighter = await createServerHighlighter({
    engine: "javascript",
    languages: SUPPORTED_SHIKI_LANGS
  });

  const highlightCode = (code: string, lang: string): string => {
    const normalized = SHIKI_LANG_MAP.get(lang.toLowerCase());
    if (!normalized) {
      return `<pre class="shiki"><code>${escapeHtml(code)}</code></pre>`;
    }
    return highlighter.highlight(code, normalized);
  };

  try {
    const docPages: DocPage[] = sidebarItems.map((item, index) => {
      const filePath = path.join(DOCS_DIR, `${item.slug}.mdx`);
      const raw = readFileSync(filePath, "utf8");
      const { frontmatter, body } = parseFrontmatter(raw);
      const interpolated = interpolateVariables(body, config.variables);
      const headings: DocHeading[] = [];
      const blocks = parseMdxBlocks(interpolated, {
        highlightCode,
        headings,
        usedHeadingIds: new Map<string, number>(),
        isRootDocument: true,
        consumedPageTitle: false
      });

      const description =
        frontmatter.description || firstParagraphText(blocks) || config.description;
      const seoTitle = frontmatter.title?.replace(/^React Turnstile\s*-\s*/i, "") || item.title;
      const prevItem = index > 0 ? sidebarItems[index - 1] : null;
      const nextItem = index < sidebarItems.length - 1 ? sidebarItems[index + 1] : null;
      const demoLink = DEMO_LINKS_BY_SLUG.get(item.slug);

      return {
        slug: item.slug,
        sourceFile: `docs/${item.slug}.mdx`,
        routePath: item.routePath,
        markdownPath: item.markdownPath,
        title: item.title,
        seoTitle,
        description,
        section: item.section,
        headings,
        blocks,
        markdown: normalizeToMarkdown(body, config.variables),
        prev: prevItem ? { title: prevItem.title, routePath: prevItem.routePath } : null,
        next: nextItem ? { title: nextItem.title, routePath: nextItem.routePath } : null,
        ...(demoLink ? { demoLink } : {})
      };
    });

    const corePages = docPages
      .filter(page => page.section === null)
      .map(page => ({ title: page.title, href: page.routePath }));
    const guidePages = docPages
      .filter(page => page.section !== null)
      .map(page => ({ title: page.title, href: page.routePath }));

    const docNavGroups: DocNavGroup[] = [
      { title: "Documentation", pages: corePages },
      { title: "Guides", pages: guidePages }
    ];

    const searchEntries = buildSearchEntries(docPages);

    return { docPages, docNavGroups, searchEntries };
  } finally {
    highlighter.dispose();
  }
}

/** Vite plugin that compiles `docs/*.mdx` + `docs.json` at build time into split virtual modules. */
export function docsVitePlugin(): Plugin {
  let cachedDataPromise: Promise<CompiledDocsData> | null = null;

  const getCompiledData = () => {
    cachedDataPromise ??= compileDocs();
    return cachedDataPromise;
  };

  return {
    name: "react-turnstile-docs",
    resolveId(id) {
      if (id === VIRTUAL_NAV_ID) return RESOLVED_VIRTUAL_NAV_ID;
      if (id === VIRTUAL_SEARCH_ID) return RESOLVED_VIRTUAL_SEARCH_ID;
      if (id === VIRTUAL_PAGES_ID) return RESOLVED_VIRTUAL_PAGES_ID;
      return undefined;
    },
    async load(id) {
      if (
        id !== RESOLVED_VIRTUAL_NAV_ID &&
        id !== RESOLVED_VIRTUAL_SEARCH_ID &&
        id !== RESOLVED_VIRTUAL_PAGES_ID
      ) {
        return undefined;
      }

      this.addWatchFile(DOCS_CONFIG_PATH);
      const config = JSON.parse(readFileSync(DOCS_CONFIG_PATH, "utf8")) as DocsConfig;
      for (const item of flattenSidebar(config.sidebar)) {
        this.addWatchFile(path.join(DOCS_DIR, `${item.slug}.mdx`));
      }

      const data = await getCompiledData();
      if (id === RESOLVED_VIRTUAL_NAV_ID) {
        return `export const docNavGroups = ${JSON.stringify(data.docNavGroups)};\n`;
      }
      if (id === RESOLVED_VIRTUAL_SEARCH_ID) {
        return `export const searchEntries = ${JSON.stringify(data.searchEntries)};\n`;
      }
      return `export const docPages = ${JSON.stringify(data.docPages)};\n`;
    },
    configureServer(server) {
      server.watcher.add([DOCS_CONFIG_PATH, DOCS_DIR]);
      const invalidate = (changedPath: string) => {
        if (changedPath === DOCS_CONFIG_PATH || changedPath.startsWith(`${DOCS_DIR}${path.sep}`)) {
          cachedDataPromise = null;
          for (const modId of [
            RESOLVED_VIRTUAL_NAV_ID,
            RESOLVED_VIRTUAL_SEARCH_ID,
            RESOLVED_VIRTUAL_PAGES_ID
          ]) {
            const mod = server.moduleGraph.getModuleById(modId);
            if (mod) {
              server.moduleGraph.invalidateModule(mod);
            }
          }
          server.ws.send({ type: "full-reload" });
        }
      };
      server.watcher.on("change", invalidate);
      server.watcher.on("add", invalidate);
      server.watcher.on("unlink", invalidate);
    }
  };
}
