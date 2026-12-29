import { CommandPalette, type HighlightRange } from "@cloudflare/kumo/components/command-palette";
import {
  BookOpenIcon,
  CodeIcon,
  FileTextIcon,
  GithubLogoIcon,
  HashIcon,
  PlayIcon,
  TerminalWindowIcon
} from "@phosphor-icons/react";
import { useNavigate } from "@tanstack/react-router";
import Fuse, { type RangeTuple } from "fuse.js";
import { useMemo, useRef, useState } from "react";
import { searchEntries } from "virtual:docs-search";
import { REPO_URL } from "~/lib/constants";
import type { SearchEntry } from "~/lib/docs-types";
import { splitInternalHref } from "~/lib/utils";

interface PaletteItem {
  id: string;
  title: string;
  breadcrumbs?: string[];
  description?: string;
  href: string;
  external?: boolean;
  kind: SearchEntry["kind"] | "resource";
  titleHighlights?: HighlightRange[];
  breadcrumbHighlights?: HighlightRange[][];
}

interface PaletteGroup {
  label: string;
  items: PaletteItem[];
}

const DEFAULT_GROUPS: PaletteGroup[] = [
  {
    label: "Navigate",
    items: [
      {
        id: "quick:docs",
        title: "Getting started",
        breadcrumbs: ["Documentation"],
        description: "Install and configure @marsidev/react-turnstile",
        href: "/docs",
        kind: "page"
      },
      {
        id: "quick:props",
        title: "Props & render options",
        breadcrumbs: ["Documentation"],
        description: "Component props, options, scriptOptions, and onError",
        href: "/docs/props",
        kind: "page"
      },
      {
        id: "quick:server",
        title: "Validating a token",
        breadcrumbs: ["Guides"],
        description: "Server-side verification with verifyTurnstileToken",
        href: "/docs/validating-a-token",
        kind: "page"
      },
      {
        id: "quick:playground",
        title: "Interactive Playground",
        breadcrumbs: ["Playground"],
        description: "Configure the widget and validate live tokens",
        href: "/",
        kind: "playground"
      }
    ]
  },
  {
    label: "Resources",
    items: [
      {
        id: "res:llms",
        title: "llms.txt",
        description: "Markdown index for AI assistants",
        href: "/llms.txt",
        external: true,
        kind: "resource"
      },
      {
        id: "res:llms-full",
        title: "llms-full.txt",
        description: "Complete single-file Markdown documentation",
        href: "/llms-full.txt",
        external: true,
        kind: "resource"
      },
      {
        id: "res:github",
        title: "marsidev/react-turnstile",
        description: "View source code on GitHub",
        href: REPO_URL,
        external: true,
        kind: "resource"
      }
    ]
  }
];

const fuse = new Fuse(searchEntries, {
  includeMatches: true,
  includeScore: true,
  ignoreLocation: true,
  threshold: 0.35,
  minMatchCharLength: 2,
  keys: [
    { name: "title", weight: 3.5 },
    { name: "breadcrumbs", weight: 1.4 },
    { name: "description", weight: 1.1 },
    { name: "searchText", weight: 0.7 }
  ]
});

function toHighlightRanges(indices?: readonly RangeTuple[]): HighlightRange[] | undefined {
  if (!indices || indices.length === 0) return undefined;
  return indices.map(([start, end]) => [start, end]);
}

function itemIcon(kind: PaletteItem["kind"]) {
  switch (kind) {
    case "page": {
      return <BookOpenIcon size={16} />;
    }
    case "section": {
      return <HashIcon size={16} />;
    }
    case "api": {
      return <CodeIcon size={16} />;
    }
    case "playground":
    case "demo": {
      return <PlayIcon size={16} />;
    }
    case "resource": {
      return <FileTextIcon size={16} />;
    }
  }
}

