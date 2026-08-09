import { astar } from "./algorithms/astar";
import { bfs } from "./algorithms/bfs";
import { dfs } from "./algorithms/dfs";
import { greedyBestFirst } from "./algorithms/greedyBestFirst";
import type { AlgorithmDescriptor, AlgorithmId } from "./types";

export const ALGORITHMS: AlgorithmDescriptor[] = [bfs, dfs, greedyBestFirst, astar];

export function getAlgorithm(id: AlgorithmId): AlgorithmDescriptor {
  const found = ALGORITHMS.find((a) => a.id === id);
  if (!found) throw new Error(`Unknown algorithm id: ${id}`);
  return found;
}
