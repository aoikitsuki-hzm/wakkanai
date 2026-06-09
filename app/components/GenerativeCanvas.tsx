"use client";

import { useEffect, useRef, useCallback } from "react";
import type p5Type from "p5";
import type { DiatomiteParams } from "../types";

interface GenerativeCanvasProps {
  timeValue: number;
  params: DiatomiteParams;
  onTimeChange: (t: number) => void;
  onSvgReady: (getSvg: () => string) => void;
}

function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Multi-octave noise via sine harmonics
function noise2(x: number, y: number, octaves = 6): number {
  let v = 0, a = 0.5, f = 1.0;
  for (let i = 0; i < octaves; i++) {
    v += a * (Math.sin(x * f * 1.7 + Math.cos(y * f * 1.3)) * 0.5 + 0.5);
    a *= 0.5; f *= 2.1;
  }
  return v;
}

export default function GenerativeCanvas({
  timeValue,
  params,
  onTimeChange,
  onSvgReady,
}: GenerativeCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const p5Ref = useRef<p5Type | null>(null);
  const drawSceneRef = useRef<((t: number, p: DiatomiteParams) => void) | null>(null);
  const svgPathsRef = useRef<string[]>([]);
  const svgSizeRef = useRef({ w: 0, h: 0 });
  const timeRef = useRef(timeValue);
  const paramsRef = useRef(params);
  timeRef.current = timeValue;
  paramsRef.current = params;

  const getSvgString = useCallback(() => {
    const { w, h } = svgSizeRef.current;
    if (!w || !h) return "";
    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}">
  <rect width="${w}" height="${h}" fill="white"/>
  ${svgPathsRef.current.join("\n")}
</svg>`;
  }, []);

  useEffect(() => { onSvgReady(getSvgString); }, [getSvgString, onSvgReady]);

  useEffect(() => {
    let destroyed = false;

    const initP5 = async () => {
      const p5Module = await import("p5");
      if (destroyed) return;
      const P5 = p5Module.default;

      const sketch = (p: p5Type) => {
        let W = 0, H = 0;

        function drawLine(
          pts: [number, number][],
          r: number, g: number, b: number,
          alpha: number, sw: number
        ): string {
          if (pts.length < 2) return "";
          p.stroke(r, g, b, alpha);
          p.strokeWeight(sw);
          for (let i = 1; i < pts.length; i++) {
            p.line(pts[i-1][0], pts[i-1][1], pts[i][0], pts[i][1]);
          }
          let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
          for (let i = 1; i < pts.length; i++) {
            d += ` L ${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)}`;
          }
          const op = (alpha / 255).toFixed(3);
          return `<path d="${d}" stroke="rgb(${r},${g},${b})" stroke-width="${sw.toFixed(2)}" stroke-opacity="${op}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
        }

        function drawScene(t: number, pr: DiatomiteParams) {
          p.background(248, 242, 230);
          svgSizeRef.current = { w: W, h: H };
          const paths: string[] = [];

          p.strokeCap(p.ROUND);

          // ── 地質フェーズ ──────────────────────────────────────────────
          // ph1: 堆積の進行 (0→1 over full timeline)
          // pressure and heat build proportionally with depth
          const ph1 = Math.max(0, Math.min(1, t));

          // 地層の総本数 — densityで制御、多いほど細かい層
          // 稚内珪藻土の特徴: 極めて細かい層が密集
          const totalLines = Math.floor(40 + ph1 * (280 + pr.density * 400));
          const segs = Math.floor(W / 3);

          const rng = mulberry32(pr.seed * 10000 + Math.floor(t * 200));

          for (let i = 0; i < totalLines; i++) {
            // 層の深度比 (0=最上層=新しい, 1=最下層=古い・深い)
            const depth = i / totalLines;

            // 堆積進行: 深い層ほど早い段階で形成される
            // t < depth なら未堆積 (不可視)
            const formationT = depth;
            if (t < formationT * 0.95) continue;

            // ── 層の基準Y座標 ────────────────────────────────────────
            // 深い層は下、浅い層は上 (地質的に正しい配置)
            const baseY = H * (1.0 - depth) + rng() * (H / totalLines) * 1.2;
            if (baseY < 0 || baseY > H) continue;

            // ── 地圧・地熱は深さに比例して蓄積 ─────────────────────
            // 浅い(新しい)層: 圧力・熱ほぼなし
            // 深い(古い)層: 圧力・熱が強く蓄積
            const depthPressure = depth * depth * pr.pressure;      // 二乗で深層集中
            const depthHeat     = depth * pr.heat;

            // ── 線の太さ: 深いほど圧縮で若干太く ────────────────────
            // 浅層: 0.2〜0.5px, 深層: 0.4〜1.2px
            const baseWeight = 0.2 + depth * 0.6 * (1 + pr.pressure * 0.8);
            const weightVariance = rng() * 0.35;
            // 時折太い層（圧縮帯）
            const isBoldLayer = rng() < (0.06 + depthPressure * 0.12);
            const sw = isBoldLayer
              ? 1.0 + depthPressure * 1.2 + rng() * 0.6
              : baseWeight + weightVariance;

            // ── 濃度: 深いほど鉄分・有機物が濃縮 ────────────────────
            // 浅層: 薄い / 深層: 濃い
            const baseAlpha = 30 + depth * 180 + depthPressure * 40;
            const lineAlpha = Math.min(220, baseAlpha * (0.5 + rng() * 0.7));

            // ── 色調: 珪藻土の層ごとの鉱物組成差 ────────────────────
            // 浅層: 明るいアンバー/クリーム
            // 深層: 深い錆茶/焦げ茶
            const lightness = 200 - depth * 100 + rng() * 40 - depthHeat * 30;
            const r = Math.min(255, Math.max(0, Math.floor(lightness)));
            const g = Math.min(255, Math.max(0, Math.floor(lightness * 0.58 + 8)));
            const b = Math.min(255, Math.max(0, Math.floor(lightness * 0.22 + 4)));

            // ── 変形量: 深さ×地圧で決まるワープ ────────────────────
            // 浅層: ほぼ直線 / 深層: 大きく波打つ
            const warpAmp = H * (0.004 + depthPressure * 0.18 + depthHeat * 0.05);
            // 熱による細かい振動（熱変成）
            const heatRipple = depthHeat * H * 0.025;
            // 圧縮による急峻な折れ（断層的）
            const faultiness = depthPressure * 0.3;

            const pts: [number, number][] = [];
            for (let s = 0; s <= segs; s++) {
              const x = (W * s) / segs;
              const nx = x / W, ny = baseY / H;

              // 大スケール変形 (地圧)
              const warp = warpAmp * (noise2(nx * 3 + pr.seed * 0.1, ny * 3 + t * 0.8 + depth) - 0.5) * 2;
              // 中スケール変形 (地層のうねり)
              const mid = (H * 0.012) * (noise2(nx * 8 + depth, ny * 5 + t * 1.5) - 0.5) * 2;
              // 細かい振動 (地熱による変成)
              const ripple = heatRipple * (noise2(nx * 22 + depth * 3, ny * 18 + t * 4) - 0.5) * 2;
              // 断層的な鋭い変位
              const fault = faultiness > 0 && rng() < faultiness * 0.003
                ? (rng() - 0.5) * H * 0.04
                : 0;

              pts.push([x, baseY + warp + mid + ripple + fault]);
            }

            const svg = drawLine(pts, r, g, b, lineAlpha, sw);
            if (svg) paths.push(svg);
          }

          // ── 微細繊維: 熱変成による鉱物再結晶の痕跡 ─────────────────
          // 地熱が高い深部にのみ現れる
          if (pr.heat > 0.15 && ph1 > 0.3) {
            const fiberCount = Math.floor(ph1 * pr.heat * (80 + pr.density * 120));
            for (let ff = 0; ff < fiberCount; ff++) {
              // 繊維は下半分（深部）に集中
              const sx = rng() * W;
              const sy = H * (0.4 + rng() * 0.6);
              const depth2 = sy / H;
              const depthH = depth2 * pr.heat;

              const len = 8 + rng() * (20 + depthH * 30);
              const sw2 = 0.15 + rng() * 0.22;
              const fa = depthH * (30 + rng() * 60);
              if (fa < 8) continue;

              const dk = 120 + rng() * 80 - depthH * 40;
              const dr = Math.min(255, Math.floor(dk));
              const dg = Math.min(255, Math.floor(dk * 0.56));
              const db2 = Math.min(255, Math.floor(dk * 0.20));

              // 地層方向に沿う繊維 (水平±地熱ゆらぎ)
              let cx2 = sx, cy2 = sy;
              const steps = Math.floor(len / 2);
              const pts2: [number, number][] = [[cx2, cy2]];
              const baseAngle = (rng() - 0.5) * 0.3 * (1 + depthH);
              for (let s = 0; s < steps; s++) {
                const jitter = (noise2(cx2 * 0.015 + ff * 0.1, cy2 * 0.015 + t * 2) - 0.5) * depthH * 0.8;
                cx2 += Math.cos(baseAngle + jitter) * 2.2;
                cy2 += Math.sin(baseAngle + jitter) * 2.2;
                if (cx2 < 0 || cx2 > W || cy2 < 0 || cy2 > H) break;
                pts2.push([cx2, cy2]);
              }
              const svg2 = drawLine(pts2, dr, dg, db2, fa, sw2);
              if (svg2) paths.push(svg2);
            }
          }

          svgPathsRef.current = paths;
        }

        drawSceneRef.current = drawScene;

        p.setup = () => {
          if (!containerRef.current) return;
          W = containerRef.current.clientWidth;
          H = containerRef.current.clientHeight;
          const cnv = p.createCanvas(W, H);
          cnv.parent(containerRef.current);
          p.noLoop();
          drawScene(timeRef.current, paramsRef.current);
        };

        p.windowResized = () => {
          if (!containerRef.current) return;
          W = containerRef.current.clientWidth;
          H = containerRef.current.clientHeight;
          p.resizeCanvas(W, H);
          drawScene(timeRef.current, paramsRef.current);
        };
      };

      const instance = new P5(sketch);
      p5Ref.current = instance;
    };

    initP5();
    return () => {
      destroyed = true;
      p5Ref.current?.remove();
      p5Ref.current = null;
      drawSceneRef.current = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    drawSceneRef.current?.(timeValue, params);
  }, [timeValue, params]);

  return (
    <div ref={containerRef} className="absolute inset-0" style={{ cursor: "crosshair" }} />
  );
}
