import React, { useMemo, useState } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { DIFFICULTY_TIERS, DIFFICULTY_TIER_LABELS, getLabLevels, type DifficultyTier } from "@/lib/algorithms-lab";
import { LevelCanvas } from "./LevelCanvas";

export interface LevelPickerProps {
  selectedLevelId: number | null;
  onSelect: (id: number) => void;
}

export const LevelPicker: React.FC<LevelPickerProps> = ({ selectedLevelId, onSelect }) => {
  const levels = useMemo(() => getLabLevels(), []);
  const selectedTierDefault = useMemo(
    () => levels.find((l) => l.id === selectedLevelId)?.tier ?? "beginner",
    // Only used to compute the initial tab; intentionally not re-run when selection changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const [activeTier, setActiveTier] = useState<DifficultyTier>(selectedTierDefault);

  const levelsInTier = useMemo(() => levels.filter((l) => l.tier === activeTier), [levels, activeTier]);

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
      <ScrollArea className="h-64 rounded-md border p-3">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {levelsInTier.map((level) => {
            const active = level.id === selectedLevelId;
            return (
              <button
                key={level.id}
                type="button"
                onClick={() => onSelect(level.id)}
                aria-pressed={active}
                title={level.highlightNote ?? `Level ${level.id}`}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-md border p-1.5 transition-colors",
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
                <div className="flex items-center gap-1">
                  <span className="font-mono text-xs">#{level.id}</span>
                  {level.highlighted && (
                    <Badge variant="outline" className="px-1 py-0 text-[9px] leading-4">
                      {level.highlighted === "bfs-explosion" ? "BFS explodes" : "known hard"}
                    </Badge>
                  )}
                </div>
              </button>
            );
          })}
          {levelsInTier.length === 0 && (
            <p className="col-span-full text-sm text-muted-foreground">No levels in this tier.</p>
          )}
        </div>
      </ScrollArea>
    </div>
  );
};

export default LevelPicker;
