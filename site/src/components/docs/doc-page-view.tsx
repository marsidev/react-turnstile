import {
  TableOfContents,
  useTableOfContentsActiveId
} from "@cloudflare/kumo/components/table-of-contents";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  FileTextIcon,
  ListIcon,
  PencilSimpleIcon,
  PlayIcon
} from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { githubEditUrl } from "~/lib/constants";
import type { DocPage } from "~/lib/docs-types";
import { cn } from "~/lib/utils";
import { DocActions } from "./doc-actions";
import { DocRenderer } from "./doc-renderer";

export function DocPageView({ doc }: { doc: DocPage }) {
  const headingIds = useMemo(() => doc.headings.map(heading => heading.id), [doc.headings]);
  const { activeId, selectSection } = useTableOfContentsActiveId({
    ids: headingIds,
    offset: 96
  });

  const sectionLabel = doc.section ?? "Documentation";
  const editUrl = githubEditUrl(doc.sourceFile);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_240px]">
        <article className="min-w-0 max-w-3xl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-kumo-subtle text-sm font-medium">{sectionLabel}</p>
            <DocActions doc={doc} />
          </div>

          <h1 className="text-kumo-strong mt-3 text-3xl font-semibold tracking-tight">
            {doc.title}
          </h1>

          {doc.headings.length > 0 && (
            <details className="ring-kumo-line bg-kumo-elevated mt-5 rounded-lg px-4 py-3 ring xl:hidden">
              <summary className="text-kumo-strong flex cursor-pointer list-none items-center gap-2 text-sm font-medium">
                <ListIcon size={16} />
                On this page
              </summary>
              <ul className="mt-3 space-y-1.5 text-sm">
                {doc.headings.map(heading => (
                  <li
                    key={heading.id}
                    className={cn(heading.level === 3 && "pl-3", heading.level === 4 && "pl-6")}
                  >
                    <a
                      className="text-kumo-subtle hover:text-kumo-strong block py-0.5 no-underline"
                      href={`#${heading.id}`}
                    >
                      {heading.text}
                    </a>
                  </li>
                ))}
              </ul>
            </details>
          )}

          {doc.demoLink && (
            <div className="ring-kumo-line bg-kumo-elevated mt-6 flex flex-wrap items-center justify-between gap-3 rounded-lg px-4 py-3 ring">
              <div className="min-w-0">
                <p className="text-kumo-strong text-sm font-medium">{doc.demoLink.label}</p>
                <p className="text-kumo-subtle text-xs">{doc.demoLink.description}</p>
              </div>
              <Link
                className="ring-kumo-line hover:bg-kumo-tint text-kumo-strong inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium no-underline ring transition-colors"
                to={doc.demoLink.href}
              >
                <PlayIcon size={14} />
                Open live
              </Link>
            </div>
          )}

          <div className="mt-6">
            <DocRenderer blocks={doc.blocks} keyPrefix={doc.slug} />
          </div>

          <nav
            aria-label="Documentation pagination"
            className="border-kumo-hairline mt-12 grid gap-3 border-t pt-6 sm:grid-cols-2"
          >
            {doc.prev ? (
              <Link
                className="ring-kumo-line hover:bg-kumo-tint group flex flex-col gap-1 rounded-lg px-4 py-3 no-underline ring transition-colors"
                to={doc.prev.routePath}
              >
                <span className="text-kumo-subtle flex items-center gap-1.5 text-xs">
                  <ArrowLeftIcon size={12} />
                  Previous
                </span>
                <span className="text-kumo-strong text-sm font-medium">{doc.prev.title}</span>
              </Link>
            ) : (
              <div />
            )}

            {doc.next && (
              <Link
                className="ring-kumo-line hover:bg-kumo-tint group flex flex-col items-end gap-1 rounded-lg px-4 py-3 text-right no-underline ring transition-colors"
                to={doc.next.routePath}
              >
                <span className="text-kumo-subtle flex items-center gap-1.5 text-xs">
                  Next
                  <ArrowRightIcon size={12} />
                </span>
                <span className="text-kumo-strong text-sm font-medium">{doc.next.title}</span>
              </Link>
            )}
          </nav>

          <footer className="text-kumo-subtle mt-6 flex flex-wrap items-center justify-between gap-3 text-xs">
            <a
              className="hover:text-kumo-default inline-flex items-center gap-1.5 no-underline"
              href={editUrl}
              rel="noreferrer"
              target="_blank"
            >
              <PencilSimpleIcon size={14} />
              Edit this page on GitHub
            </a>
            <a
              className="hover:text-kumo-default inline-flex items-center gap-1.5 font-mono no-underline"
              href={doc.markdownPath}
              rel="noreferrer"
              target="_blank"
            >
              <FileTextIcon size={14} />
              {doc.markdownPath}
            </a>
          </footer>
        </article>

        <aside className="hidden xl:block">
          <div className="sticky top-24 max-h-[calc(100vh-7rem)] space-y-6 overflow-y-auto pr-1">
            {doc.headings.length > 0 && (
              <TableOfContents aria-label="On this page">
                <TableOfContents.Title>On this page</TableOfContents.Title>
                <TableOfContents.List>
                  {doc.headings.map(heading => (
                    <TableOfContents.Item
                      key={heading.id}
                      active={activeId === heading.id}
                      className={cn(
                        "leading-snug whitespace-normal break-words",
                        heading.level === 3 && "pl-5",
                        heading.level === 4 && "pl-7 text-xs"
                      )}
                      href={`#${heading.id}`}
                      onClick={() => selectSection(heading.id)}
                    >
                      {heading.text}
                    </TableOfContents.Item>
                  ))}
                </TableOfContents.List>
              </TableOfContents>
            )}

            <div className="border-kumo-hairline space-y-2 border-t pt-4 text-xs">
              <p className="text-kumo-strong font-medium">Resources</p>
              <ul className="space-y-1.5">
                <li>
                  <Link
                    className="text-kumo-subtle hover:text-kumo-default block no-underline"
                    to="/"
                  >
                    Interactive Playground
                  </Link>
                </li>
                <li>
                  <a
                    className="text-kumo-subtle hover:text-kumo-default block no-underline"
                    href={doc.markdownPath}
                    rel="noreferrer"
                    target="_blank"
                  >
                    Page as Markdown (.md)
                  </a>
                </li>
                <li>
                  <a
                    className="text-kumo-subtle hover:text-kumo-default block no-underline"
                    href="/llms-full.txt"
                    rel="noreferrer"
                    target="_blank"
                  >
                    Full LLM docs (llms-full.txt)
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
