import { navGroups, NPM_URL, REPO_URL } from "~/lib/constants";
import { docPages } from "~/lib/docs-pages";
import { canonicalUrl, SITE_URL } from "~/lib/seo";

export const llmsTxtBody = (() => {
  const coreDocs = docPages.filter(page => page.section === null);
  const guideDocs = docPages.filter(page => page.section !== null);
  const interactivePages = navGroups.flatMap(group => group.pages);

  const lines = [
    "# React Turnstile (@marsidev/react-turnstile)",
    "",
    `> Zero-dependency Cloudflare Turnstile component for React 17, 18, and 19 (v${__LIB_VERSION__}). ESM-only with a \`'use client'\` client entry for Next.js, TanStack Start, and SSR frameworks, a server-only \`@marsidev/react-turnstile/server\` \`verifyTurnstileToken\` helper, full TypeScript types, automatic shared script loading, and an imperative ref API.`,
    "",
    "Install: `npm i @marsidev/react-turnstile`",
    "",
    `For complete inline documentation in a single file, fetch ${SITE_URL}/llms-full.txt. Every doc page also serves clean Markdown when you append \`.md\` (for example, ${SITE_URL}/docs/props.md).`,
    "",
    "## Core Documentation",
    ...coreDocs.map(
      page => `- [${page.title}](${SITE_URL}${page.markdownPath}): ${page.description}`
    ),
    "",
    "## Guides & Examples",
    ...guideDocs.map(
      page => `- [${page.title}](${SITE_URL}${page.markdownPath}): ${page.description}`
    ),
    "",
    "## Interactive Playground & Live Demos",
    ...interactivePages.map(page => `- [${page.title}](${canonicalUrl(page.href)})`),
    "",
    "## Links",
    `- [Full LLM Reference (llms-full.txt)](${SITE_URL}/llms-full.txt)`,
    `- [HTML Documentation](${SITE_URL}/docs)`,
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
    `> Version: ${__LIB_VERSION__} | Package: ${NPM_URL} | Repo: ${REPO_URL} | Docs: ${SITE_URL}/docs | Playground: ${SITE_URL}/`,
    "",
    "Zero-dependency Cloudflare Turnstile integration for React 17/18/19, Next.js, TanStack Start, and SSR frameworks."
  ];

  for (const page of docPages) {
    sections.push(
      "",
      "---",
      "",
      `<!-- Source: ${canonicalUrl(page.routePath)} | Markdown: ${SITE_URL}${page.markdownPath} -->`,
      "",
      page.markdown
    );
  }

  sections.push("");
  return sections.join("\n");
})();
