"use client";

import { useEffect } from "react";
import { preloadTesseractWorker } from "@/lib/problem-parser";
import { AmbientBackground } from "@/components/calculator/AmbientBackground";
import { Calculator } from "@/components/calculator/Calculator";

export default function Home() {
  useEffect(() => {
    void preloadTesseractWorker().catch((error: unknown) => {
      console.error("No se pudo precargar el motor OCR en español", error);
    });
  }, []);

  return (
    <main className="relative min-h-dvh w-full">
      <AmbientBackground />
      <Calculator />
    </main>
  );
}
