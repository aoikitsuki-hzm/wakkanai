"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import dynamic from "next/dynamic";
import ControlPanel from "./components/ControlPanel";
import { DEFAULT_PARAMS } from "./types";
import type { DiatomiteParams } from "./types";

const GenerativeCanvas = dynamic(
  () => import("./components/GenerativeCanvas"),
  { ssr: false }
);

export default function Home() {
  const [timeValue, setTimeValue] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [params, setParams] = useState<DiatomiteParams>(DEFAULT_PARAMS);
  const getSvgRef = useRef<(() => string) | null>(null);

  // Refs for RAF loop — avoid stale closures
  const isPlayingRef = useRef(false);
  const timeRef = useRef(0);
  const rafRef = useRef(0);
  isPlayingRef.current = isPlaying;
  timeRef.current = timeValue;

  // Animation loop — setInterval based, updates timeValue state
  useEffect(() => {
    if (!isPlaying) return;

    const id = setInterval(() => {
      setTimeValue((prev) => {
        const next = Math.min(prev + 0.001, 1);
        if (next >= 1) {
          setIsPlaying(false);
          clearInterval(id);
        }
        return next;
      });
    }, 33); // ~30fps

    return () => clearInterval(id);
  }, [isPlaying]);

  // Debug: log timeValue changes

  const handleSvgReady = useCallback((fn: () => string) => {
    getSvgRef.current = fn;
  }, []);

  const handleDownload = useCallback(() => {
    if (!getSvgRef.current) return;
    const svgString = getSvgRef.current();
    const blob = new Blob([svgString], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `wakkanai-diatomite-${Math.round((1 - timeRef.current) * 12)}M.svg`;
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  const handlePlayPause = useCallback(() => {
    setIsPlaying((prev) => !prev);
  }, []);

  const handleTimeChange = useCallback((t: number) => {
    setTimeValue(t);
  }, []);

  const handleParamsChange = useCallback((p: DiatomiteParams) => {
    setParams(p);
  }, []);

  const handleRandomizeSeed = useCallback(() => {
    setParams((prev) => ({ ...prev, seed: Math.floor(Math.random() * 10000) }));
  }, []);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-black">
      {/* Title watermark */}
      <div
        className="absolute top-8 left-8 z-10 pointer-events-none"
        style={{ userSelect: "none" }}
      >
        <div
          style={{
            fontFamily: "-apple-system, 'SF Pro Display', 'Helvetica Neue', sans-serif",
            fontSize: "0.65rem",
            fontWeight: 500,
            letterSpacing: "0.18em",
            textTransform: "uppercase",
            color: "rgba(255,255,255,0.22)",
          }}
        >
          稚内珪藻土
        </div>
        <div
          style={{
            fontFamily: "-apple-system, 'SF Pro Display', 'Helvetica Neue', sans-serif",
            fontSize: "0.58rem",
            fontWeight: 300,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            color: "rgba(255,255,255,0.14)",
            marginTop: "2px",
          }}
        >
          Wakkanai Diatomite — Generative System
        </div>
      </div>

      <GenerativeCanvas
        timeValue={timeValue}
        params={params}
        onSvgReady={handleSvgReady}
        onTimeChange={handleTimeChange}
      />

      <ControlPanel
        timeValue={timeValue}
        isPlaying={isPlaying}
        params={params}
        onPlayPause={handlePlayPause}
        onTimeChange={handleTimeChange}
        onParamsChange={handleParamsChange}
        onRandomizeSeed={handleRandomizeSeed}
        onDownload={handleDownload}
      />
    </main>
  );
}
