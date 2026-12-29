import { Banner } from "@cloudflare/kumo/components/banner";
import { Button } from "@cloudflare/kumo/components/button";
import { Table } from "@cloudflare/kumo/components/table";
import { Tabs } from "@cloudflare/kumo/components/tabs";
import { CheckIcon, CopyIcon, HashIcon, InfoIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { Fragment, useState } from "react";
import { InlineCode } from "~/components/inline-code";
import type { DocBlock, DocListBlock, InlineNode } from "~/lib/docs-types";
import { cn, copyToClipboard, splitInternalHref } from "~/lib/utils";
import { useSyncedTab } from "./doc-tab-sync";

function renderInline(nodes: InlineNode[], keyPrefix: string) {
  return nodes.map((node, index) => {
    const key = `${keyPrefix}-${index}`;
    switch (node.type) {
      case "text": {
        return <Fragment key={key}>{node.value}</Fragment>;
      }
      case "code": {
        return <InlineCode key={key}>{node.value}</InlineCode>;
      }
      case "strong": {
        return (
          <strong key={key} className="text-kumo-strong font-semibold">
            {renderInline(node.children, key)}
          </strong>
        );
      }
      case "em": {
        return (
          <em key={key} className="italic">
            {renderInline(node.children, key)}
          </em>
        );
      }
      case "del": {
        return (
          <del key={key} className="text-kumo-subtle line-through">
            {renderInline(node.children, key)}
          </del>
        );
      }
      case "link": {
        const linkClass =
          "text-kumo-strong decoration-cf-orange/60 hover:decoration-cf-orange font-medium underline underline-offset-4 transition-colors";
        if (node.external) {
          return (
            <a key={key} className={linkClass} href={node.href} rel="noreferrer" target="_blank">
              {renderInline(node.children, key)}
            </a>
          );
        }
        if (node.href.startsWith("#")) {
          return (
            <a key={key} className={linkClass} href={node.href}>
              {renderInline(node.children, key)}
            </a>
          );
        }
        const { to, hash } = splitInternalHref(node.href);
        return (
          <Link key={key} className={linkClass} hash={hash} to={to}>
            {renderInline(node.children, key)}
          </Link>
        );
      }
    }
  });
}

function DocHeadingBlock({
  level,
  id,
  children
}: {
  level: 2 | 3 | 4;
  id: string;
  children: InlineNode[];
}) {
  const [copied, setCopied] = useState(false);

  const onCopyAnchor = async () => {
    const url = `${window.location.origin}${window.location.pathname}#${id}`;
    if (await copyToClipboard(url)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };

  const Tag = level === 2 ? "h2" : level === 3 ? "h3" : "h4";
  const headingClass =
    level === 2
      ? "text-kumo-strong border-kumo-hairline mt-10 mb-4 scroll-mt-24 border-t pt-8 text-xl font-semibold tracking-tight first:mt-0 first:border-t-0 first:pt-0"
      : level === 3
        ? "text-kumo-strong mt-8 mb-3 scroll-mt-24 text-lg font-semibold tracking-tight"
        : "text-kumo-strong mt-6 mb-2 scroll-mt-24 text-base font-semibold";

  return (
    <Tag className={cn("group flex items-center gap-2", headingClass)} id={id}>
      <span>{renderInline(children, `h-${id}`)}</span>
      <a
        aria-label={`Link to section ${id}`}
        className="text-kumo-subtle hover:text-cf-orange focus-visible:text-cf-orange inline-flex shrink-0 items-center rounded p-1 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
        href={`#${id}`}
        onClick={() => {
          void onCopyAnchor();
        }}
      >
        {copied ? <CheckIcon size={15} /> : <HashIcon size={15} />}
      </a>
    </Tag>
  );
}

function DocCodeBlock({ lang, code, html }: { lang: string; code: string; html: string }) {
  const [copied, setCopied] = useState(false);

  const onCopy = async () => {
    if (!(await copyToClipboard(code))) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="ring-kumo-line bg-kumo-tint dark:bg-kumo-neutral-1000 my-5 overflow-hidden rounded-lg ring">
      <div className="border-kumo-hairline flex items-center justify-between border-b px-3.5 py-1.5">
        <span className="text-kumo-subtle font-mono text-xs">{lang}</span>
        <Button
          aria-label={`Copy ${lang} code`}
          icon={copied ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
          size="sm"
          variant="ghost"
          onClick={onCopy}
        >
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
      <div
        className="kumo-shiki overflow-x-auto p-4 font-mono text-[13.5px] leading-6"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
}

function DocList({ block, keyPrefix }: { block: DocListBlock; keyPrefix: string }) {
  const Tag = block.ordered ? "ol" : "ul";
  return (
    <Tag
      className={cn(
        "text-kumo-default my-4 space-y-2 pl-6 text-[15px] leading-7",
        block.ordered ? "list-decimal" : "list-disc"
      )}
    >
      {block.items.map((item, idx) => (
        <li
          key={`${keyPrefix}-li-${idx}`}
          className="pl-1 [&>div>p:first-child]:mt-0 [&>div>p:last-child]:mb-0"
        >
          <DocRenderer blocks={item.blocks} keyPrefix={`${keyPrefix}-li-${idx}`} />
        </li>
      ))}
    </Tag>
  );
}

function DocTabsBlock({
  syncKey,
  items,
  keyPrefix
}: {
  syncKey: string | null;
  items: Array<{ label: string; value: string; blocks: DocBlock[] }>;
  keyPrefix: string;
}) {
  const validValues = items.map(item => item.value);
  const [activeValue, setActiveValue] = useSyncedTab(syncKey, items[0]?.value ?? "", validValues);
  const activeItem = items.find(item => item.value === activeValue) ?? items[0];

  return (
    <div className="my-5">
      <div className="border-kumo-hairline border-b">
        <Tabs
          aria-label="Code options"
          indicatorClassName="bg-cf-orange"
          tabs={items.map(item => ({ value: item.value, label: item.label }))}
          value={activeItem?.value}
          variant="underline"
          onValueChange={setActiveValue}
        />
      </div>
      {activeItem && (
        <div className="pt-1">
          <DocRenderer blocks={activeItem.blocks} keyPrefix={`${keyPrefix}-${activeItem.value}`} />
        </div>
      )}
    </div>
  );
}

function DocTableBlock({
  headers,
  rows,
  keyPrefix
}: {
  headers: InlineNode[][];
  rows: InlineNode[][][];
  keyPrefix: string;
}) {
  const descriptionIndex = headers.findIndex(cell =>
    cell.some(
      node =>
        (node.type === "text" && node.value.toLowerCase().includes("description")) ||
        (node.type === "strong" &&
          node.children.some(
            child => child.type === "text" && child.value.toLowerCase().includes("description")
          ))
    )
  );

  return (
    <div className="ring-kumo-line my-6 overflow-x-auto rounded-lg ring">
      <Table>
        <Table.Header>
          <Table.Row>
            {headers.map((header, index) => (
              <Table.Head key={`${keyPrefix}-th-${index}`} className="whitespace-nowrap">
                {renderInline(header, `${keyPrefix}-th-${index}`)}
              </Table.Head>
            ))}
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {rows.map((row, rowIndex) => (
            <Table.Row key={`${keyPrefix}-tr-${rowIndex}`}>
              {row.map((cell, cellIndex) => {
                const isFirst = cellIndex === 0;
                const isDesc = cellIndex === descriptionIndex;
                return (
                  <Table.Cell
                    key={`${keyPrefix}-td-${rowIndex}-${cellIndex}`}
                    className={cn(
                      "align-top text-sm leading-6",
                      isFirst && "text-kumo-strong font-medium whitespace-nowrap",
                      !isFirst && !isDesc && "text-kumo-subtle whitespace-nowrap",
                      isDesc && "text-kumo-default min-w-[260px]"
                    )}
                  >
                    {renderInline(cell, `${keyPrefix}-td-${rowIndex}-${cellIndex}`)}
                  </Table.Cell>
                );
              })}
            </Table.Row>
          ))}
        </Table.Body>
      </Table>
    </div>
  );
}

export function DocRenderer({
  blocks,
  keyPrefix = "doc"
}: {
  blocks: DocBlock[];
  keyPrefix?: string;
}) {
  return (
    <div>
      {blocks.map((block, index) => {
        const key = `${keyPrefix}-b-${index}`;
        switch (block.type) {
          case "heading": {
            return (
              <DocHeadingBlock key={key} id={block.id} level={block.level}>
                {block.children}
              </DocHeadingBlock>
            );
          }
          case "paragraph": {
            return (
              <p key={key} className="text-kumo-default my-4 text-[15px] leading-7">
                {renderInline(block.children, key)}
              </p>
            );
          }
          case "list": {
            return <DocList key={key} block={block} keyPrefix={key} />;
          }
          case "blockquote": {
            return (
              <blockquote
                key={key}
                className="border-kumo-line text-kumo-subtle my-5 border-l-2 pl-4 [&>div>p]:my-2"
              >
                <DocRenderer blocks={block.blocks} keyPrefix={key} />
              </blockquote>
            );
          }
          case "hr": {
            return <hr key={key} className="border-kumo-hairline my-8" />;
          }
          case "code": {
            return <DocCodeBlock key={key} code={block.code} html={block.html} lang={block.lang} />;
          }
          case "table": {
            return (
              <DocTableBlock key={key} headers={block.headers} keyPrefix={key} rows={block.rows} />
            );
          }
          case "info": {
            return (
              <Banner
                key={key}
                className="my-6"
                description={
                  <div className="space-y-2 text-sm leading-6 [&_p]:my-0">
                    <DocRenderer blocks={block.blocks} keyPrefix={key} />
                  </div>
                }
                icon={<InfoIcon className="mt-0.5 shrink-0" size={18} />}
                variant="default"
              />
            );
          }
          case "tabs": {
            return (
              <DocTabsBlock key={key} items={block.items} keyPrefix={key} syncKey={block.syncKey} />
            );
          }
        }
      })}
    </div>
  );
}
