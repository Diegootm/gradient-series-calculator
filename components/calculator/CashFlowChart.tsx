"use client";

import { useMemo, useState } from "react";
import { formatAmount, type CashFlowEntry } from "@/lib/finance/geometric-gradient";

interface Props {
  schedule: CashFlowEntry[];
  discounted: number[];
}

const W = 680;
const H = 340;
const PAD = { top: 24, right: 20, bottom: 40, left: 64 };

type SeriesKey = "payment" | "discounted";

const SERIES: { key: SeriesKey; label: string; color: string; fill: string }[] = [
  { key: "payment", label: "Flujo de caja", color: "var(--chart-1)", fill: "var(--chart-1-fill)" },
  { key: "discounted", label: "Flujo descontado", color: "var(--chart-2)", fill: "var(--chart-2-fill)" },
];

function smoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let k = 0; k < points.length - 1; k += 1) {
    const p0 = points[k === 0 ? 0 : k - 1];
    const p1 = points[k];
    const p2 = points[k + 1];
    const p3 = points[k + 2 < points.length ? k + 2 : k + 1];
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`;
  }
  return d;
}

export function CashFlowChart({ schedule, discounted }: Props) {
  const [visible, setVisible] = useState<Record<SeriesKey, boolean>>({ payment: true, discounted: true });
  const [active, setActive] = useState<number | null>(null);

  const data = useMemo(
    () => schedule.map((entry, index) => ({ period: entry.period, payment: entry.payment, discounted: discounted[index] ?? 0 })),
    [schedule, discounted],
  );

  const geometry = useMemo(() => {
    const values: number[] = [];
    for (const row of data) {
      if (visible.payment) values.push(row.payment);
      if (visible.discounted) values.push(row.discounted);
    }
    const max = values.length ? Math.max(...values) : 1;
    const min = Math.min(0, ...(values.length ? values : [0]));
    const span = max - min || 1;
    const innerW = W - PAD.left - PAD.right;
    const innerH = H - PAD.top - PAD.bottom;
    const n = data.length;
    const xFor = (index: number) => PAD.left + (n <= 1 ? innerW / 2 : (index / (n - 1)) * innerW);
    const yFor = (value: number) => PAD.top + innerH - ((value - min) / span) * innerH;
    const build = (key: SeriesKey) => data.map((row, index) => ({ x: xFor(index), y: yFor(row[key]) }));
    const baseY = yFor(min);
    return { xFor, yFor, build, baseY, max, min, innerW };
  }, [data, visible]);

  const ticks = useMemo(() => {
    const count = 4;
    const { max, min } = geometry;
    return Array.from({ length: count + 1 }, (_, k) => min + ((max - min) * k) / count);
  }, [geometry]);

  if (data.length === 0) return null;

  function handleMove(event: React.PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const px = ((event.clientX - rect.left) / rect.width) * W;
    let nearest = 0;
    let best = Infinity;
    data.forEach((_, index) => {
      const dx = Math.abs(geometry.xFor(index) - px);
      if (dx < best) {
        best = dx;
        nearest = index;
      }
    });
    setActive(nearest);
  }

  const activeRow = active !== null ? data[active] : null;
  const activeX = active !== null ? geometry.xFor(active) : 0;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {SERIES.map((series) => (
          <button
            key={series.key}
            type="button"
            onClick={() => setVisible((prev) => ({ ...prev, [series.key]: !prev[series.key] }))}
            className="pill"
            style={{ opacity: visible[series.key] ? 1 : 0.45, cursor: "pointer" }}
          >
            <span style={{ width: 10, height: 10, borderRadius: 999, background: series.color, display: "inline-block" }} />
            {series.label}
          </button>
        ))}
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        role="img"
        aria-label="Gráfico de flujos de caja por período"
        style={{ display: "block", touchAction: "pan-y" }}
        onPointerMove={handleMove}
        onPointerDown={handleMove}
        onPointerLeave={() => setActive(null)}
      >
        <defs>
          {SERIES.map((series) => (
            <linearGradient key={series.key} id={`grad-${series.key}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" style={{ stopColor: series.fill }} />
              <stop offset="100%" stopColor="transparent" />
            </linearGradient>
          ))}
        </defs>

        {/* Rejilla + eje Y */}
        {ticks.map((value, index) => {
          const y = geometry.yFor(value);
          return (
            <g key={index}>
              <line x1={PAD.left} y1={y} x2={W - PAD.right} y2={y} style={{ stroke: "var(--chart-grid)" }} strokeWidth={1} />
              <text x={PAD.left - 10} y={y + 4} textAnchor="end" fontSize={11} style={{ fill: "var(--chart-axis)" }} className="font-mono-code">
                {Intl.NumberFormat("es-BO", { notation: "compact", maximumFractionDigits: 1 }).format(value)}
              </text>
            </g>
          );
        })}

        {/* Series */}
        {SERIES.filter((series) => visible[series.key]).map((series) => {
          const points = geometry.build(series.key);
          const line = smoothPath(points);
          const area = `${line} L ${points[points.length - 1].x} ${geometry.baseY} L ${points[0].x} ${geometry.baseY} Z`;
          return (
            <g key={series.key}>
              <path d={area} fill={`url(#grad-${series.key})`} />
              <path d={line} fill="none" style={{ stroke: series.color }} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
              {points.map((point, index) => (
                <circle
                  key={index}
                  cx={point.x}
                  cy={point.y}
                  r={active === index ? 5 : 3}
                  style={{ fill: active === index ? series.color : "var(--chart-point-bg)", stroke: series.color }}
                  strokeWidth={2}
                />
              ))}
            </g>
          );
        })}

        {/* Eje X */}
        {data.map((row, index) => (
          <text
            key={index}
            x={geometry.xFor(index)}
            y={H - PAD.bottom + 20}
            textAnchor="middle"
            fontSize={11}
            style={{ fill: "var(--chart-axis)" }}
            className="font-mono-code"
          >
            {data.length > 14 && index % 2 !== 0 ? "" : row.period}
          </text>
        ))}
        <text x={PAD.left} y={H - 6} fontSize={11} style={{ fill: "var(--chart-axis)" }}>Período (k)</text>

        {/* Marcador activo */}
        {activeRow ? (
          <line x1={activeX} y1={PAD.top} x2={activeX} y2={H - PAD.bottom} style={{ stroke: "var(--chart-marker)" }} strokeDasharray="4 4" />
        ) : null}
      </svg>

      {activeRow ? (
        <div className="glass-inset flex flex-wrap items-center gap-x-5 gap-y-1 px-4 py-2 text-sm">
          <span className="font-semibold text-[var(--sand)]">Período {activeRow.period}</span>
          {visible.payment ? (
            <span className="text-[var(--cream)]">
              Flujo: <span className="font-mono-code">{formatAmount(activeRow.payment)}</span>
            </span>
          ) : null}
          {visible.discounted ? (
            <span className="text-[var(--cream)]">
              Descontado: <span className="font-mono-code">{formatAmount(activeRow.discounted)}</span>
            </span>
          ) : null}
        </div>
      ) : (
        <p className="field-hint">Pasa el cursor o toca el gráfico para inspeccionar cada período.</p>
      )}
    </div>
  );
}
