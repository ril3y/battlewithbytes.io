"use client";

import { useState, useMemo } from "react";
import type { BoardIndexEntry } from "../../lib/registry/types";
import { withBasePath } from "@battlewithbytes/utils";
import { CircuitBoard, Search } from "lucide-react";
import { Button, Input, Select } from "@battlewithbytes/ui";

interface BoardBrowserProps {
  boards: BoardIndexEntry[];
  onSelect: (board: BoardIndexEntry) => void;
}

export function BoardBrowser({ boards, onSelect }: BoardBrowserProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedVendor, setSelectedVendor] = useState<string | null>(null);
  const [selectedFeature, setSelectedFeature] = useState<string | null>(null);

  // Extract unique vendors and features
  const vendors = useMemo(() => {
    const vendorSet = new Set(boards.map((b) => b.vendor));
    return Array.from(vendorSet).sort();
  }, [boards]);

  const features = useMemo(() => {
    const featureSet = new Set<string>();
    boards.forEach((b) => b.features?.forEach((f) => featureSet.add(f)));
    return Array.from(featureSet).sort();
  }, [boards]);

  // Filter boards
  const filteredBoards = useMemo(() => {
    return boards.filter((board) => {
      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesName = board.name.toLowerCase().includes(query);
        const matchesVendor = board.vendor.toLowerCase().includes(query);
        const matchesTags = board.tags?.some((t) =>
          t.toLowerCase().includes(query),
        );
        if (!matchesName && !matchesVendor && !matchesTags) return false;
      }

      // Vendor filter
      if (selectedVendor && board.vendor !== selectedVendor) return false;

      // Feature filter
      if (selectedFeature && !board.features?.includes(selectedFeature))
        return false;

      return true;
    });
  }, [boards, searchQuery, selectedVendor, selectedFeature]);

  const clearFilters = () => {
    setSearchQuery("");
    setSelectedVendor(null);
    setSelectedFeature(null);
  };

  const hasActiveFilters = searchQuery || selectedVendor || selectedFeature;

  return (
    <div className="py-5">
      <h3 className="mb-2 font-mono text-lg font-semibold text-ink">
        Select your board
      </h3>
      <p className="mb-5 text-sm text-ink-muted">
        Choose the specific development board you&apos;re using
      </p>

      {/* Filters */}
      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative min-w-[200px] flex-1">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-faint"
          />
          <Input
            type="text"
            aria-label="Search boards"
            placeholder="Search boards..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>

        <Select
          aria-label="Vendor"
          value={selectedVendor || ""}
          onChange={(e) => setSelectedVendor(e.target.value || null)}
          wrapperClassName="w-auto min-w-[140px]"
        >
          <option value="">All vendors</option>
          {vendors.map((vendor) => (
            <option key={vendor} value={vendor}>
              {vendor.charAt(0).toUpperCase() + vendor.slice(1)}
            </option>
          ))}
        </Select>

        <Select
          aria-label="Feature"
          value={selectedFeature || ""}
          onChange={(e) => setSelectedFeature(e.target.value || null)}
          wrapperClassName="w-auto min-w-[140px]"
        >
          <option value="">All features</option>
          {features.map((feature) => (
            <option key={feature} value={feature}>
              {feature}
            </option>
          ))}
        </Select>

        {hasActiveFilters && (
          <Button variant="secondary" className="h-9" onClick={clearFilters}>
            Clear filters
          </Button>
        )}
      </div>

      {/* Results count */}
      <div className="mb-4 font-mono text-xs text-ink-faint">
        {filteredBoards.length} board{filteredBoards.length !== 1 ? "s" : ""}{" "}
        found
      </div>

      {/* Board Grid */}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4">
        {filteredBoards.length === 0 ? (
          <div className="col-span-full px-6 py-12 text-center text-ink-faint">
            <p>No boards match your filters</p>
            {hasActiveFilters && (
              <Button
                variant="secondary"
                className="mt-3"
                onClick={clearFilters}
              >
                Clear all filters
              </Button>
            )}
          </div>
        ) : (
          filteredBoards.map((board) => (
            <button
              key={board.id}
              type="button"
              data-ui="button"
              className="flex cursor-pointer flex-col overflow-hidden rounded-panel border border-line-strong bg-surface-2 text-left transition-colors hover:border-accent"
              onClick={() => onSelect(board)}
            >
              <div className="flex h-[140px] items-center justify-center overflow-hidden bg-ground">
                {board.thumbnail ? (
                  // eslint-disable-next-line @next/next/no-img-element -- static export + images.unoptimized, and `board.thumbnail` may be an arbitrary remote URL from the board registry, which next/image would reject without a remotePatterns entry
                  <img
                    src={
                      board.thumbnail.startsWith("/")
                        ? withBasePath(board.thumbnail)
                        : board.thumbnail
                    }
                    alt={board.name}
                    className="size-full object-contain p-3"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = "none";
                    }}
                  />
                ) : (
                  <CircuitBoard
                    aria-hidden="true"
                    strokeWidth={1.5}
                    className="size-16 text-line-strong"
                  />
                )}
              </div>
              <div className="flex flex-col gap-1.5 p-4">
                <div className="font-mono text-sm font-semibold leading-snug text-ink">
                  {board.name}
                </div>
                <div className="text-xs capitalize text-ink-faint">
                  {board.vendor}
                </div>
                {board.features && board.features.length > 0 && (
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {board.features.slice(0, 3).map((feature) => (
                      <span
                        key={feature}
                        className="rounded-control bg-accent/10 px-2 py-0.5 font-mono text-[11px] text-accent"
                      >
                        {feature}
                      </span>
                    ))}
                    {board.features.length > 3 && (
                      <span className="rounded-control bg-surface-3 px-2 py-0.5 font-mono text-[11px] text-ink-faint">
                        +{board.features.length - 3}
                      </span>
                    )}
                  </div>
                )}
                {board.exampleCount !== undefined && board.exampleCount > 0 && (
                  <div className="mt-1 font-mono text-xs text-info">
                    {board.exampleCount} example
                    {board.exampleCount !== 1 ? "s" : ""}
                  </div>
                )}
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
