"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { decimalToPercent } from "@/lib/finance/geometric-gradient";
import type { ProblemExtraction } from "@/lib/problem-parser";
import { compute, EMPTY_FORM, type FormState, type Mode } from "./model";
import { CalculatorHeader } from "./CalculatorHeader";
import { ModeSelector } from "./ModeSelector";
import { VariablesForm } from "./VariablesForm";
import { ImageUploader } from "./ImageUploader";
import { CashFlowChart } from "./CashFlowChart";
import { ResultsPanel } from "./ResultsPanel";
import { PaymentSchedule } from "./PaymentSchedule";
import { ExplanationSection } from "./ExplanationSection";
import { IconChart, IconSpark } from "./Icons";

export function Calculator() {
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [submitted, setSubmitted] = useState(false);
  const [computing, setComputing] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);

  const onField = useCallback(<K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  }, []);

  const onMode = useCallback((mode: Mode) => {
    setForm((prev) => ({ ...prev, mode }));
  }, []);

  const handleExtract = useCallback((extraction: ProblemExtraction) => {
    setForm((prev) => {
      const next: FormState = { ...prev };
      if (extraction.A.value !== null) next.A = String(extraction.A.value);
      if (extraction.i.value !== null) next.i = String(round(decimalToPercent(extraction.i.value)));
      if (extraction.g.value !== null) next.g = String(round(decimalToPercent(extraction.g.value)));
      if (extraction.n.value !== null) next.n = String(extraction.n.value);
      if (extraction.kind.value !== null) next.kind = extraction.kind.value;
      if (extraction.unknown.value !== null && extraction.unknown.confidence >= 0.5) {
        next.mode = extraction.unknown.value;
      }
      // Cuando la incógnita es A o n, el gran importe es la meta (valor objetivo),
      // no el primer pago: lo colocamos en el campo correspondiente.
      if ((next.mode === "A" || next.mode === "n") && extraction.target.value !== null) {
        next.targetType = extraction.target.type ?? "F";
        next.targetValue = String(extraction.target.value);
        if (next.mode === "A") next.A = "";
      }
      return next;
    });
  }, []);

  // Recalcula en vivo una vez que el usuario ha pulsado «Calcular».
  const result = useMemo(() => (submitted ? compute(form) : null), [submitted, form]);

  function handleCalculate() {
    setComputing(true);
    setSubmitted(true);
    window.requestAnimationFrame(() => {
      window.setTimeout(() => {
        setComputing(false);
        resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 260);
    });
  }

  const invalidField = result && !result.ok ? result.field : null;
  const computed = result && result.ok ? result.computed : null;

  return (
    <div className="relative z-10 mx-auto w-full max-w-3xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
      {/* 1 · Encabezado */}
      <CalculatorHeader />

      {/* 2 · Formulario de variables */}
      <section className="glass reveal reveal-2 p-5 sm:p-7">
        <div className="mb-4 flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[rgba(200,121,69,0.18)] text-[var(--orange)]">
            <IconSpark size={17} />
          </span>
          <h2 className="text-lg font-semibold text-[var(--cream)]">Datos de la serie</h2>
        </div>
        <div className="space-y-5">
          <ModeSelector mode={form.mode} onChange={onMode} />
          <div className="h-px bg-[rgba(215,185,138,0.14)]" />
          <VariablesForm form={form} invalidField={invalidField} onField={onField} />
        </div>
      </section>

      {/* 3 · Carga de imágenes */}
      <section className="glass reveal reveal-3 p-5 sm:p-7">
        <ImageUploader onExtract={handleExtract} />
      </section>

      {/* 4 · Botón de cálculo */}
      <div className="reveal reveal-4 space-y-3">
        <button type="button" className="btn-primary" onClick={handleCalculate} disabled={computing}>
          {computing ? (
            <span className="inline-flex items-center justify-center gap-2">
              <span className="spinner" aria-hidden="true" />
              Calculando…
            </span>
          ) : (
            <span className="inline-flex items-center justify-center gap-2">
              <IconSpark size={18} />
              Calcular
            </span>
          )}
        </button>
        {result && !result.ok ? (
          <p className="alert-error">{result.message}</p>
        ) : null}
      </div>

      {/* 5-7 · Resultados, gráfico y tabla */}
      <div ref={resultsRef} className="scroll-mt-6 space-y-6">
        {computed ? (
          <>
            <section className="glass reveal p-5 sm:p-7">
              <ResultsPanel computed={computed} />
            </section>

            <section className="glass reveal p-5 sm:p-7">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[rgba(200,121,69,0.18)] text-[var(--orange)]">
                    <IconChart size={17} />
                  </span>
                  <h2 className="text-lg font-semibold text-[var(--cream)]">Diagrama de flujo de caja</h2>
                </div>
                <span className="pill" style={{ textTransform: "none" }}>n = {computed.input.n}</span>
              </div>
              <CashFlowChart
                schedule={computed.cashFlowSchedule}
                discounted={computed.discounted}
                input={computed.input}
                P={computed.P}
                F={computed.F}
                mode={computed.mode}
                targetType={form.targetType}
              />
            </section>

            <section className="glass reveal p-5 sm:p-7">
              <h2 className="mb-3 text-lg font-semibold text-[var(--cream)]">Plan de flujos por período</h2>
              <PaymentSchedule schedule={computed.cashFlowSchedule} discounted={computed.discounted} />
            </section>
          </>
        ) : (
          <section className="glass flex min-h-[220px] flex-col items-center justify-center gap-3 p-8 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[rgba(200,121,69,0.16)] text-[var(--orange)]">
              <IconChart size={28} />
            </span>
            <p className="text-base font-medium text-[var(--cream)]">Completa los datos y pulsa «Calcular»</p>
            <p className="field-hint max-w-xs">
              Aquí aparecerán el resultado, el gráfico interactivo de los flujos y la tabla por período.
            </p>
          </section>
        )}
      </div>

      {/* 8 · Explicación */}
      <section className="glass reveal p-5 sm:p-7">
        <ExplanationSection />
      </section>

      <footer className="pb-4 pt-2 text-center text-xs text-[var(--muted)]">
        Sistemas Económicos · Grupo 5 — Series variables con gradiente geométrico
      </footer>
    </div>
  );
}

function round(value: number): number {
  return Math.round(value * 1e6) / 1e6;
}
