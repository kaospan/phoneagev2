import React, { useMemo, useState } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  DIFFICULTY_TIERS,
  DIFFICULTY_TIER_LABELS,
  getLabLevels,
  type DifficultyTier,
  type LevelRange,
  type LevelPickerFilters,
  type SolvedFilter,
  applyLevelFilters,
  type LabLevelSummary,
} from "@/lib/algorithms-lab";
import { LevelCanvas } from "./LevelCanvas";

export interface LevelPickerProps {
  selectedLevelId: number | null;
  onSelect: (id: number) => void;
  solvedLevels: Set<number>;
  filters: LevelPickerFilters;
  onFiltersChange: (filters: LevelPickerFilters) => void;
}

const RANGE_OPTIONS: { value: LevelRange; label: string }[] = [
  { value: "all", label: "All (1 – 200)" },
  { value: "1-100", label: "1 – 100" },
  { value: "101-200", label: "101 – 200" },
];

const SOLVED_OPTIONS: { value: SolvedFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "solved", label: "Solved" },
  { value: "unsolved", label: "Unsolved" },
];

/** Auto-fill (rather than fixed breakpoint-count) columns: this grid is rendered both full-width
 *  (single range selected) and at half-width side by side (both ranges — see showTwoColumns
 *  below), and a fixed lg:grid-cols-5 tuned for the full-width case would overpack the half-width
 *  case. minmax(90px, 1fr) fits as many thumbnails as the *actual* available width allows either
 *  way; LevelCanvas's own responsive sizing (width:100%, maxWidth) keeps thumbnails crisp within it. */
const LevelThumbnailGrid: React.FC<{
  levels: LabLevelSummary[];
  selectedLevelId: number | null;
  solvedLevels: Set<number>;
  onSelect: (id: number) => void;
  emptyMessage: string;
}> = ({ levels, selectedLevelId, solvedLevels, onSelect, emptyMessage }) => (
  <div className="grid grid-cols-[repeat(auto-fill,minmax(90px,1fr))] gap-3">
    {levels.map((level) => {
      const active = level.id === selectedLevelId;
      return (
        <button
          key={level.id}
          type="button"
          onClick={() => onSelect(level.id)}
          aria-pressed={active}
          title={level.highlightNote ?? `Level ${level.id}`}
          className={cn(
            "flex min-w-0 flex-col items-center gap-1 rounded-md border p-1.5 transition-colors",
            active ? "border-primary ring-1 ring-primary" : "border-border hover:border-muted-foreground/50",
          )}
        >
          <LevelCanvas
            grid={level.grid}
            cavePos={level.cavePos}
            playerStart={level.playerStart}
            width={104}
            height={66}
          />
          <div className="flex flex-wrap items-center justify-center gap-1">
            <span className="font-mono text-xs">#{level.id}</span>
            {level.highlighted && (
              <Badge variant="outline" className="px-1 py-0 text-[9px] leading-4">
                {level.highlighted === "bfs-explosion" ? "BFS explodes" : "known hard"}
              </Badge>
            )}
            {solvedLevels.has(level.id) && (
              <Badge variant="secondary" className="px-1 py-0 text-[9px] leading-4">
                solved
              </Badge>
            )}
          </div>
        </button>
      );
    })}
    {levels.length === 0 && <p className="col-span-full text-sm text-muted-foreground">{emptyMessage}</p>}
  </div>
);

