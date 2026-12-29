import { Link as KumoLink } from "@cloudflare/kumo/components/link";
import { CheckIcon, CopyIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { navGroups, NPM_URL, REPO_URL } from "~/lib/constants";
import { docNavGroups } from "virtual:docs-nav";
import { useMediaQuery } from "~/lib/use-media-query";
import { cn, copyToClipboard } from "~/lib/utils";

interface SidebarProps {
  mobileNavExpanded: boolean;
  onClose: () => void;
}

const INSTALL_COMMAND = "npm i @marsidev/react-turnstile";

const SIDEBAR_GROUPS = [navGroups[0], ...docNavGroups, navGroups[1]];

/** The whole row is the copy target, sized so the full command stays visible. */
function InstallCommand() {
  const [copied, setCopied] = useState(false);

  const onCopy = async () => {
    if (!(await copyToClipboard(INSTALL_COMMAND))) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <button
      aria-label="Copy install command"
      className="ring-kumo-line hover:bg-kumo-tint flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 ring"
      type="button"
      onClick={onCopy}
    >
      <code className="text-kumo-strong font-mono text-[11px] whitespace-nowrap">
        {INSTALL_COMMAND}
      </code>
      {copied ? (
        <CheckIcon className="text-kumo-subtle shrink-0" size={14} />
      ) : (
        <CopyIcon className="text-kumo-subtle shrink-0" size={14} />
      )}
    </button>
  );
}

export function Sidebar({ mobileNavExpanded, onClose }: SidebarProps) {
  const isDesktop = useMediaQuery("(min-width: 1024px)");

  return (
    <aside
      id="site-sidebar"
      // Off-canvas on small screens: remove the hidden menu from the tab order.
      inert={!isDesktop && !mobileNavExpanded}
      className={cn(
        "border-kumo-line bg-kumo-base fixed top-16 bottom-0 left-0 z-10 flex w-72 -translate-x-full flex-col justify-between overflow-y-auto border-r px-4 py-6 transition-transform lg:translate-x-0",
        { "translate-x-0 shadow-lg": mobileNavExpanded }
      )}
    >
      <nav aria-label="Sidebar" className="flex flex-col gap-5 pb-6">
        {SIDEBAR_GROUPS.map((group, groupIndex) => (
          <div key={group.title ?? groupIndex}>
            {group.title && (
              <p className="text-kumo-subtle px-2.5 pb-1 text-xs font-medium">{group.title}</p>
            )}
            <ul className="flex flex-col gap-0.5 text-sm">
              {group.pages.map(page => (
                <li key={page.href}>
                  <Link
                    activeOptions={{ exact: page.href === "/" || page.href === "/docs" }}
                    activeProps={{ className: "bg-kumo-tint text-kumo-strong font-medium" }}
                    className="text-kumo-default hover:bg-kumo-tint block rounded-md px-2.5 py-1.5 no-underline transition-colors"
                    to={page.href}
                    onClick={onClose}
                  >
                    {page.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <footer className="border-kumo-hairline flex flex-col gap-3 border-t pt-4">
        <InstallCommand />
        <div className="text-kumo-subtle flex items-center justify-between text-xs">
          <KumoLink
            className="font-mono"
            href={`${REPO_URL}/releases`}
            rel="noreferrer"
            target="_blank"
          >
            v{__LIB_VERSION__}
          </KumoLink>
          <div className="flex gap-3">
            <KumoLink href="/llms.txt" rel="noreferrer" target="_blank">
              llms.txt
            </KumoLink>
            <KumoLink href={NPM_URL} rel="noreferrer" target="_blank">
              npm
            </KumoLink>
            <KumoLink href="https://github.com/marsidev" rel="noreferrer" target="_blank">
              @marsidev
            </KumoLink>
          </div>
        </div>
      </footer>
    </aside>
  );
}