export function SearchCommand({
  open,
  onOpenChange
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const portalRef = useRef<HTMLDivElement>(null);

  const groups = useMemo<PaletteGroup[]>(() => {
    const trimmed = query.trim();
    if (!trimmed) return DEFAULT_GROUPS;

    const results = fuse.search(trimmed, { limit: 18 });
    if (results.length === 0) return [];

    const groupBuckets = new Map<
      string,
      { label: string; bestScore: number; items: PaletteItem[] }
    >();
    const addToBucket = (label: string, score: number, item: PaletteItem) => {
      const existing = groupBuckets.get(label);
      if (existing) {
        existing.bestScore = Math.min(existing.bestScore, score);
        existing.items.push(item);
      } else {
        groupBuckets.set(label, { label, bestScore: score, items: [item] });
      }
    };

    for (const result of results) {
      const entry = result.item;
      const score = result.score ?? 1;
      const titleMatch = result.matches?.find(match => match.key === "title");
      const breadcrumbMatches = result.matches?.filter(match => match.key === "breadcrumbs") ?? [];
      const breadcrumbHighlights =
        breadcrumbMatches.length > 0
          ? entry.breadcrumbs.map((_, index) => {
              const matched = breadcrumbMatches.find(match => match.refIndex === index);
              return toHighlightRanges(matched?.indices) ?? [];
            })
          : undefined;

      const item: PaletteItem = {
        id: entry.id,
        title: entry.title,
        breadcrumbs: entry.breadcrumbs,
        description: entry.description,
        href: entry.href,
        kind: entry.kind,
        titleHighlights: toHighlightRanges(titleMatch?.indices),
        breadcrumbHighlights
      };

      if (entry.kind === "api") addToBucket("Props, Options & Methods", score, item);
      else if (entry.kind === "section") addToBucket("Sections", score, item);
      else addToBucket("Pages & Playground", score, item);
    }

    // Lower Fuse.js score = stronger match, so float the best matching group to the top.
    return [...groupBuckets.values()]
      .toSorted((a, b) => a.bestScore - b.bestScore)
      .map(({ label, items }) => ({ label, items }));
  }, [query]);

  const openItem = (item: PaletteItem, newTab = false) => {
    onOpenChange(false);
    if (item.external || newTab) {
      window.open(item.href, "_blank", "noopener,noreferrer");
      return;
    }

    const { to, hash } = splitInternalHref(item.href);
    void navigate({ to, hash });
  };

  return (
    <>
      <div ref={portalRef} className="relative z-50" />
      <CommandPalette.Root<PaletteGroup, PaletteItem>
        container={portalRef}
        filter={() => true}
        getSelectableItems={allGroups => allGroups.flatMap(group => group.items)}
        items={groups}
        itemToStringValue={group => group.label}
        open={open}
        value={query}
        onOpenChange={onOpenChange}
        onOpenChangeComplete={isOpen => {
          if (!isOpen) setQuery("");
        }}
        onSelect={(item, { newTab }) => openItem(item, newTab)}
        onValueChange={setQuery}
      >
        <CommandPalette.Input
          aria-label="Search documentation"
          placeholder="Search docs, props, methods, or guides..."
        />
        <CommandPalette.List className="max-h-[60vh]">
          <CommandPalette.Results>
            {(group: PaletteGroup) => (
              <CommandPalette.Group key={group.label} items={group.items}>
                <CommandPalette.GroupLabel>{group.label}</CommandPalette.GroupLabel>
                <CommandPalette.Items>
                  {(item: PaletteItem) => (
                    <CommandPalette.ResultItem
                      key={item.id}
                      breadcrumbHighlights={item.breadcrumbHighlights}
                      breadcrumbs={item.breadcrumbs}
                      description={item.description}
                      external={item.external}
                      icon={
                        item.id === "res:github" ? (
                          <GithubLogoIcon size={16} />
                        ) : item.kind === "resource" ? (
                          <TerminalWindowIcon size={16} />
                        ) : (
                          itemIcon(item.kind)
                        )
                      }
                      title={item.title}
                      titleHighlights={item.titleHighlights}
                      value={item}
                      onClick={event => openItem(item, event.metaKey || event.ctrlKey)}
                    />
                  )}
                </CommandPalette.Items>
              </CommandPalette.Group>
            )}
          </CommandPalette.Results>
          <CommandPalette.Empty>No matching docs, props, or guides.</CommandPalette.Empty>
        </CommandPalette.List>
        <CommandPalette.Footer>
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span>↵ Open</span>
            <span>Esc Close</span>
          </div>
          <span>⌘K</span>
        </CommandPalette.Footer>
      </CommandPalette.Root>
    </>
  );
}
