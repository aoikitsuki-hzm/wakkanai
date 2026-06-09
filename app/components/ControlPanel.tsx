"use client";

import { useRef, useCallback, useState } from "react";
import type { DiatomiteParams } from "../types";

interface ControlPanelProps {
  timeValue: number;
  isPlaying: boolean;
  params: DiatomiteParams;
  onPlayPause: () => void;
  onTimeChange: (t: number) => void;
  onParamsChange: (p: DiatomiteParams) => void;
  onRandomizeSeed: () => void;
  onDownload: () => void;
}

function formatYearsAgo(t: number): string {
  const years = Math.round((1 - t) * 12_000_000);
  if (years === 0) return "Present";
  if (years >= 1_000_000) return `${(years / 1_000_000).toFixed(1)}M Years Ago`;
  return `${years.toLocaleString()} Years Ago`;
}

function phaseLabel(t: number): string {
  if (t < 0.3) return "堆積 — Sedimentation";
  if (t < 0.65) return "圧密・変成 — Compaction & Metamorphism";
  return "隆起 — Uplift";
}

const LABEL_STYLE = {
  fontFamily: "-apple-system, 'SF Pro Text', 'Helvetica Neue', sans-serif",
  fontSize: "0.68rem",
  fontWeight: 400,
  letterSpacing: "0.05em",
  color: "rgba(255,255,255,0.45)",
  textTransform: "uppercase" as const,
};

function ParamSlider({
  label,
  sublabel,
  value,
  onChange,
}: {
  label: string;
  sublabel: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex justify-between items-baseline">
        <span style={LABEL_STYLE}>{label}</span>
        <span style={{ ...LABEL_STYLE, color: "rgba(255,255,255,0.28)", fontSize: "0.62rem" }}>
          {sublabel}
        </span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={Math.round(value * 100)}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
        className="w-full appearance-none"
        style={{
          height: "2px",
          borderRadius: "2px",
          outline: "none",
          cursor: "pointer",
          background: `linear-gradient(to right, rgba(255,255,255,0.7) ${value * 100}%, rgba(255,255,255,0.15) ${value * 100}%)`,
          accentColor: "rgba(255,255,255,0.8)",
        }}
      />
    </div>
  );
}

