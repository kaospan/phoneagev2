import type { Position } from "@/game/types";
import { generateSuccessors } from "@/lib/solver/actions";
import { manhattanToGoal } from "@/lib/solver/heuristics";
import type { SolveState } from "@/lib/solver/state";
import { stateKey } from "@/lib/solver/state";
import { MinHeap } from "../frontier";
import type { AlgorithmDescriptor, SearchEvent, SearchLimits, SearchResult } from "../types";
import { goalKeySet, isGoalState, reconstructActions } from "./shared";

interface HeapItem {
  key: string;
  state: SolveState;
  depth: number;
  g: number;
  h: number;
}

/**
 * A* with a binary heap that has no decrease-key: when a cheaper path to an
 * already-frontiered state is found, we push a fresh (better) entry and simply
 * leave the stale one in the heap. `expanded` is only marked when a node is
 * popped, so the stale duplicate is skipped for free once its better twin has
 * already been expanded (guaranteed to pop first, since f(better) < f(stale)
 * whenever h is a pure function of playerPos — see AlgorithmsLab plan notes).
 */
function* run(start: SolveState, goalCaves: Position[], limits: SearchLimits): Generator<SearchEvent, SearchResult> {
  const t0 = performance.now();
  const goalKeys = goalKeySet(goalCaves);
  const startKey = stateKey(start);

  if (isGoalState(start, goalKeys)) {
    return { solved: true, moves: 0, actions: [], endReason: "solved" };
  }

  const frontier = new MinHeap<HeapItem>(
    (item) => item.g + item.h,
    (a, b) => a.h - b.h,
  );
  const expanded = new Set<string>();
  const bestG = new Map<string, number>([[startKey, 0]]);
  const prev = new Map<string, { p: string; a: string }>();
  frontier.push({ key: startKey, state: start, depth: 0, g: 0, h: manhattanToGoal(start.playerPos, goalCaves) });

  let expandedCount = 0;
  let depthLimitSkips = 0;

  while (frontier.length > 0) {
    const now = performance.now();
    if (now - t0 > limits.maxMs) {
      return { solved: false, moves: null, actions: [], reason: `Timed out after ${Math.round(now - t0)}ms`, endReason: "timeout" };
    }
    if (expandedCount >= limits.maxExpansions) {
      return { solved: false, moves: null, actions: [], reason: `Expansion limit reached (${limits.maxExpansions})`, endReason: "node_limit" };
    }

    const item = frontier.pop();
    if (!item) break;
    const { key, state, depth, g, h } = item;
    if (expanded.has(key)) continue; // stale heap entry — a cheaper path already expanded this key

    if (depth >= limits.maxDepth) {
      depthLimitSkips += 1;
      continue;
    }

    expanded.add(key);
    expandedCount += 1;
    yield { type: "expand", stateKey: key, playerPos: state.playerPos, depth, g, h, f: g + h, frontierSize: frontier.length };

    for (const succ of generateSuccessors(state)) {
      const nk = stateKey(succ.state);
      if (expanded.has(nk)) {
        yield {
          type: "reject",
          stateKey: nk,
          parentKey: key,
          actionString: succ.actionString,
          description: succ.description,
          playerPos: succ.state.playerPos,
          reason: "visited",
        };
        continue;
      }

      const nd = depth + 1;
      const ng = g + 1;
      const prevBest = bestG.get(nk);
      if (prevBest !== undefined && prevBest <= ng) {
        yield {
          type: "reject",
          stateKey: nk,
          parentKey: key,
          actionString: succ.actionString,
          description: succ.description,
          playerPos: succ.state.playerPos,
          reason: "worse-path",
        };
        continue;
      }

      bestG.set(nk, ng);
      const nh = manhattanToGoal(succ.state.playerPos, goalCaves);
      prev.set(nk, { p: key, a: succ.actionString });

      if (isGoalState(succ.state, goalKeys)) {
        const actions = reconstructActions(prev, startKey, nk);
        yield { type: "goal", stateKey: nk, depth: nd, actions };
        return { solved: true, moves: actions.length, actions, endReason: "solved" };
      }

      frontier.push({ key: nk, state: succ.state, depth: nd, g: ng, h: nh });
      yield {
        type: "generate",
        stateKey: nk,
        parentKey: key,
        actionString: succ.actionString,
        description: succ.description,
        playerPos: succ.state.playerPos,
        depth: nd,
        g: ng,
        h: nh,
        f: ng + nh,
        frontierSize: frontier.length,
      };
    }
  }

  return {
    solved: false,
    moves: null,
    actions: [],
    reason: "No solution found (search exhausted)",
    endReason: depthLimitSkips > 0 ? "depth_limit" : "exhausted",
  };
}

export const astar: AlgorithmDescriptor = {
  id: "astar",
  name: "A* Search",
  shortDescription: "Balances distance already traveled against estimated distance remaining.",
  explanation:
    "A* combines the cost already spent, g(n), with an estimate of the remaining cost, h(n), and always expands the state with the smallest total f(n) = g(n) + h(n). Unlike Greedy, it doesn't ignore the path so far — a state that looks close to the goal but required a long detour to reach loses priority to one that's slightly farther but cheaper overall. As long as h(n) never overestimates the true remaining distance (true here, since it's the same straight-line distance the production solver relies on), the first solution A* finds is guaranteed shortest — usually while expanding far fewer states than BFS.",
  usesHeuristic: true,
  optimalGuaranteed: true,
  run,
};
