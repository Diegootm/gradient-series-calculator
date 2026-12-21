"use client";

import { useMemo, useState } from "react";
import { formatAmount, type CashFlowEntry, type GeometricGradientInput } from "@/lib/finance/geometric-gradient";
import type { Mode, TargetType } from "./model";

interface Props {
  schedule: CashFlowEntry[];
  discounted: number[];
  input: GeometricGradientInput;
  P: number;
  F: number;
  mode: Mode;
  targetType?: TargetType;
}

type ViewMode = "arrows" | "schematic";

const W = 720;
const H = 380;
const PAD_LEFT = 76;
const PAD_RIGHT = 86;
const MAX_SERIES_H = 136;
const EQ_ARROW_H = 82;

function formatRate(decimalRate: number): string {
  const pct = Math.round(decimalRate * 100 * 1e4) / 1e4;
  return new Intl.NumberFormat("es-BO", { maximumFractionDigits: 4 }).format(pct);
}

function catmullRomPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  if (points.length === 2) return `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}`;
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

function arrowHeadPoints(x: number, tipY: number, dir: "up" | "down", halfW = 4.2, len = 8): string {
  const baseY = dir === "up" ? tipY + len : tipY - len;
  return `${x},${tipY} ${x - halfW},${baseY} ${x + halfW},${baseY}`;
}

function shouldLabelTick(k: number, n: number): boolean {
  if (k === 0 || k === 1 || k === n) return true;
  if (n <= 15) return true;
  if (n <= 24) return k % 2 === 0;
  const step = Math.ceil(n / 12);
  return k % step === 0;
}

const HALO_STYLE: React.CSSProperties = {
  paintOrder: "stroke",
  stroke: "var(--chart-point-bg)",
  strokeWidth: 4,
  strokeLinejoin: "round",
};

