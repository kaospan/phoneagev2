import type { Position } from "@/game/types";
import type { SolveState } from "@/lib/solver/state";

export type AlgorithmId = "bfs" | "dfs" | "greedy" | "astar";

export type RejectReason = "visited" | "worse-path";

/**
 * One discrete step of a search, emitted by an algorithm generator. Carries only
 * keys/scalars (never a full SolveState/grid) so the UI layer can retain long event
 * histories without holding onto cloned grids.
 */
export type SearchEvent =
  | {
      type: "generate";
      stateKey: string;
      parentKey: string | null;
      actionString: string;
      description: string;
      playerPos: Position;
      depth: number;
      g: number;
      h?: number;
      f?: number;
      frontierSize: number;
    }
  | {
      type: "expand";
      stateKey: string;
      playerPos: Position;
      depth: number;
      g: number;
      h?: number;
      f?: number;
      frontierSize: number;
    }
  | {
      type: "reject";
      stateKey: string;
      parentKey: string;
      actionString: string;
      description: string;
      playerPos: Position;
      reason: RejectReason;
    }
  | {
      type: "goal";
      stateKey: string;
      depth: number;
      actions: string[];
    };

export interface SearchStats {
  expanded: number;
  generated: number;
  rejected: number;
  frontierSize: number;
  maxFrontierSize: number;
  elapsedMs: number;
  currentDepth: number;
  solved: boolean | null;
  moves: number | null;
  endReason: "solved" | "timeout" | "node_limit" | "depth_limit" | "exhausted" | null;
  optimalGuaranteed: boolean;
  approxMemoryBytes: number;
}

export interface SearchLimits {
  maxExpansions: number;
  maxMs: number;
  maxDepth: number;
}

/** Mirrors the defaults solveGrid() uses in src/lib/solver/api.ts. */
export const DEFAULT_SEARCH_LIMITS: SearchLimits = {
  maxExpansions: 200_000,
  maxMs: 15_000,
  maxDepth: 300,
};

export interface SearchResult {
  solved: boolean;
  moves: number | null;
  actions: string[];
  reason?: string;
  endReason: "solved" | "timeout" | "node_limit" | "depth_limit" | "exhausted";
}

export interface AlgorithmDescriptor {
  id: AlgorithmId;
  name: string;
  shortDescription: string;
  explanation: string;
  usesHeuristic: boolean;
  optimalGuaranteed: boolean;
  run: (start: SolveState, goalCaves: Position[], limits: SearchLimits) => Generator<SearchEvent, SearchResult>;
}