export default function ControlPanel({
  timeValue,
  isPlaying,
  params,
  onPlayPause,
  onTimeChange,
  onParamsChange,
  onRandomizeSeed,
  onDownload,
}: ControlPanelProps) {
  const [showParams, setShowParams] = useState(false);

  const handleSlider = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onTimeChange(Number(e.target.value) / 1000);
    },
    [onTimeChange]
  );

  const setParam = useCallback(
    (key: keyof DiatomiteParams) => (v: number) => {
      onParamsChange({ ...params, [key]: v });
    },
    [params, onParamsChange]
  );

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-10 flex justify-center pb-8 px-4"
      style={{ pointerEvents: "none" }}
    >
      <div
        className="w-full max-w-2xl rounded-2xl px-6 py-5 flex flex-col gap-4"
        style={{
          pointerEvents: "all",
          background: "rgba(14, 14, 16, 0.75)",
          backdropFilter: "blur(24px) saturate(180%)",
          WebkitBackdropFilter: "blur(24px) saturate(180%)",
          border: "1px solid rgba(255,255,255,0.10)",
          boxShadow: "0 8px 40px rgba(0,0,0,0.5)",
        }}
      >
        {/* Year display */}
        <div className="flex items-baseline justify-between">
          <span
            style={{
              fontFamily: "-apple-system, 'SF Pro Display', 'Helvetica Neue', sans-serif",
              fontSize: "1.5rem",
              fontWeight: 300,
              letterSpacing: "0.04em",
              color: "rgba(255,255,255,0.92)",
            }}
          >
            {formatYearsAgo(timeValue)}
          </span>
          <span style={{ ...LABEL_STYLE, color: "rgba(255,255,255,0.45)" }}>
            {phaseLabel(timeValue)}
          </span>
        </div>

        {/* Timeline slider */}
        <div className="relative flex items-center h-6">
          <input
            type="range"
            min={0}
            max={1000}
            value={Math.round(timeValue * 1000)}
            onChange={handleSlider}
            className="w-full appearance-none"
            style={{
              height: "3px",
              borderRadius: "2px",
              outline: "none",
              cursor: "pointer",
              background: `linear-gradient(to right, rgba(255,255,255,0.85) ${timeValue * 100}%, rgba(255,255,255,0.18) ${timeValue * 100}%)`,
              accentColor: "rgba(255,255,255,0.9)",
            }}
          />
        </div>

        {/* Timeline epoch labels */}
        <div className="flex justify-between" style={{ marginTop: "-8px" }}>
          {["12M", "9M", "6M", "3M", "0"].map((label) => (
            <span key={label} style={{ ...LABEL_STYLE, color: "rgba(255,255,255,0.3)", fontSize: "0.65rem" }}>
              {label}
            </span>
          ))}
        </div>

        {/* Parameter panel (collapsible) */}
        {showParams && (
          <div
            className="flex flex-col gap-3 pt-1 pb-1"
            style={{ borderTop: "1px solid rgba(255,255,255,0.08)" }}
          >
            <ParamSlider
              label="地圧 Pressure"
              sublabel="warp intensity"
              value={params.pressure}
              onChange={setParam("pressure")}
            />
            <ParamSlider
              label="地熱 Heat"
              sublabel="fiber complexity"
              value={params.heat}
              onChange={setParam("heat")}
            />
            <ParamSlider
              label="堆積密度 Density"
              sublabel="line count"
              value={params.density}
              onChange={setParam("density")}
            />
            {/* Seed row */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-baseline gap-2">
                <span style={LABEL_STYLE}>シード Seed</span>
                <span
                  style={{
                    fontFamily: "-apple-system, 'SF Pro Mono', monospace",
                    fontSize: "0.75rem",
                    color: "rgba(255,255,255,0.55)",
                    letterSpacing: "0.05em",
                  }}
                >
                  {String(params.seed).padStart(4, "0")}
                </span>
              </div>
              <button
                onClick={onRandomizeSeed}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg"
                style={{
                  background: "rgba(255,255,255,0.08)",
                  border: "1px solid rgba(255,255,255,0.12)",
                  color: "rgba(255,255,255,0.6)",
                  cursor: "pointer",
                  fontSize: "0.7rem",
                  letterSpacing: "0.04em",
                  fontFamily: "-apple-system, 'SF Pro Text', sans-serif",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.14)")}
                onMouseLeave={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.08)")}
              >
                <svg width="11" height="11" viewBox="0 0 16 16" fill="currentColor">
                  <path d="M13.5 2.5l-3 3m0 0l3 3m-3-3h2a5 5 0 010 10H4m0 0l3-3m-3 3l3 3" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                Randomize
              </button>
            </div>
          </div>
        )}

        {/* Controls row */}
        <div className="flex items-center justify-between gap-3 pt-1">
          {/* Play / Pause */}
          <button
            onClick={onPlayPause}
            className="flex items-center justify-center rounded-full transition-all duration-150"
            style={{
              width: 44,
              height: 44,
              background: "rgba(255,255,255,0.1)",
              border: "1px solid rgba(255,255,255,0.15)",
              color: "rgba(255,255,255,0.9)",
              cursor: "pointer",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.18)")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.10)")}
            onMouseDown={(e) => (e.currentTarget.style.transform = "scale(0.94)")}
            onMouseUp={(e) => (e.currentTarget.style.transform = "scale(1)")}
            title={isPlaying ? "Pause" : "Play"}
          >
            {isPlaying ? (
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                <rect x="3" y="2" width="4" height="12" rx="1.5" />
                <rect x="9" y="2" width="4" height="12" rx="1.5" />
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                <path d="M4 2.5l10 5.5-10 5.5V2.5z" />
              </svg>
            )}
          </button>

          {/* Spacer */}
          <div className="flex-1" />

          {/* Parameters toggle */}
          <button
            onClick={() => setShowParams((v) => !v)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl transition-all duration-150"
            style={{
              background: showParams ? "rgba(255,255,255,0.14)" : "rgba(255,255,255,0.07)",
              border: `1px solid ${showParams ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.12)"}`,
              color: showParams ? "rgba(255,255,255,0.85)" : "rgba(255,255,255,0.5)",
              cursor: "pointer",
              fontSize: "0.72rem",
              letterSpacing: "0.04em",
              fontFamily: "-apple-system, 'SF Pro Text', sans-serif",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.16)")}
            onMouseLeave={(e) => (e.currentTarget.style.background = showParams ? "rgba(255,255,255,0.14)" : "rgba(255,255,255,0.07)")}
          >
            <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor">
              <circle cx="4" cy="8" r="1.5"/><circle cx="8" cy="8" r="1.5"/><circle cx="12" cy="8" r="1.5"/>
            </svg>
            Params
          </button>

          {/* Reset */}
          <button
            onClick={() => onTimeChange(0)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl transition-all duration-150"
            style={{
              background: "rgba(255,255,255,0.07)",
              border: "1px solid rgba(255,255,255,0.12)",
              color: "rgba(255,255,255,0.6)",
              cursor: "pointer",
              fontSize: "0.72rem",
              letterSpacing: "0.04em",
              fontFamily: "-apple-system, 'SF Pro Text', sans-serif",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.12)")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.07)")}
          >
            Reset
          </button>

          {/* SVG Download */}
          <button
            onClick={onDownload}
            className="flex items-center gap-2 px-4 py-2 rounded-xl transition-all duration-150"
            style={{
              background: "rgba(255,255,255,0.92)",
              border: "none",
              color: "#0a0a0a",
              cursor: "pointer",
              fontSize: "0.75rem",
              fontWeight: 500,
              letterSpacing: "0.04em",
              fontFamily: "-apple-system, 'SF Pro Text', sans-serif",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(255,255,255,1)")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.92)")}
            onMouseDown={(e) => (e.currentTarget.style.transform = "scale(0.96)")}
            onMouseUp={(e) => (e.currentTarget.style.transform = "scale(1)")}
          >
            <svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor">
              <path d="M8 1a1 1 0 011 1v7.586l2.293-2.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 111.414-1.414L7 9.586V2a1 1 0 011-1zM2 13a1 1 0 112 0h8a1 1 0 112 0H2z"/>
            </svg>
            Export SVG
          </button>
        </div>
      </div>
    </div>
  );
}