export const LevelPicker: React.FC<LevelPickerProps> = ({
  selectedLevelId,
  onSelect,
  solvedLevels,
  filters,
  onFiltersChange,
}) => {
  const levels = useMemo(() => getLabLevels(), []);
  const selectedTierDefault = useMemo(
    () => levels.find((l) => l.id === selectedLevelId)?.tier ?? "beginner",
    // Only used to compute the initial tab; intentionally not re-run when selection changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const [activeTier, setActiveTier] = useState<DifficultyTier>(selectedTierDefault);

  const levelsInTier = useMemo(() => levels.filter((l) => l.tier === activeTier), [levels, activeTier]);
  const filteredLevels = useMemo(
    () => applyLevelFilters(levelsInTier, filters, solvedLevels),
    [levelsInTier, filters, solvedLevels],
  );

  // "Both" ranges renders as two side-by-side columns rather than one merged grid, so it's
  // always visually clear which half of the catalog (1-100 vs 101-200) a level belongs to.
  const showTwoColumns = filters.range === "all";
  const rangeA = useMemo(() => filteredLevels.filter((l) => l.id <= 100), [filteredLevels]);
  const rangeB = useMemo(() => filteredLevels.filter((l) => l.id >= 101), [filteredLevels]);

  const updateFilter = <K extends keyof LevelPickerFilters>(key: K, value: LevelPickerFilters[K]) => {
    onFiltersChange({ ...filters, [key]: value });
  };

  const hasActiveFilters = filters.range !== "all" || filters.solvedFilter !== "all";
  const clearFilters = () => onFiltersChange({ ...filters, range: "all", solvedFilter: "all" });

  return (
    <div className="space-y-3">
      <Tabs value={activeTier} onValueChange={(v) => setActiveTier(v as DifficultyTier)}>
        <TabsList>
          {DIFFICULTY_TIERS.map((tier) => (
            <TabsTrigger key={tier} value={tier}>
              {DIFFICULTY_TIER_LABELS[tier]}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Range</span>
          <div className="flex gap-1">
            {RANGE_OPTIONS.map((opt) => (
              <Button
                key={opt.value}
                size="sm"
                variant={filters.range === opt.value ? "default" : "outline"}
                className="h-7 px-2 text-xs"
                onClick={() => updateFilter("range", opt.value)}
              >
                {opt.label}
              </Button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Sort</span>
          <div className="flex gap-1">
            <Button
              size="sm"
              variant={filters.sortBy === "default" ? "default" : "outline"}
              className="h-7 px-2 text-xs"
              onClick={() => updateFilter("sortBy", "default")}
            >
              Default
            </Button>
            <Button
              size="sm"
              variant={filters.sortBy === "number" ? "default" : "outline"}
              className="h-7 px-2 text-xs"
              onClick={() => updateFilter("sortBy", "number")}
            >
              By number
            </Button>
          </div>
          <span className="ml-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Status</span>
          <div className="flex gap-1">
            {SOLVED_OPTIONS.map((opt) => (
              <Button
                key={opt.value}
                size="sm"
                variant={filters.solvedFilter === opt.value ? "default" : "outline"}
                className="h-7 px-2 text-xs"
                onClick={() => updateFilter("solvedFilter", opt.value)}
              >
                {opt.label}
              </Button>
            ))}
          </div>
        </div>
      </div>
      <p className="text-[11px] leading-relaxed text-muted-foreground">
        Default order ranks levels by a structural score (grid size, arrows, keys/locks, teleports, breakable
        rocks, and start-to-goal distance) — easier levels first, within each tier. Use &quot;By number&quot; to
        see them in their original level IDs instead.
      </p>

      <ScrollArea className="h-72 rounded-md border p-3">
        {filteredLevels.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
            <p className="text-sm text-muted-foreground">No levels in this tier match the current filters.</p>
            {hasActiveFilters && (
              <Button size="sm" variant="outline" onClick={clearFilters}>
                Clear filters
              </Button>
            )}
          </div>
        ) : showTwoColumns ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="min-w-0 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Levels 1 – 100
              </p>
              <LevelThumbnailGrid
                levels={rangeA}
                selectedLevelId={selectedLevelId}
                solvedLevels={solvedLevels}
                onSelect={onSelect}
                emptyMessage="No levels 1–100 match the current filters."
              />
            </div>
            <div className="min-w-0 space-y-2 border-t pt-3 lg:border-l lg:border-t-0 lg:pl-4 lg:pt-0">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Levels 101 – 200
              </p>
              <LevelThumbnailGrid
                levels={rangeB}
                selectedLevelId={selectedLevelId}
                solvedLevels={solvedLevels}
                onSelect={onSelect}
                emptyMessage="No levels 101–200 match the current filters."
              />
            </div>
          </div>
        ) : (
          <LevelThumbnailGrid
            levels={filteredLevels}
            selectedLevelId={selectedLevelId}
            solvedLevels={solvedLevels}
            onSelect={onSelect}
            emptyMessage="No levels match the current filters."
          />
        )}
      </ScrollArea>
    </div>
  );
};

export default LevelPicker;
