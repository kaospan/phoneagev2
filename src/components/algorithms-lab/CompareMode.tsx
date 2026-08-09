import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Position } from "@/game/types";
import type { SolveState } from "@/lib/solver/state";
import { ALGORITHMS, getAlgorithm, type AlgorithmId, type SearchLimits } from "@/lib/algorithms-lab";
import { useSearchRunner } from "./useSearchRunner";
import { LevelCanvas } from "./LevelCanvas";
import { formatBytes, formatCount, formatRuntime } from "./formatters";

export interface CompareModeProps {
  grid: number[][];
  cavePos: Position;
  playerStart: Position;
  start: SolveState;
  goalCaves: Position[];
  limits: SearchLimits;
}

const AlgorithmSelect: React.FC<{ value: AlgorithmId; onChange: (id: AlgorithmId) => void; label: string }> = ({
  value,
  onChange,
  label,
}) => (
  <div className="flex items-center gap-2">
    <span className="text-xs text-muted-foreground">{label}</span>
    <Select value={value} onValueChange={(v) => onChange(v as AlgorithmId)}>
      <SelectTrigger className="h-8 w-44">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {ALGORITHMS.map((algo) => (
          <SelectItem key={algo.id} value={algo.id}>
            {algo.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  </div>
);

/** Runs two algorithms against the same level under identical limits and reports real measured
 *  numbers side by side — no visualization/stepping here, just the head-to-head result the
 *  Algorithms Lab spec calls out (BFS vs A* by default, but any pair can be chosen). */
export const CompareMode: React.FC<CompareModeProps> = ({ grid, cavePos, playerStart, start, goalCaves, limits }) => {
  const [algoAId, setAlgoAId] = useState<AlgorithmId>("bfs");
  const [algoBId, setAlgoBId] = useState<AlgorithmId>("astar");

  const runnerA = useSearchRunner(getAlgorithm(algoAId), start, goalCaves, limits);
  const runnerB = useSearchRunner(getAlgorithm(algoBId), start, goalCaves, limits);

  const bothDone = runnerA.isDone && runnerB.isDone;
  const running = runnerA.isRunning || runnerB.isRunning;

  const runComparison = () => {
    runnerA.reset();
    runnerB.reset();
    // reset() is synchronous, so both generators are freshly initialized before runToEnd starts.
    runnerA.runToEnd();
    runnerB.runToEnd();
  };

  const rows: Array<{ label: string; format: (s: typeof runnerA.stats) => string }> = [
    { label: "Solved", format: (s) => (s.solved === null ? "running…" : s.solved ? "yes" : "no") },
    { label: "Solution length", format: (s) => (s.moves !== null ? `${formatCount(s.moves)} moves` : "—") },
    { label: "States expanded", format: (s) => formatCount(s.expanded) },
    { label: "Runtime", format: (s) => formatRuntime(s.elapsedMs) },
    { label: "Max frontier", format: (s) => formatCount(s.maxFrontierSize) },
    { label: "Approx. memory", format: (s) => formatBytes(s.approxMemoryBytes) },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4">
        <AlgorithmSelect value={algoAId} onChange={setAlgoAId} label="A" />
        <AlgorithmSelect value={algoBId} onChange={setAlgoBId} label="B" />
        <Button size="sm" onClick={runComparison} disabled={running}>
          {running ? "Running…" : "Run comparison"}
        </Button>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Metric</TableHead>
            <TableHead className="text-right">{getAlgorithm(algoAId).name}</TableHead>
            <TableHead className="text-right">{getAlgorithm(algoBId).name}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.label}>
              <TableCell className="text-muted-foreground">{row.label}</TableCell>
              <TableCell className="text-right font-mono">{row.format(runnerA.stats)}</TableCell>
              <TableCell className="text-right font-mono">{row.format(runnerB.stats)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {bothDone && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">{getAlgorithm(algoAId).name} — explored states</p>
            <LevelCanvas
              grid={grid}
              cavePos={cavePos}
              playerStart={playerStart}
              overlay={runnerA.overlay}
              solutionPath={runnerA.solvedPath}
              width={320}
              height={200}
            />
          </div>
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">{getAlgorithm(algoBId).name} — explored states</p>
            <LevelCanvas
              grid={grid}
              cavePos={cavePos}
              playerStart={playerStart}
              overlay={runnerB.overlay}
              solutionPath={runnerB.solvedPath}
              width={320}
              height={200}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default CompareMode;