export function CashFlowChart({ schedule, discounted, input, P, F, mode, targetType }: Props) {
  const [view, setView] = useState<ViewMode>("arrows");
  const [showDiscounted, setShowDiscounted] = useState(false);
  const [active, setActive] = useState<number | null>(null);

  const n = input.n;
  const isGrowing = input.kind === "creciente";
  const isFlat = input.g === 0;

  // Convención de signos del ingeniero (opuestos al eje de tiempo):
  // - Al hallar P o F: serie de flujos arriba, flecha de equivalencia (P o F) abajo.
  // - Al hallar A o n: flecha objetivo (P o F) arriba, serie de flujos abajo.
  const seriesUp = mode === "P" || mode === "F";
  const showP = mode === "P" || ((mode === "A" || mode === "n") && targetType !== "F");
  const showF = mode === "F" || ((mode === "A" || mode === "n") && targetType === "F");

  const axisY = seriesUp ? 228 : 150;
  const dirSign = seriesUp ? -1 : 1; // -1 = hacia arriba en SVG, +1 = hacia abajo
  const seriesDir: "up" | "down" = seriesUp ? "up" : "down";
  const eqDir: "up" | "down" = seriesUp ? "down" : "up";
  const eqSign = seriesUp ? 1 : -1;

  const data = useMemo(
    () =>
      schedule.map((entry, index) => ({
        period: entry.period,
        payment: entry.payment,
        discounted: discounted[index] ?? 0,
      })),
    [schedule, discounted],
  );

  const geometry = useMemo(() => {
    const innerW = W - PAD_LEFT - PAD_RIGHT;
    const xFor = (k: number) => PAD_LEFT + (k / Math.max(n, 1)) * innerW;

    const absPayments = data.map((row) => Math.abs(row.payment));
    const maxPay = Math.max(...absPayments, 1e-9);
    const minPay = Math.min(...absPayments, maxPay);
    const useRemap = minPay / maxPay < 0.1;
    const minH = 16;

    const heightFor = (value: number): number => {
      const ratio = Math.abs(value) / maxPay;
      if (isFlat) return 96;
      if (useRemap) return minH + ratio * (MAX_SERIES_H - minH);
      return Math.max(minH, ratio * MAX_SERIES_H);
    };

    const arrowPoints = data.map((row) => {
      const x = xFor(row.period);
      const h = heightFor(row.payment);
      return { x, y: axisY + dirSign * h, h };
    });

    const discPoints = data.map((row) => {
      const x = xFor(row.period);
      const h = isFlat
        ? (Math.abs(row.discounted) / maxPay) * 96
        : Math.max(6, (Math.abs(row.discounted) / maxPay) * MAX_SERIES_H);
      return { x, y: axisY + dirSign * h };
    });

    const spacing = innerW / Math.max(n, 1);

    // Puntos de la curva esquemática continua (vista A + g, estilo pizarra / Ej. 2 pág. 34).
    const samples = 28;
    const baseSchematicH = isFlat ? 88 : isGrowing ? 54 : 126;
    const endSchematicH = isFlat
      ? baseSchematicH
      : isGrowing
        ? MAX_SERIES_H
        : Math.max(24, Math.min(104, (Math.abs(data[data.length - 1]?.payment ?? input.A) / Math.max(Math.abs(input.A), 1e-9)) * baseSchematicH));

    const schematicPoints: { x: number; y: number }[] = [];
    for (let s = 0; s <= samples; s += 1) {
      const t = s / samples;
      const x = xFor(1) + t * (xFor(n) - xFor(1));
      let h = baseSchematicH;
      if (!isFlat && n > 1) {
        if (isGrowing) {
          const num = Math.pow(1 + input.g, t * (n - 1)) - 1;
          const den = Math.pow(1 + input.g, n - 1) - 1;
          const progress = den === 0 ? t : num / den;
          h = baseSchematicH + progress * (endSchematicH - baseSchematicH);
        } else {
          const factor = Math.pow(1 - input.g, t * (n - 1));
          const endFactor = Math.pow(1 - input.g, n - 1);
          const progress = endFactor === 1 ? t : (1 - factor) / (1 - endFactor);
          h = baseSchematicH - progress * (baseSchematicH - endSchematicH);
        }
      }
      schematicPoints.push({ x, y: axisY + dirSign * h });
    }

    return {
      innerW,
      xFor,
      arrowPoints,
      discPoints,
      spacing,
      baseSchematicH,
      endSchematicH,
      schematicPoints,
    };
  }, [data, n, axisY, dirSign, isFlat, isGrowing, input.A, input.g]);

  if (data.length === 0) return null;

  function handleMove(event: React.PointerEvent<SVGSVGElement>) {
    if (view !== "arrows") return;
    const rect = event.currentTarget.getBoundingClientRect();
    const px = ((event.clientX - rect.left) / rect.width) * W;
    let nearest = 0;
    let best = Infinity;
    data.forEach((row, index) => {
      const dx = Math.abs(geometry.xFor(row.period) - px);
      if (dx < best) {
        best = dx;
        nearest = index;
      }
    });
    setActive(nearest);
  }

  const activeRow = active !== null ? data[active] : null;
  const activePoint = active !== null ? geometry.arrowPoints[active] : null;

  const caseLabel = isFlat ? "Serie uniforme (g = 0)" : isGrowing ? "G.G.C. · g(+)" : "G.G.D. · g(−)";
  const gText = isFlat
    ? "g = 0% / período"
    : `g = ${isGrowing ? "" : "−"}${formatRate(input.g)}% / período`;
  const iText = `i = ${formatRate(input.i)}% / período`;

  const x0 = geometry.xFor(0);
  const x1 = geometry.xFor(1);
  const xn = geometry.xFor(n);
  const midX = (x1 + xn) / 2;

  const firstPayment = data[0]?.payment ?? input.A;
  const lastPayment = data[data.length - 1]?.payment ?? input.A;
  const eqTipY = axisY + eqSign * EQ_ARROW_H;
  const eqLabelY = seriesUp ? eqTipY + 18 : eqTipY - 11;
  const showHeads = geometry.spacing >= 9;
  const headHalfW = Math.min(4.2, Math.max(2.4, geometry.spacing * 0.28));
  const headLen = Math.min(8, Math.max(5, geometry.spacing * 0.45));

  const schematicCurvePath =
    geometry.schematicPoints.length > 1
      ? geometry.schematicPoints.map((pt, idx) => `${idx === 0 ? "M" : "L"} ${pt.x} ${pt.y}`).join(" ")
      : "";

  const baseY = axisY + dirSign * geometry.baseSchematicH;
  const endY = axisY + dirSign * geometry.endSchematicH;

  // Etiqueta del primer pago y del último pago en el diagrama de flechas
  const firstTip = geometry.arrowPoints[0];
  const lastTip = geometry.arrowPoints[geometry.arrowPoints.length - 1];
  const showLastLabel = n > 1 && xn - x1 > 120;

  // Curva envolvente de flechas
  const envelopePath = catmullRomPath(geometry.arrowPoints);
  const envelopeArea =
    n > 1
      ? `${envelopePath} L ${lastTip.x} ${axisY} L ${firstTip.x} ${axisY} Z`
      : "";

  // Posición segura de la etiqueta g cerca del punto medio de la curva
  const midCurveY =
    view === "arrows"
      ? geometry.arrowPoints[Math.floor((geometry.arrowPoints.length - 1) / 2)]?.y ?? axisY + dirSign * 70
      : geometry.schematicPoints[Math.floor(geometry.schematicPoints.length / 2)]?.y ?? axisY + dirSign * 70;
  const gLabelY = seriesUp ? Math.max(24, midCurveY - 20) : Math.min(H - 18, midCurveY + 28);
  const iLabelY = seriesUp ? axisY + 40 : axisY - 28;

  // Pequeña llave { entre 0 y 1 (estilo pizarra del ingeniero)
  const braceY = axisY + dirSign * 14;
  const braceMidX = (x0 + x1) / 2;
  const bracePath =
    x1 - x0 >= 14
      ? `M ${x0 + 2} ${axisY + dirSign * 6} Q ${x0 + 2} ${braceY}, ${braceMidX} ${braceY} Q ${x1 - 2} ${braceY}, ${x1 - 2} ${axisY + dirSign * 6}`
      : "";

  // Posición del label del eje "0" para no chocar con la flecha de P
  const zeroLabelX = showP ? x0 + 9 : x0;
  const zeroLabelAnchor: "start" | "middle" = showP ? "start" : "middle";
  const nLabelX = showF ? xn - 9 : xn;
  const nLabelAnchor: "end" | "middle" = showF ? "end" : "middle";
  const tickLabelY = seriesUp ? axisY + 17 : axisY - 10;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setView("arrows")}
            className="pill"
            style={{
              cursor: "pointer",
              background: view === "arrows" ? "rgba(200,121,69,0.28)" : undefined,
              borderColor: view === "arrows" ? "var(--orange)" : undefined,
              color: view === "arrows" ? "var(--cream)" : undefined,
            }}
          >
            Diagrama de flujos
          </button>
          <button
            type="button"
            onClick={() => {
              setView("schematic");
              setActive(null);
            }}
            className="pill"
            style={{
              cursor: "pointer",
              background: view === "schematic" ? "rgba(200,121,69,0.28)" : undefined,
              borderColor: view === "schematic" ? "var(--orange)" : undefined,
              color: view === "schematic" ? "var(--cream)" : undefined,
            }}
          >
            Esquema (A + g)
          </button>
          {view === "arrows" ? (
            <button
              type="button"
              onClick={() => setShowDiscounted((prev) => !prev)}
              className="pill"
              style={{ opacity: showDiscounted ? 1 : 0.6, cursor: "pointer" }}
            >
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 999,
                  background: "var(--chart-2)",
                  display: "inline-block",
                }}
              />
              Valor descontado
            </button>
          ) : null}
        </div>
        <span className="pill font-mono-code" style={{ textTransform: "none" }}>
          {caseLabel}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        role="img"
        aria-label="Diagrama de flujo de caja del gradiente geométrico"
        style={{ display: "block", touchAction: "pan-y" }}
        onPointerMove={handleMove}
        onPointerDown={handleMove}
        onPointerLeave={() => setActive(null)}
      >
        <defs>
          <linearGradient id="engineer-grad-fill" x1="0" y1={seriesUp ? "0" : "1"} x2="0" y2={seriesUp ? "1" : "0"}>
            <stop offset="0%" style={{ stopColor: "var(--chart-1-fill)" }} />
            <stop offset="100%" stopColor="transparent" />
          </linearGradient>
        </defs>

        {/* Eje horizontal de tiempo (0 .. n) */}
        <line
          x1={x0}
          y1={axisY}
          x2={xn + 14}
          y2={axisY}
          style={{ stroke: "var(--cream)" }}
          strokeWidth={1.8}
        />
        <text
          x={xn + 20}
          y={axisY + 4}
          fontSize={11.5}
          fontWeight={600}
          style={{ fill: "var(--sand)" }}
        >
          Períodos
        </text>

        {/* Marcas y números de período (0, 1, ..., n) */}
        {Array.from({ length: n + 1 }, (_, k) => {
          const x = geometry.xFor(k);
          const labeled = shouldLabelTick(k, n);
          const isZero = k === 0;
          const isLast = k === n;
          const textX = isZero ? zeroLabelX : isLast ? nLabelX : x;
          const anchor = isZero ? zeroLabelAnchor : isLast ? nLabelAnchor : "middle";
          return (
            <g key={k}>
              <line
                x1={x}
                y1={axisY - 4}
                x2={x}
                y2={axisY + 4}
                style={{ stroke: "var(--cream)" }}
                strokeWidth={labeled ? 1.5 : 0.9}
              />
              {labeled ? (
                <text
                  x={textX}
                  y={tickLabelY}
                  textAnchor={anchor}
                  fontSize={10.5}
                  style={{ fill: "var(--chart-axis)", ...HALO_STYLE }}
                  className="font-mono-code"
                >
                  {k}
                </text>
              ) : null}
            </g>
          );
        })}

        {/* Llave entre 0 y 1 (vista esquemática, estilo pizarra) */}
        {view === "schematic" && bracePath ? (
          <path d={bracePath} fill="none" style={{ stroke: "var(--chart-axis)" }} strokeWidth={1.2} />
        ) : null}

        {/* Flecha de equivalencia P (en t = 0) */}
        {showP ? (
          <g>
            <line
              x1={x0}
              y1={axisY}
              x2={x0}
              y2={eqTipY}
              style={{ stroke: "var(--chart-2)" }}
              strokeWidth={mode === "P" ? 2.6 : 2.1}
            />
            <polygon
              points={arrowHeadPoints(x0, eqTipY, eqDir, 5.2, 10)}
              style={{ fill: "var(--chart-2)" }}
            />
            <text
              x={16}
              y={eqLabelY}
              textAnchor="start"
              fontSize={12.5}
              fontWeight={700}
              style={{ fill: mode === "P" ? "var(--orange-soft)" : "var(--cream)", ...HALO_STYLE }}
              className="font-mono-code"
            >
              {`P = ${formatAmount(P)}`}
            </text>
          </g>
        ) : null}

        {/* Flecha de equivalencia F (en t = n) */}
        {showF ? (
          <g>
            <line
              x1={xn}
              y1={axisY}
              x2={xn}
              y2={eqTipY}
              style={{ stroke: "var(--chart-2)" }}
              strokeWidth={mode === "F" ? 2.6 : 2.1}
            />
            <polygon
              points={arrowHeadPoints(xn, eqTipY, eqDir, 5.2, 10)}
              style={{ fill: "var(--chart-2)" }}
            />
            <text
              x={W - 16}
              y={eqLabelY}
              textAnchor="end"
              fontSize={12.5}
              fontWeight={700}
              style={{ fill: mode === "F" ? "var(--orange-soft)" : "var(--cream)", ...HALO_STYLE }}
              className="font-mono-code"
            >
              {`F = ${formatAmount(F)}`}
            </text>
          </g>
        ) : null}

        {/* Anotación de la tasa de interés i junto al eje */}
        <text
          x={midX}
          y={iLabelY}
          textAnchor="middle"
          fontSize={11.5}
          fontWeight={600}
          style={{ fill: "var(--sand)", ...HALO_STYLE }}
          className="font-mono-code"
        >
          {iText}
        </text>

        {/* VISTA 1: Diagrama de flechas por período (estilo Ej. resuelto 1, pág. 34) */}
        {view === "arrows" ? (
          <g>
            {envelopeArea ? <path d={envelopeArea} fill="url(#engineer-grad-fill)" opacity={0.48} /> : null}

            {/* Flechas individuales de flujo de caja X_1 .. X_n */}
            {geometry.arrowPoints.map((pt, index) => {
              const isActive = active === index;
              return (
                <g key={index}>
                  <line
                    x1={pt.x}
                    y1={axisY}
                    x2={pt.x}
                    y2={pt.y}
                    style={{ stroke: isActive ? "var(--cream)" : "var(--chart-1)" }}
                    strokeWidth={isActive ? 2.6 : n > 28 ? 1.4 : 1.9}
                  />
                  {showHeads || isActive ? (
                    <polygon
                      points={arrowHeadPoints(pt.x, pt.y, seriesDir, headHalfW, headLen)}
                      style={{ fill: isActive ? "var(--cream)" : "var(--chart-1)" }}
                    />
                  ) : null}
                </g>
              );
            })}

            {/* Curva envolvente del gradiente geométrico */}
            {n > 1 ? (
              <path
                d={envelopePath}
                fill="none"
                style={{ stroke: "var(--orange-soft)" }}
                strokeWidth={2}
                strokeLinecap="round"
                opacity={0.92}
              />
            ) : null}

            {/* Overlay opcional: flujo descontado */}
            {showDiscounted ? (
              <g>
                {n > 1 ? (
                  <path
                    d={catmullRomPath(geometry.discPoints)}
                    fill="none"
                    style={{ stroke: "var(--chart-2)" }}
                    strokeWidth={1.8}
                    strokeDasharray="5 4"
                  />
                ) : null}
                {geometry.discPoints.map((pt, index) => (
                  <circle
                    key={index}
                    cx={pt.x}
                    cy={pt.y}
                    r={active === index ? 4.5 : 2.8}
                    style={{ fill: "var(--chart-point-bg)", stroke: "var(--chart-2)" }}
                    strokeWidth={1.8}
                  />
                ))}
              </g>
            ) : null}

            {/* Etiqueta del primer pago A (en k = 1) */}
            <text
              x={x1}
              y={seriesUp ? firstTip.y - 12 : firstTip.y + 18}
              textAnchor={n === 1 ? "middle" : "start"}
              fontSize={11}
              fontWeight={600}
              style={{ fill: mode === "A" ? "var(--orange-soft)" : "var(--cream)", ...HALO_STYLE }}
              className="font-mono-code"
            >
              {`A = ${formatAmount(firstPayment)}`}
            </text>

            {/* Etiqueta del último pago X_n (en k = n) */}
            {showLastLabel ? (
              <text
                x={xn}
                y={seriesUp ? lastTip.y - 12 : lastTip.y + 18}
                textAnchor="end"
                fontSize={11}
                fontWeight={600}
                style={{ fill: "var(--sand)", ...HALO_STYLE }}
                className="font-mono-code"
              >
                {`X${n} = ${formatAmount(lastPayment)}`}
              </text>
            ) : null}

            {/* Etiqueta de la tasa g cerca de la envolvente */}
            {n > 1 ? (
              <text
                x={midX}
                y={gLabelY}
                textAnchor="middle"
                fontSize={11.5}
                fontWeight={700}
                style={{ fill: "var(--orange-soft)", ...HALO_STYLE }}
                className="font-mono-code"
              >
                {gText}
              </text>
            ) : null}

            {/* Guía vertical del período inspeccionado */}
            {activePoint ? (
              <line
                x1={activePoint.x}
                y1={Math.min(axisY, activePoint.y) - 8}
                x2={activePoint.x}
                y2={Math.max(axisY, activePoint.y) + 8}
                style={{ stroke: "var(--chart-marker)" }}
                strokeDasharray="3 3"
              />
            ) : null}
          </g>
        ) : (
          /* VISTA 2: Esquema base A + cuña curva g (estilo pizarra pág. 33 y Ej. resuelto 2 pág. 34) */
          <g>
            {isFlat ? (
              <g>
                <rect
                  x={x1}
                  y={Math.min(axisY, baseY)}
                  width={Math.max(xn - x1, 2)}
                  height={Math.abs(baseY - axisY)}
                  fill="var(--chart-1-fill)"
                  style={{ stroke: "var(--chart-1)" }}
                  strokeWidth={2}
                />
                <text
                  x={midX}
                  y={(axisY + baseY) / 2 + 4}
                  textAnchor="middle"
                  fontSize={12}
                  fontWeight={600}
                  style={{ fill: "var(--cream)", ...HALO_STYLE }}
                  className="font-mono-code"
                >
                  {`A = ${formatAmount(input.A)} / período`}
                </text>
              </g>
            ) : isGrowing ? (
              <g>
                {/* Rectángulo base constante A */}
                <rect
                  x={x1}
                  y={Math.min(axisY, baseY)}
                  width={Math.max(xn - x1, 2)}
                  height={Math.abs(baseY - axisY)}
                  fill="var(--chart-1-fill)"
                  opacity={0.75}
                  style={{ stroke: "var(--chart-1)" }}
                  strokeWidth={1.8}
                />
                {/* Cuña exponencial del gradiente g */}
                {n > 1 ? (
                  <>
                    <path
                      d={`${schematicCurvePath} L ${xn} ${baseY} L ${x1} ${baseY} Z`}
                      fill="url(#engineer-grad-fill)"
                    />
                    <path
                      d={schematicCurvePath}
                      fill="none"
                      style={{ stroke: "var(--orange-soft)" }}
                      strokeWidth={2.2}
                    />
                    <line
                      x1={xn}
                      y1={baseY}
                      x2={xn}
                      y2={endY}
                      style={{ stroke: "var(--orange-soft)" }}
                      strokeWidth={2}
                    />
                  </>
                ) : null}
                {/* Flecha inicial A en t = 1 */}
                <line
                  x1={x1}
                  y1={axisY}
                  x2={x1}
                  y2={baseY}
                  style={{ stroke: "var(--cream)" }}
                  strokeWidth={2.2}
                />
                <polygon
                  points={arrowHeadPoints(x1, baseY, seriesDir, 4.8, 9)}
                  style={{ fill: "var(--cream)" }}
                />
                {/* Etiqueta A dentro del rectángulo */}
                <text
                  x={midX}
                  y={(axisY + baseY) / 2 + 4}
                  textAnchor="middle"
                  fontSize={12}
                  fontWeight={600}
                  style={{ fill: mode === "A" ? "var(--orange-soft)" : "var(--cream)", ...HALO_STYLE }}
                  className="font-mono-code"
                >
                  {`A = ${formatAmount(input.A)} / período`}
                </text>
                {/* Etiqueta g junto a la cuña */}
                {n > 1 ? (
                  <text
                    x={midX}
                    y={gLabelY}
                    textAnchor="middle"
                    fontSize={12}
                    fontWeight={700}
                    style={{ fill: "var(--orange-soft)", ...HALO_STYLE }}
                    className="font-mono-code"
                  >
                    {gText}
                  </text>
                ) : null}
              </g>
            ) : (
              /* Gradiente Geométrico Decreciente (G.G.D.) */
              <g>
                {/* Referencia punteada del pago inicial A */}
                {n > 1 ? (
                  <line
                    x1={x1}
                    y1={baseY}
                    x2={xn}
                    y2={baseY}
                    style={{ stroke: "var(--chart-axis)" }}
                    strokeWidth={1.3}
                    strokeDasharray="5 4"
                  />
                ) : null}
                {/* Área bajo la curva decreciente */}
                {n > 1 ? (
                  <>
                    <path
                      d={`${schematicCurvePath} L ${xn} ${axisY} L ${x1} ${axisY} Z`}
                      fill="url(#engineer-grad-fill)"
                    />
                    <path
                      d={schematicCurvePath}
                      fill="none"
                      style={{ stroke: "var(--orange-soft)" }}
                      strokeWidth={2.2}
                    />
                    <line
                      x1={xn}
                      y1={axisY}
                      x2={xn}
                      y2={endY}
                      style={{ stroke: "var(--orange-soft)" }}
                      strokeWidth={2}
                    />
                  </>
                ) : null}
                {/* Flecha inicial A en t = 1 */}
                <line
                  x1={x1}
                  y1={axisY}
                  x2={x1}
                  y2={baseY}
                  style={{ stroke: "var(--cream)" }}
                  strokeWidth={2.2}
                />
                <polygon
                  points={arrowHeadPoints(x1, baseY, seriesDir, 4.8, 9)}
                  style={{ fill: "var(--cream)" }}
                />
                <text
                  x={x1}
                  y={seriesUp ? baseY - 12 : baseY + 18}
                  textAnchor="start"
                  fontSize={11.5}
                  fontWeight={600}
                  style={{ fill: mode === "A" ? "var(--orange-soft)" : "var(--cream)", ...HALO_STYLE }}
                  className="font-mono-code"
                >
                  {`A = ${formatAmount(input.A)}`}
                </text>
                {n > 1 ? (
                  <>
                    <text
                      x={xn}
                      y={seriesUp ? endY - 12 : endY + 18}
                      textAnchor="end"
                      fontSize={11.5}
                      fontWeight={600}
                      style={{ fill: "var(--sand)", ...HALO_STYLE }}
                      className="font-mono-code"
                    >
                      {`X${n} = ${formatAmount(lastPayment)}`}
                    </text>
                    <text
                      x={midX}
                      y={gLabelY}
                      textAnchor="middle"
                      fontSize={12}
                      fontWeight={700}
                      style={{ fill: "var(--orange-soft)", ...HALO_STYLE }}
                      className="font-mono-code"
                    >
                      {gText}
                    </text>
                  </>
                ) : null}
              </g>
            )}
          </g>
        )}
      </svg>

      {view === "arrows" && activeRow ? (
        <div className="glass-inset flex flex-wrap items-center gap-x-5 gap-y-1 px-4 py-2 text-sm">
          <span className="font-semibold text-[var(--sand)]">Período {activeRow.period}</span>
          <span className="text-[var(--cream)]">
            Flujo X<sub>{activeRow.period}</sub>:{" "}
            <span className="font-mono-code">{formatAmount(activeRow.payment)}</span>
          </span>
          {showDiscounted ? (
            <span className="text-[var(--cream)]">
              Descontado: <span className="font-mono-code">{formatAmount(activeRow.discounted)}</span>
            </span>
          ) : null}
        </div>
      ) : (
        <p className="field-hint">
          {view === "arrows"
            ? "Diagrama de flujo de caja por período (0 a n). Pasa el cursor o toca para inspeccionar cada pago."
            : "Esquema resumido del gradiente geométrico con pago base A y variación g (como en pizarra)."}
        </p>
      )}
    </div>
  );
}
