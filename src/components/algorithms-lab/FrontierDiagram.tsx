import React from "react";
import type { FrontierKind } from "@/lib/algorithms-lab";

export interface FrontierDiagramProps {
  kind: FrontierKind;
}

const BOX = 34;
const GAP = 8;
const N = 5;

/** A neutral box, or the accent-highlighted "next to come out" box. */
const Box: React.FC<{ x: number; y: number; highlight?: boolean; label?: string }> = ({ x, y, highlight, label }) => (
  <g>
    <rect
      x={x}
      y={y}
      width={BOX}
      height={BOX}
      rx={6}
      className={highlight ? "fill-primary/25 stroke-primary" : "fill-muted/40 stroke-border"}
      strokeWidth={1.5}
    />
    {label && (
      <text x={x + BOX / 2} y={y + BOX / 2 + 4} textAnchor="middle" className="fill-muted-foreground text-[10px] font-mono">
        {label}
      </text>
    )}
  </g>
);

const Arrow: React.FC<{ x1: number; y1: number; x2: number; y2: number }> = ({ x1, y1, x2, y2 }) => (
  <line x1={x1} y1={y1} x2={x2} y2={y2} className="stroke-muted-foreground" strokeWidth={1.5} markerEnd="url(#arrowhead)" />
);

/** A small illustrative diagram of the abstract frontier structure each algorithm uses —
 *  not tied to live search data, just teaching the shape of the underlying data structure. */
export const FrontierDiagram: React.FC<FrontierDiagramProps> = ({ kind }) => {
  const width = N * BOX + (N - 1) * GAP + 80;

  if (kind === "queue") {
    const height = 90;
    const y = 20;
    return (
      <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full max-w-md" role="img" aria-label="Queue diagram">
        <defs>
          <marker id="arrowhead" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0,0 L8,4 L0,8 Z" className="fill-muted-foreground" />
          </marker>
        </defs>
        {Array.from({ length: N }).map((_, i) => (
          <Box key={i} x={40 + i * (BOX + GAP)} y={y} highlight={i === 0} />
        ))}
        <Arrow x1={width - 4} y1={y + BOX / 2} x2={40 + (N - 1) * (BOX + GAP) + BOX + 6} y2={y + BOX / 2} />
        <Arrow x1={36} y1={y + BOX / 2} x2={4} y2={y + BOX / 2} />
        <text x={width - 4} y={y - 6} textAnchor="end" className="fill-muted-foreground text-[10px]">new</text>
        <text x={4} y={y - 6} textAnchor="start" className="fill-primary text-[10px] font-semibold">next out</text>
      </svg>
    );
  }

  if (kind === "stack") {
    const height = N * BOX + (N - 1) * GAP + 40;
    const x = width / 2 - BOX / 2;
    return (
      <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full max-w-[180px]" role="img" aria-label="Stack diagram">
        <defs>
          <marker id="arrowhead" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0,0 L8,4 L0,8 Z" className="fill-muted-foreground" />
          </marker>
        </defs>
        {Array.from({ length: N }).map((_, i) => (
          <Box key={i} x={x} y={20 + i * (BOX + GAP)} highlight={i === 0} />
        ))}
        <Arrow x1={x + BOX + 24} y1={4} x2={x + BOX + 24} y2={18} />
        <text x={x + BOX + 28} y={12} textAnchor="start" className="fill-muted-foreground text-[10px]">push / pop</text>
        <text x={x - 8} y={20 + BOX / 2 + 4} textAnchor="end" className="fill-primary text-[10px] font-semibold">top</text>
      </svg>
    );
  }

  // priority-h / priority-f: boxes ordered left-to-right by ascending score.
  const height = 90;
  const y = 20;
  const scoreLabel = kind === "priority-h" ? "h" : "f";
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full max-w-md" role="img" aria-label="Priority queue diagram">
      <defs>
        <marker id="arrowhead" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" className="fill-muted-foreground" />
        </marker>
      </defs>
      {Array.from({ length: N }).map((_, i) => (
        <Box key={i} x={40 + i * (BOX + GAP)} y={y} highlight={i === 0} label={`${scoreLabel}=${i}`} />
      ))}
      <Arrow x1={36} y1={y + BOX / 2} x2={4} y2={y + BOX / 2} />
      <text x={4} y={y - 6} textAnchor="start" className="fill-primary text-[10px] font-semibold">
        smallest {scoreLabel}(n) out first
      </text>
      <text x={40 + (N - 1) * (BOX + GAP) + BOX} y={y - 6} textAnchor="end" className="fill-muted-foreground text-[10px]">
        sorted by score
      </text>
    </svg>
  );
};

export default FrontierDiagram;
