import { Button, LinkButton } from "@cloudflare/kumo/components/button";
import { GithubLogoIcon, ListIcon, MagnifyingGlassIcon, StarIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { REPO_URL } from "~/lib/constants";
import { formatStars, useGithubStars } from "~/lib/use-github-stars";
import { ThemeToggle } from "./theme-toggle";

interface HeaderProps {
  mobileNavExpanded: boolean;
  onToggleMobileNav: () => void;
  onOpenSearch: () => void;
}

const preloadSearch = () => {
  void import("~/components/search-command");
};

export function Header({ mobileNavExpanded, onToggleMobileNav, onOpenSearch }: HeaderProps) {
  const stars = useGithubStars();

  return (
    <header className="border-kumo-line bg-kumo-base/80 sticky top-0 z-20 border-b backdrop-blur">
      <div className="flex h-16 items-center gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-4">
          <Link className="text-kumo-strong rounded-md px-2 py-1 no-underline" to="/">
            <span className="truncate text-base font-semibold sm:text-lg">React Turnstile</span>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-1 sm:flex">
            <Link
              activeOptions={{ exact: true }}
              activeProps={{ className: "bg-kumo-tint text-kumo-strong font-medium" }}
              className="text-kumo-subtle hover:bg-kumo-tint hover:text-kumo-strong rounded-md px-2.5 py-1.5 text-sm no-underline transition-colors"
              to="/"
            >
              Playground
            </Link>
            <Link
              activeProps={{ className: "bg-kumo-tint text-kumo-strong font-medium" }}
              className="text-kumo-subtle hover:bg-kumo-tint hover:text-kumo-strong rounded-md px-2.5 py-1.5 text-sm no-underline transition-colors"
              to="/docs"
            >
              Docs
            </Link>
          </nav>
        </div>

        <div className="flex flex-1 items-center justify-end gap-1.5">
          <button
            aria-label="Open search"
            className="ring-kumo-line hover:bg-kumo-tint text-kumo-subtle hidden h-9 w-56 cursor-pointer items-center justify-between gap-2 rounded-lg px-3 text-sm ring transition-colors md:flex"
            data-testid="search-trigger"
            type="button"
            onClick={onOpenSearch}
            onFocus={preloadSearch}
            onMouseEnter={preloadSearch}
          >
            <span className="flex items-center gap-2">
              <MagnifyingGlassIcon size={15} />
              <span>Search docs...</span>
            </span>
            <kbd className="ring-kumo-line bg-kumo-elevated rounded px-1.5 py-0.5 font-mono text-[11px] ring">
              ⌘K
            </kbd>
          </button>

          <div className="flex items-center md:hidden">
            <Button
              aria-label="Open search"
              shape="square"
              variant="ghost"
              onClick={onOpenSearch}
              onFocus={preloadSearch}
              onMouseEnter={preloadSearch}
            >
              <MagnifyingGlassIcon size={18} />
            </Button>
          </div>

          <LinkButton
            external
            aria-label="Star marsidev/react-turnstile on GitHub"
            href={REPO_URL}
            variant="ghost"
          >
            <GithubLogoIcon size={20} />
            <span className="hidden font-mono text-xs lg:inline">marsidev/react-turnstile</span>
            {stars !== null && (
              <span className="text-kumo-subtle flex items-center gap-1 text-xs">
                <StarIcon size={14} />
                {formatStars(stars)}
              </span>
            )}
          </LinkButton>

          <ThemeToggle />

          <div className="flex items-center lg:hidden">
            <Button
              aria-controls="site-sidebar"
              aria-expanded={mobileNavExpanded}
              aria-label="Toggle menu visibility"
              shape="square"
              variant="ghost"
              onClick={onToggleMobileNav}
            >
              <ListIcon size={20} />
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}
