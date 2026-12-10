"use client";

import { useMemo, useState } from "react";
import { formatAmount, type CashFlowEntry } from "@/lib/finance/geometric-gradient";
import { IconArrowLeft, IconArrowRight, IconDownload } from "./Icons";

interface Props {
  schedule: CashFlowEntry[];
  discounted: number[];
}

const PAGE_SIZE = 10;

export function PaymentSchedule({ schedule, discounted }: Props) {
  const [page, setPage] = useState(0);

  const rows = useMemo(() => {
    const base = schedule.map((entry, index) => ({
      period: entry.period,
      payment: entry.payment,
      present: discounted[index] ?? 0,
    }));
    return base.map((row, index) => ({
      ...row,
      accumulated: base.slice(0, index + 1).reduce((sum, item) => sum + item.present, 0),
    }));
  }, [schedule, discounted]);

  const pageCount = Math.ceil(rows.length / PAGE_SIZE);
  const safePage = Math.min(page, pageCount - 1);
  const visibleRows = rows.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);

  function downloadCsv() {
    const header = "periodo,flujo,valor_descontado,acumulado_descontado";
    const body = rows
      .map((row) => [row.period, row.payment, row.present, row.accumulated].join(","))
      .join("\n");
    const blob = new Blob([`${header}\n${body}\n`], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "gradiente-geometrico-flujos.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="field-hint">
          Flujos de la serie por período. El acumulado descontado converge al valor presente (P).
        </p>
        <button type="button" className="btn-ghost inline-flex items-center gap-1.5" onClick={downloadCsv}>
          <IconDownload size={16} /> Descargar CSV
        </button>
      </div>

      <div className="scroll-x glass-inset" style={{ maxHeight: 360, overflowY: "auto" }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>Período</th>
              <th>Flujo (Bs)</th>
              <th>Descontado (Bs)</th>
              <th>Acumulado (Bs)</th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row) => (
              <tr key={row.period}>
                <td className="font-mono-code text-[var(--sand)]">{row.period}</td>
                <td className="font-mono-code text-[var(--cream)]">{formatAmount(row.payment)}</td>
                <td className="font-mono-code text-[var(--muted)]">{formatAmount(row.present)}</td>
                <td className="font-mono-code text-[var(--cream)]">{formatAmount(row.accumulated)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pageCount > 1 ? (
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            className="btn-ghost inline-flex items-center gap-1"
            disabled={safePage === 0}
            onClick={() => setPage(safePage - 1)}
          >
            <IconArrowLeft size={16} /> Anterior
          </button>
          <span className="field-hint">
            Página {safePage + 1} de {pageCount} · {rows.length} cuotas
          </span>
          <button
            type="button"
            className="btn-ghost inline-flex items-center gap-1"
            disabled={safePage >= pageCount - 1}
            onClick={() => setPage(safePage + 1)}
          >
            Siguiente <IconArrowRight size={16} />
          </button>
        </div>
      ) : null}
    </div>
  );
}
