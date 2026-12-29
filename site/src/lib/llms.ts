import docsConfig from "../../../docs.json";
import { navGroups } from "~/lib/constants";
import { canonicalUrl, SITE_URL } from "~/lib/seo";

const DOCS_BASE_URL = "https://docs.page/marsidev/react-turnstile";
const REPO_URL = "https://github.com/marsidev/react-turnstile";
const NPM_URL = "https://www.npmjs.com/package/@marsidev/react-turnstile";

type SidebarLeaf = [string, string];
type SidebarGroup = [string, SidebarLeaf[]];
type SidebarEntry = SidebarLeaf | SidebarGroup;

interface DocEntry {
  title: string;
  path: string;
  section: string | null;
}

const rawDocModules = import.meta.glob("../../../docs/*.mdx", {
  query: "?raw",
  import: "default",
  eager: true
}) as Record<string, string>;

const docsBySlug = new Map<string, string>(
  Object.entries(rawDocModules).map(([filePath, content]) => {
    const slug =
      filePath
        .split("/")
        .pop()
        ?.replace(/\.mdx$/, "") ?? filePath;
    return [slug, content];
  })
);

function flattenSidebar(entries: SidebarEntry[]): DocEntry[] {
  const result: DocEntry[] = [];
  for (const entry of entries) {
    const [label, target] = entry;
    if (typeof target === "string") {
      result.push({ title: label, path: target, section: null });
    } else {
      for (const [childTitle, childPath] of target) {
        result.push({ title: childTitle, path: childPath, section: label });
      }
    }
  }
  return result;
}

function dedent(block: string): string {
  const lines = block.replace(/^\n+|\n+$/g, "").split("\n");
  const indents = lines
    .filter(line => line.trim().length > 0)
    .map(line => line.match(/^(\s*)/)?.[1].length ?? 0);
  const minIndent = indents.length > 0 ? Math.min(...indents) : 0;
  return lines.map(line => line.slice(minIndent)).join("\n");
}

/** Convert docs.page MDX files into clean plain Markdown for LLM ingestion. */
function normalizeMdx(raw: string): string {
  const siteKey = docsConfig.variables.siteKey;

  let text = raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n*/, "");
  text = text.replaceAll("{{ siteKey }}", siteKey);

  // Convert <Tabs><TabItem value="npm">...</TabItem></Tabs> blocks into plain Markdown.
  text = text.replace(/<Tabs\b[\s\S]*?<\/Tabs>/g, tabsBlock => {
    const labels = new Map<string, string>();
    const labelRegex = /label:\s*["']([^"']+)["']\s*,\s*value:\s*["']([^"']+)["']/g;
    for (const match of tabsBlock.matchAll(labelRegex)) {
      labels.set(match[2], match[1]);
    }

    const items: string[] = [];
    const itemRegex = /<TabItem\b[^>]*value=["']([^"']+)["'][^>]*>([\s\S]*?)<\/TabItem>/g;
    for (const match of tabsBlock.matchAll(itemRegex)) {
      const value = match[1];
      const label = labels.get(value) ?? value;
      const body = dedent(match[2] ?? "");
      items.push(`**${label}:**\n\n${body}`);
    }
    return items.join("\n\n");
  });

  // Convert <Info>...</Info> callouts into standard Markdown blockquotes.
  text = text.replace(/<Info>([\s\S]*?)<\/Info>/g, (_match, inner: string) => {
    const cleaned = dedent(inner);
    return cleaned
      .split("\n")
      .map(line => (line.trim().length > 0 ? `> ${line}` : ">"))
      .join("\n");
  });

  // Resolve root-relative docs.page links outside fenced code blocks so links
  // in /llms-full.txt don't point to 404s on turnstile.marsidev.com.
  text = text
    .split(/(```[\s\S]*?```)/g)
    .map((segment, index) =>
      index % 2 === 1
        ? segment
        : segment.replace(
            /(?<!!)\[([^\]]+)\]\((\/[^)\s]+)\)/g,
            (_match, label: string, path: string) => `[${label}](${docUrl(path)})`
          )
    )
    .join("");

  return text.replace(/\n{3,}/g, "\n\n").trim();
}

function docUrl(path: string): string {
  return path === "/" ? `${DOCS_BASE_URL}/` : `${DOCS_BASE_URL}${path}`;
}

function docSlug(path: string): string {
  return path === "/" ? "index" : path.replace(/^\//, "");
}

const docEntries = flattenSidebar(docsConfig.sidebar as SidebarEntry[]);

export const llmsTxtBody = (() => {
  const coreDocs = docEntries.filter(entry => entry.section === null);
  const exampleDocs = docEntries.filter(entry => entry.section !== null);
  const playgroundPages = navGroups.flatMap(group => group.pages);

  const lines = [
    "# React Turnstile (@marsidev/react-turnstile)",
    "",
    `> Zero-dependency Cloudflare Turnstile component for React 17, 18, and 19 (v${__LIB_VERSION__}). ESM-only with a \`'use client'\` client entry for Next.js, TanStack Start, and SSR frameworks, a server-only \`@marsidev/react-turnstile/server\` \`verifyTurnstileToken\` helper, full TypeScript types, automatic shared script loading, and an imperative ref API.`,
    "",
    "Install: `npm i @marsidev/react-turnstile`",
    "",
    `For complete inline documentation in a single file, fetch ${SITE_URL}/llms-full.txt.`,
    "",
    "## Core Documentation",
    ...coreDocs.map(entry => `- [${entry.title}](${docUrl(entry.path)})`),
    "",
    "## Guides & Examples",
    ...exampleDocs.map(entry => `- [${entry.title}](${docUrl(entry.path)})`),
    "",
    "## Interactive Playground",
    ...playgroundPages.map(page => `- [${page.title}](${canonicalUrl(page.href)})`),
    "",
    "## Links",
    `- [Full LLM Reference (llms-full.txt)](${SITE_URL}/llms-full.txt)`,
    `- [npm package](${NPM_URL})`,
    `- [GitHub repository](${REPO_URL})`,
    "- [Cloudflare Turnstile docs](https://developers.cloudflare.com/turnstile/)",
    ""
  ];

  return lines.join("\n");
})();

export const llmsFullTxtBody = (() => {
  const sections = [
    "# React Turnstile (@marsidev/react-turnstile) - Full Documentation",
    "",
    `> Version: ${__LIB_VERSION__} | Package: ${NPM_URL} | Repo: ${REPO_URL} | Playground: ${SITE_URL}/`,
    "",
    "Zero-dependency Cloudflare Turnstile integration for React 17/18/19, Next.js, TanStack Start, and SSR frameworks."
  ];

  for (const entry of docEntries) {
    const raw = docsBySlug.get(docSlug(entry.path));
    if (!raw) {
      throw new Error(`Missing docs MDX file for sidebar path: ${entry.path}`);
    }
    sections.push("", "---", "", `<!-- Source: ${docUrl(entry.path)} -->`, "", normalizeMdx(raw));
  }

  sections.push("");
  return sections.join("\n");
})();
