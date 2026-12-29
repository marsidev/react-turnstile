import { Button } from "@cloudflare/kumo/components/button";
import { ButtonGroup } from "@cloudflare/kumo/components/button-group";
import { DropdownMenu } from "@cloudflare/kumo/components/dropdown";
import {
  BookOpenIcon,
  CaretDownIcon,
  ChatCircleTextIcon,
  CheckIcon,
  CopyIcon,
  FileTextIcon,
  PencilSimpleIcon,
  SparkleIcon
} from "@phosphor-icons/react";
import { useState } from "react";
import { githubEditUrl } from "~/lib/constants";
import type { DocPage } from "~/lib/docs-types";
import { SITE_URL } from "~/lib/seo";
import { copyToClipboard } from "~/lib/utils";

export function DocActions({ doc }: { doc: DocPage }) {
  const [copied, setCopied] = useState(false);

  const markdownUrl = `${SITE_URL}${doc.markdownPath}`;
  const editUrl = githubEditUrl(doc.sourceFile);
  const aiPrompt = `Read ${markdownUrl} so I can ask questions about @marsidev/react-turnstile (${doc.title}).`;
  const claudeUrl = `https://claude.ai/new?q=${encodeURIComponent(aiPrompt)}`;
  const chatGptUrl = `https://chatgpt.com/?q=${encodeURIComponent(aiPrompt)}`;

  const onCopy = async () => {
    if (!(await copyToClipboard(doc.markdown))) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <ButtonGroup aria-label="Page actions">
      <Button
        data-testid="copy-page-button"
        icon={copied ? <CheckIcon size={15} /> : <CopyIcon size={15} />}
        size="sm"
        variant="secondary"
        onClick={onCopy}
      >
        {copied ? "Copied" : "Copy page"}
      </Button>

      <DropdownMenu>
        <DropdownMenu.Trigger
          render={
            <Button
              aria-label="More page options"
              data-testid="page-actions-menu-trigger"
              shape="square"
              size="sm"
              variant="secondary"
            >
              <CaretDownIcon size={14} />
            </Button>
          }
        />
        <DropdownMenu.Content align="end" className="w-56">
          <DropdownMenu.Item icon={CopyIcon} onClick={onCopy}>
            Copy page as Markdown
          </DropdownMenu.Item>
          <DropdownMenu.LinkItem
            href={doc.markdownPath}
            icon={FileTextIcon}
            rel="noreferrer"
            target="_blank"
          >
            View as Markdown
          </DropdownMenu.LinkItem>
          <DropdownMenu.LinkItem
            href={editUrl}
            icon={PencilSimpleIcon}
            rel="noreferrer"
            target="_blank"
          >
            Edit page on GitHub
          </DropdownMenu.LinkItem>
          <DropdownMenu.Separator />
          <DropdownMenu.LinkItem
            href={claudeUrl}
            icon={SparkleIcon}
            rel="noreferrer"
            target="_blank"
          >
            Open in Claude
          </DropdownMenu.LinkItem>
          <DropdownMenu.LinkItem
            href={chatGptUrl}
            icon={ChatCircleTextIcon}
            rel="noreferrer"
            target="_blank"
          >
            Open in ChatGPT
          </DropdownMenu.LinkItem>
          <DropdownMenu.LinkItem
            href="/llms-full.txt"
            icon={BookOpenIcon}
            rel="noreferrer"
            target="_blank"
          >
            View llms-full.txt
          </DropdownMenu.LinkItem>
        </DropdownMenu.Content>
      </DropdownMenu>
    </ButtonGroup>
  );
}
