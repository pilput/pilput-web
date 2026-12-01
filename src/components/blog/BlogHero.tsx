"use client";

import { Search, X } from "lucide-react";
import { cn } from "cn";

interface BlogHeroProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  handleClearSearch: () => void;
  trendingTags: string[];
  onTagClick: (tag: string) => void;
  total: number;
  currentPage: number;
  totalPages: number;
}

/** Filter pill matching the design-system "Tag" component (Default / Active). */
const tagPillClass =
  "inline-flex min-h-8 items-center rounded-full border px-3 py-1 text-xs font-medium transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 " +
  "border-border bg-secondary text-foreground hover:border-primary/30 hover:text-primary " +
  "aria-pressed:border-primary/20 aria-pressed:bg-primary/10 aria-pressed:text-primary";

const BlogHero = ({
  searchQuery,
  setSearchQuery,
  handleClearSearch,
  trendingTags,
  onTagClick,
  total,
  currentPage,
  totalPages,
}: BlogHeroProps) => {
  const tags = Array.isArray(trendingTags) ? trendingTags.slice(0, 8) : [];

  return (
    <header className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 md:pt-16">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-primary">
            The pilput blog
          </p>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-foreground">
            Latest stories
          </h1>
          <p className="max-w-xl text-base md:text-lg text-muted-foreground">
            New writing from the community, newest first. Essays, guides and
            notes on code, money and craft.
          </p>
        </div>

        <div role="search" className="relative w-full md:w-90 shrink-0">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 size-4 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            enterKeyHint="search"
            placeholder="Search articles, topics, or keywords..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-11 w-full rounded-full border border-border bg-card pl-11 pr-11 text-base sm:text-sm text-foreground shadow-xs placeholder:text-muted-foreground transition-colors duration-200 focus:outline-none focus:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-search-cancel-button]:hidden"
            aria-label="Search blog posts"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={handleClearSearch}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
              aria-label="Clear search"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2" aria-label="Filter by topic">
          <button
            type="button"
            onClick={handleClearSearch}
            aria-pressed={!searchQuery}
            className={tagPillClass}
          >
            All
          </button>
          {tags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => onTagClick(tag)}
              aria-pressed={searchQuery === tag}
              className={tagPillClass}
            >
              #{tag}
            </button>
          ))}
        </div>

        <p
          className={cn(
            "shrink-0 text-xs font-medium text-muted-foreground",
            !total && "invisible"
          )}
          role="status"
          aria-live="polite"
        >
          <span className="text-foreground">{total.toLocaleString()} stories</span>
          {" · "}Page {currentPage + 1} of {totalPages}
        </p>
      </div>
    </header>
  );
};

export default BlogHero;
