import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { AlgorithmDescriptor } from "@/lib/algorithms-lab";
import type { CurrentNodeInfo } from "./useSearchRunner";

export interface ExplanationPanelProps {
  algorithm: AlgorithmDescriptor;
  currentNode: CurrentNodeInfo | null;
}

export const ExplanationPanel: React.FC<ExplanationPanelProps> = ({ algorithm, currentNode }) => {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Why {algorithm.name} does this</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm leading-relaxed text-muted-foreground">{algorithm.explanation}</p>
        {algorithm.usesHeuristic && (
          <div className="rounded-md border bg-muted/40 p-3 font-mono text-sm">
            {currentNode ? (
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <span>
                  g(n) = <span className="font-semibold">{currentNode.g}</span>
                </span>
                <span>
                  h(n) = <span className="font-semibold">{currentNode.h ?? "—"}</span>
                </span>
                <span>
                  f(n) = g(n) + h(n) = <span className="font-semibold">{currentNode.f ?? "—"}</span>
                </span>
              </div>
            ) : (
              <span className="text-muted-foreground">
                Step the search to see g(n)/h(n)/f(n) for the state currently being expanded.
              </span>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ExplanationPanel;
