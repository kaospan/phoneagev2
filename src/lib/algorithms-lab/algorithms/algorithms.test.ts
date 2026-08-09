import { describe, expect, it } from "vitest";
import { getAllLevels, type Level } from "@/data/levels";
import { solveLevel } from "@/lib/levelSolver";
import { isGeneratorDone } from "../genUtils";
import { DEFAULT_SEARCH_LIMITS, type SearchEvent, type SearchResult } from "../types";
import { buildSearchInputs } from "../levelCatalog";
import { astar } from "./astar";
import { bfs } from "./bfs";
import { dfs } from "./dfs";
import { greedyBestFirst } from "./greedyBestFirst";

function drainCounting(gen: Generator<SearchEvent, SearchResult>): {
  result: SearchResult;
  expanded: number;
  generated: number;
  rejected: number;
} {
  let expanded = 0;
  let generated = 0;
  let rejected = 0;
  for (;;) {
    const step = gen.next();
    if (isGeneratorDone(step)) {
      return { result: step.value, expanded, generated, rejected };
    }
    const event = step.value;
    if (event.type === "expand") expanded += 1;
    else if (event.type === "generate") generated += 1;
    else if (event.type === "reject") rejected += 1;
  }
}

function levelOrThrow(id: number): Level {
  const level = getAllLevels().find((l) => l.id === id);
  if (!level) throw new Error(`Level ${id} not found in getAllLevels()`);
  return level;
}

describe("algorithms-lab search engine — small-level correctness", () => {
  for (const levelId of [1, 4]) {
    it(`level ${levelId}: BFS and A* agree exactly on optimal length; DFS/Greedy never beat it`, () => {
      const { start, goalCaves } = buildSearchInputs(levelOrThrow(levelId));

      const bfsOut = drainCounting(bfs.run(start, goalCaves, DEFAULT_SEARCH_LIMITS));
      const astarOut = drainCounting(astar.run(start, goalCaves, DEFAULT_SEARCH_LIMITS));
      const dfsOut = drainCounting(dfs.run(start, goalCaves, DEFAULT_SEARCH_LIMITS));
      const greedyOut = drainCounting(greedyBestFirst.run(start, goalCaves, DEFAULT_SEARCH_LIMITS));

      expect(bfsOut.result.solved, bfsOut.result.reason).toBe(true);
      expect(astarOut.result.solved, astarOut.result.reason).toBe(true);
      expect(dfsOut.result.solved, dfsOut.result.reason).toBe(true);
      expect(greedyOut.result.solved, greedyOut.result.reason).toBe(true);

      // BFS and A* both guarantee optimality under this game's uniform per-action cost,
      // so — despite exploring in a completely different order — they must find the same
      // solution length.
      expect(astarOut.result.moves).toBe(bfsOut.result.moves);
      // DFS/Greedy make no optimality guarantee: they must find *a* solution, never a
      // shorter-than-optimal one (which would indicate a bug, since optimal is a lower bound).
      expect(dfsOut.result.moves as number).toBeGreaterThanOrEqual(bfsOut.result.moves as number);
      expect(greedyOut.result.moves as number).toBeGreaterThanOrEqual(bfsOut.result.moves as number);
    });
  }
});

describe("algorithms-lab search engine — production parity (level 8)", () => {
  // Level 8 is the flagship "why did BFS explode?" level called out in the Algorithms Lab
  // spec. These tests prove the Lab's engine explores the *same* legal-move graph as the
  // real game rather than a silently simplified stand-in: it reuses generateSuccessors/
  // stateKey directly, but the search/dedup logic around them is reimplemented (to make it
  // steppable), so this is the check that would actually catch a subtly wrong reimplementation.
  it("Lab BFS and production BFS agree on outcome (both solve with equal length, or both fail identically)", async () => {
    const { start, goalCaves } = buildSearchInputs(levelOrThrow(8));

    const lab = drainCounting(bfs.run(start, goalCaves, DEFAULT_SEARCH_LIMITS));
    const prod = await solveLevel(8, start, goalCaves, {
      maxMsPerLevel: DEFAULT_SEARCH_LIMITS.maxMs,
      maxNodesPerLevel: DEFAULT_SEARCH_LIMITS.maxExpansions,
      maxDepth: DEFAULT_SEARCH_LIMITS.maxDepth,
      searchMode: "bfs",
    });

    expect(lab.result.solved).toBe(prod.solved);
    if (lab.result.solved && prod.solved) {
      expect(lab.result.moves).toBe(prod.moves);
    }
  }, 90_000);

  it("Lab A* is truly optimal (matches Lab BFS's move count exactly) and expands far fewer states than BFS on level 8", async () => {
    const { start, goalCaves } = buildSearchInputs(levelOrThrow(8));

    const labBfs = drainCounting(bfs.run(start, goalCaves, DEFAULT_SEARCH_LIMITS));
    const labAstar = drainCounting(astar.run(start, goalCaves, DEFAULT_SEARCH_LIMITS));

    expect(labBfs.result.solved, labBfs.result.reason).toBe(true);
    expect(labAstar.result.solved, labAstar.result.reason).toBe(true);
    // The real optimality check: A* must match true BFS's move count exactly. This is checked
    // against Lab BFS rather than production's astar-equivalent mode on purpose — production's
    // solver.ts tests isGoal() at successor-*generation* time (see its line ~330) and
    // tie-breaks its priority queue toward lower distance-to-goal, both of which assume the
    // heuristic never overestimates. manhattanToGoal measures tile distance, not action count,
    // and an arrow-glide/teleport can cover several tiles in one action — so it *can*
    // overestimate the true remaining action count at specific states (confirmed on level 8;
    // see astar.ts's doc comment for the full argument and a concrete example). That means
    // production's astar-equivalent mode can occasionally accept a suboptimal path. Lab's
    // astar.ts fixes this (pop-time goal testing, full reopening, no heuristic-biased
    // tie-break), so it has no such caveat.
    expect(labAstar.result.moves).toBe(labBfs.result.moves);
    // The pedagogical point of the whole feature: A*'s heuristic guidance should let it reach
    // the same goal while expanding meaningfully fewer states than blind BFS on this level.
    expect(labAstar.expanded).toBeLessThan(labBfs.expanded);

    // Sanity cross-check against production: solved status should agree, and since Lab A* is
    // genuinely optimal, it should never do *worse* than production's astar-equivalent mode
    // (not asserting exact equality — see the comment above for why production can differ).
    const prod = await solveLevel(8, start, goalCaves, {
      maxMsPerLevel: DEFAULT_SEARCH_LIMITS.maxMs,
      maxNodesPerLevel: DEFAULT_SEARCH_LIMITS.maxExpansions,
      maxDepth: DEFAULT_SEARCH_LIMITS.maxDepth,
    });
    expect(prod.solved, prod.reason).toBe(true);
    expect(labAstar.result.moves as number).toBeLessThanOrEqual(prod.moves as number);
  }, 90_000);
});
