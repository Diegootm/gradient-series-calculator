"use client";

import { useRef, useState } from "react";
import {
  extractProblemWithGroqFallback,
  MAX_IMAGE_BYTES,
  PastedTextEngine,
  TesseractEngine,
  type GroqFallbackReason,
  type HybridExtractionResult,
  type ProblemExtraction,
} from "@/lib/problem-parser";
import { IconImage, IconReplace, IconTrash, IconUpload, IconWarning } from "./Icons";

interface Props {
  onExtract: (extraction: ProblemExtraction) => void;
}

const imageEngine = new TesseractEngine();
const textEngine = new PastedTextEngine();
const ACCEPTED = "image/png, image/jpeg, image/webp";

export function ImageUploader({ onExtract }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "working" | "done" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [engineBadge, setEngineBadge] = useState<"groq" | "local" | null>(null);
  const [fallbackReason, setFallbackReason] = useState<GroqFallbackReason | null>(null);
  const [dragging, setDragging] = useState(false);
  const [tab, setTab] = useState<"image" | "text">("image");
  const [pasted, setPasted] = useState("");

  function reset() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setFileName(null);
    setStatus("idle");
    setMessage(null);
    setWarnings([]);
    setEngineBadge(null);
    setFallbackReason(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  async function handleFile(file: File) {
    if (!file.type.startsWith("image/")) {
      setStatus("error");
      setMessage("El archivo debe ser una imagen (PNG, JPG o WebP).");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setStatus("error");
      setMessage("La imagen supera el límite de 5 MB.");
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(file));
    setFileName(file.name);
    setStatus("working");
    setMessage("Leyendo la imagen con OCR e interpretando datos…");
    setWarnings([]);
    setEngineBadge(null);
    setFallbackReason(null);
    try {
      const outcome = await extractProblemWithGroqFallback({ kind: "image", data: file }, imageEngine);
      finish(outcome);
    } catch (error) {
      setStatus("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "No se pudo procesar la imagen. Intenta con otra o ingresa los datos manualmente.",
      );
    }
  }

  async function handleText() {
    const value = pasted.trim();
    if (value === "") return;
    setStatus("working");
    setMessage("Analizando el enunciado…");
    setWarnings([]);
    setEngineBadge(null);
    setFallbackReason(null);
    try {
      const outcome = await extractProblemWithGroqFallback({ kind: "text", data: value }, textEngine);
      finish(outcome);
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "No se pudo analizar el texto.");
    }
  }

  function finish(outcome: HybridExtractionResult) {
    const { extraction, usedGroq, fallbackReason: reason } = outcome;
    const found: string[] = [];
    if (extraction.A.value !== null) found.push("A");
    if (extraction.i.value !== null) found.push("i");
    if (extraction.g.value !== null) found.push("g");
    if (extraction.n.value !== null) found.push("n");
    if (extraction.target.value !== null) found.push(extraction.target.type ?? "Meta");
    setStatus("done");
    setEngineBadge(usedGroq ? "groq" : "local");
    setFallbackReason(reason);
    setWarnings(extraction.warnings);
    setMessage(
      found.length > 0
        ? `Datos detectados: ${found.join(", ")}. Revísalos antes de calcular.`
        : "No se detectaron datos claros. Revisa el formulario e ingrésalos manualmente.",
    );
    onExtract(extraction);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 inline-flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-[rgba(169,94,62,0.3)] text-[var(--sand)]">
            <IconImage size={17} />
          </span>
          <div>
            <h3 className="text-base font-semibold text-[var(--cream)]">Cargar desde imagen o enunciado</h3>
            <p className="field-hint mt-0.5">Opcional. Rellena el formulario automáticamente; siempre puedes editarlo.</p>
          </div>
        </div>
        <div className="seg" role="tablist">
          <button type="button" className="seg-btn" data-active={tab === "image"} onClick={() => setTab("image")}>
            Imagen
          </button>
          <button type="button" className="seg-btn" data-active={tab === "text"} onClick={() => setTab("text")}>
            Texto
          </button>
        </div>
      </div>

      {tab === "image" ? (
        previewUrl ? (
          <div className="glass-inset p-3">
            <div className="flex gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt={fileName ?? "Imagen cargada"}
                className="h-24 w-24 flex-shrink-0 rounded-[12px] object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-[var(--cream)]">{fileName}</p>
                <p className="field-hint mt-1">{message}</p>
                <div className="mt-2 flex gap-2">
                  <button type="button" className="btn-ghost inline-flex items-center gap-1.5" onClick={() => inputRef.current?.click()}>
                    <IconReplace size={16} /> Reemplazar
                  </button>
                  <button type="button" className="btn-ghost inline-flex items-center gap-1.5" onClick={reset}>
                    <IconTrash size={16} /> Eliminar
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              const file = event.dataTransfer.files?.[0];
              if (file) void handleFile(file);
            }}
            className="glass-inset flex w-full flex-col items-center justify-center gap-2 px-4 py-8 text-center transition"
            style={{
              borderStyle: "dashed",
              borderColor: dragging ? "var(--orange)" : "rgba(215,185,138,0.22)",
              background: dragging ? "rgba(200,121,69,0.08)" : undefined,
            }}
          >
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[rgba(200,121,69,0.16)] text-[var(--orange)]">
              <IconUpload size={22} />
            </span>
            <span className="text-sm font-medium text-[var(--cream)]">
              Arrastra una imagen aquí o toca para seleccionarla
            </span>
            <span className="field-hint">PNG, JPG o WebP · máx. 5 MB</span>
          </button>
        )
      ) : (
        <div className="space-y-2">
          <textarea
            value={pasted}
            onChange={(event) => setPasted(event.target.value)}
            placeholder="Pega aquí el enunciado del problema…"
            rows={4}
            className="field-input"
            style={{ resize: "vertical" }}
          />
          <button
            type="button"
            className="btn-ghost"
            disabled={pasted.trim() === "" || status === "working"}
            onClick={() => void handleText()}
          >
            Analizar texto
          </button>
          {message ? <p className="field-hint">{message}</p> : null}
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED}
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void handleFile(file);
        }}
      />

      {status === "error" ? (
        <p className="alert-error">{message}</p>
      ) : null}

      {status === "done" && engineBadge !== null ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="pill">
            {engineBadge === "groq" ? "Interpretado con Groq IA + respaldo local" : "Analizado con parser local"}
          </span>
          {engineBadge === "local" && fallbackReason === "rate_limited" ? (
            <span className="field-hint">
              Límite gratuito de Groq alcanzado; se usó el analizador local automáticamente.
            </span>
          ) : null}
        </div>
      ) : null}

      {warnings.length > 0 ? (
        <ul className="space-y-1">
          {warnings.map((warning) => (
            <li key={warning} className="field-hint flex items-start gap-2">
              <IconWarning size={15} className="mt-0.5 flex-shrink-0 text-[var(--orange)]" />
              <span>{warning}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
