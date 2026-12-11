"use client";

import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";

export type ChartBias = "bullish" | "bearish";
export type HighlightConcept =
  | "all"
  | "fvg"
  | "mss"
  | "liquidity"
  | "ob"
  | "killzone"
  | "displacement"
  | "draw"
  | "smt";

type Candle = {
  open: number;
  high: number;
  low: number;
  close: number;
  isBull: boolean;
};

/**
 * Deterministic ICT price-action generator:
 * Produces a realistic consolidation → liquidity sweep → MSS displacement →
 * FVG retrace → continuation leg pattern so the background chart always
 * tells an authentic ICT story.
 */
function buildCandles(bias: ChartBias, count: number): Candle[] {
  const candles: Candle[] = [];
  let price = bias === "bullish" ? 19420 : 19860;
  const dir = bias === "bullish" ? 1 : -1;

  for (let i = 0; i < count; i++) {
    const t = i / count;
    let delta = 0;
    let wickUp = 10;
    let wickDown = 10;

    if (t < 0.25) {
      // Accumulation range
      delta = Math.sin(i * 1.9) * 14;
      wickUp = 14 + (i % 3) * 5;
      wickDown = 14 + ((i + 1) % 3) * 5;
    } else if (t >= 0.25 && t < 0.34) {
      // Judas swing / Liquidity Sweep opposite to bias
      delta = -dir * (18 + (i % 2) * 8);
      wickUp = dir < 0 ? 44 : 10;
      wickDown = dir > 0 ? 46 : 10;
    } else if (t >= 0.34 && t < 0.48) {
      // Aggressive MSS + Displacement (creates FVG)
      delta = dir * (34 + (i % 3) * 12);
      wickUp = 12;
      wickDown = 10;
    } else if (t >= 0.48 && t < 0.62) {
      // Controlled retracement into FVG / OTE
      delta = -dir * (14 + (i % 2) * 6);
      wickUp = 16;
      wickDown = 18;
    } else if (t >= 0.62 && t < 0.85) {
      // Expansion toward Draw on Liquidity
      delta = dir * (22 + Math.cos(i * 1.4) * 14);
      wickUp = 15 + (i % 4) * 4;
      wickDown = 12 + (i % 3) * 4;
    } else {
      // Live right-edge price consolidation / expansion
      delta = dir * (6 + Math.sin(i * 2.3) * 16);
      wickUp = 16;
      wickDown = 16;
    }

    const open = price;
    const close = open + delta;
    const high = Math.max(open, close) + wickUp;
    const low = Math.min(open, close) - wickDown;

    candles.push({
      open,
      high,
      low,
      close,
      isBull: close >= open,
    });

    price = close;
  }

  return candles;
}

export default function ICTBackgroundChart({
  bias,
  highlight,
}: {
  bias: ChartBias;
  highlight: HighlightConcept;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = usePrefersReducedMotion();
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: -1,
    y: -1,
    active: false,
  });
  const biasRef = useRef(bias);
  const highlightRef = useRef(highlight);

  useEffect(() => {
    biasRef.current = bias;
  }, [bias]);

  useEffect(() => {
    highlightRef.current = highlight;
  }, [highlight]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;

    const palette = {
      accent: "#c5a880",
      accent2: "#b85b35",
      fg: "#e6e6e1",
      muted: "#8a8a85",
      isLight: false,
    };

    const readTheme = () => {
      const root = document.documentElement;
      const styles = getComputedStyle(root);
      palette.accent = styles.getPropertyValue("--accent").trim() || "#c5a880";
      palette.accent2 = styles.getPropertyValue("--accent2").trim() || "#b85b35";
      palette.fg = styles.getPropertyValue("--fg").trim() || "#e6e6e1";
      palette.muted = styles.getPropertyValue("--fg-muted").trim() || "#8a8a85";
      palette.isLight = root.getAttribute("data-theme") === "light";
    };

    readTheme();
    const themeObs = new MutationObserver(readTheme);
    themeObs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    const resize = () => {
      const parent = canvas.parentElement;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = parent ? parent.clientWidth : window.innerWidth;
      height = parent ? parent.clientHeight : window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro =
      typeof ResizeObserver !== "undefined" && canvas.parentElement
        ? new ResizeObserver(resize)
        : null;
    if (ro && canvas.parentElement) ro.observe(canvas.parentElement);
    window.addEventListener("resize", resize);

    const onMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (x >= 0 && x <= rect.width && y >= 0 && y <= rect.height) {
        pointerRef.current = { x, y, active: true };
      } else {
        pointerRef.current.active = false;
      }
    };
    const onMouseLeave = () => {
      pointerRef.current.active = false;
    };
    window.addEventListener("mousemove", onMouseMove, { passive: true });
    window.addEventListener("mouseleave", onMouseLeave);

    const candleCount = 54;
    const startTime = performance.now();

    const draw = (now: number) => {
      const elapsed = reduced ? 0 : (now - startTime) * 0.001;
      const curBias = biasRef.current;
      const curHighlight = highlightRef.current;
      const candles = buildCandles(curBias, candleCount);

      // Animate last 2 candles subtly for live market breathing
      const liveOsc = Math.sin(elapsed * 2.1) * 18 + Math.cos(elapsed * 1.1) * 9;
      const last = candles[candles.length - 1];
      if (last && !reduced) {
        last.close += liveOsc;
        last.high = Math.max(last.high, last.close + 8);
        last.low = Math.min(last.low, last.close - 8);
        last.isBull = last.close >= last.open;
      }

      ctx.clearRect(0, 0, width, height);

      // Chart plot bounds
      const padLeft = Math.max(24, width * 0.04);
      const padRight = Math.max(64, width * 0.06);
      const padTop = height * 0.14;
      const padBottom = height * 0.12;
      const plotW = Math.max(200, width - padLeft - padRight);
      const plotH = Math.max(200, height - padTop - padBottom);

      let minP = Infinity;
      let maxP = -Infinity;
      for (const c of candles) {
        if (c.low < minP) minP = c.low;
        if (c.high > maxP) maxP = c.high;
      }
      const range = Math.max(1, maxP - minP);
      minP -= range * 0.12;
      maxP += range * 0.12;
      const totalRange = maxP - minP;

      const toY = (p: number) =>
        padTop + plotH - ((p - minP) / totalRange) * plotH;
      const stepX = plotW / candleCount;
      const candleW = Math.max(4, Math.min(14, stepX * 0.56));

      // 1. Subtle technical grid
      ctx.save();
      ctx.strokeStyle = palette.isLight
        ? "rgba(26, 26, 26, 0.045)"
        : "rgba(255, 255, 255, 0.035)";
      ctx.lineWidth = 1;
      const hRows = 6;
      for (let r = 0; r <= hRows; r++) {
        const y = Math.round(padTop + (plotH / hRows) * r) + 0.5;
        ctx.beginPath();
        ctx.moveTo(padLeft, y);
        ctx.lineTo(width - padRight, y);
        ctx.stroke();

        const priceLabel = (maxP - (totalRange / hRows) * r).toFixed(0);
        ctx.fillStyle = palette.isLight
          ? "rgba(26, 26, 26, 0.25)"
          : "rgba(230, 230, 225, 0.22)";
        ctx.font = "500 10px ui-monospace, SFMono-Regular, monospace";
        ctx.fillText(priceLabel, width - padRight + 10, y + 3);
      }

      const vCols = 8;
      for (let c = 0; c <= vCols; c++) {
        const x = Math.round(padLeft + (plotW / vCols) * c) + 0.5;
        ctx.beginPath();
        ctx.moveTo(x, padTop);
        ctx.lineTo(x, padTop + plotH);
        ctx.stroke();
      }
      ctx.restore();

      // 2. Killzone session vertical band (NY AM)
      const kzStartIdx = Math.floor(candleCount * 0.3);
      const kzEndIdx = Math.floor(candleCount * 0.54);
      const kzX = padLeft + kzStartIdx * stepX;
      const kzW = (kzEndIdx - kzStartIdx) * stepX;
      const kzBoost = curHighlight === "killzone" ? 0.14 : 0.04;
      ctx.save();
      ctx.fillStyle = `rgba(197, 168, 128, ${kzBoost})`;
      ctx.fillRect(kzX, padTop, kzW, plotH);
      ctx.fillStyle =
        curHighlight === "killzone"
          ? palette.accent
          : palette.isLight
          ? "rgba(26,26,26,0.28)"
          : "rgba(197,168,128,0.35)";
      ctx.font = "600 10px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText("NY KILLZONE", kzX + 8, padTop + 16);
      ctx.restore();

      // 3. Fair Value Gap (FVG) zone spanning displacement candle
      const fvgIdx = Math.floor(candleCount * 0.39);
      const cPrev = candles[fvgIdx - 1];
      const cNext = candles[fvgIdx + 1];
      if (cPrev && cNext) {
        const fvgTop =
          curBias === "bullish"
            ? toY(Math.max(cPrev.high, cNext.low))
            : toY(Math.min(cPrev.low, cNext.high));
        const fvgBot =
          curBias === "bullish"
            ? toY(Math.min(cPrev.high, cNext.low))
            : toY(Math.max(cPrev.low, cNext.high));
        const fvgY = Math.min(fvgTop, fvgBot);
        const fvgH = Math.max(16, Math.abs(fvgBot - fvgTop));
        const fvgX = padLeft + fvgIdx * stepX;
        const fvgW = width - padRight - fvgX;
        const fvgAlpha = curHighlight === "fvg" ? 0.24 : 0.09;

        ctx.save();
        ctx.fillStyle = `rgba(197, 168, 128, ${fvgAlpha})`;
        ctx.fillRect(fvgX, fvgY, fvgW, fvgH);
        ctx.strokeStyle = `rgba(197, 168, 128, ${
          curHighlight === "fvg" ? 0.75 : 0.25
        })`;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(fvgX, fvgY, fvgW, fvgH);
        ctx.fillStyle =
          curHighlight === "fvg"
            ? palette.accent
            : palette.isLight
            ? "rgba(26,26,26,0.35)"
            : "rgba(197,168,128,0.45)";
        ctx.font = "600 10px ui-monospace, SFMono-Regular, monospace";
        ctx.fillText("FVG", fvgX + 8, fvgY + 13);
        ctx.restore();
      }

      // 4. Liquidity Pool (BSL / SSL) & MSS Lines
      const sweepIdx = Math.floor(candleCount * 0.29);
      const sweepCandle = candles[sweepIdx];
      if (sweepCandle) {
        const liqY =
          curBias === "bullish" ? toY(sweepCandle.low) : toY(sweepCandle.high);
        const liqAlpha =
          curHighlight === "liquidity" || curHighlight === "draw" ? 0.75 : 0.28;
        ctx.save();
        ctx.strokeStyle = `rgba(184, 91, 53, ${liqAlpha})`;
        ctx.lineWidth = curHighlight === "liquidity" ? 1.5 : 1;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(padLeft + stepX * 4, liqY);
        ctx.lineTo(padLeft + stepX * (sweepIdx + 10), liqY);
        ctx.stroke();
        ctx.fillStyle = `rgba(184, 91, 53, ${Math.min(1, liqAlpha + 0.2)})`;
        ctx.font = "600 10px ui-monospace, SFMono-Regular, monospace";
        ctx.fillText(
          curBias === "bullish" ? "SSL SWEEP" : "BSL SWEEP",
          padLeft + stepX * 4,
          liqY - 6
        );
        ctx.restore();
      }

      const mssIdx = Math.floor(candleCount * 0.36);
      const mssCandle = candles[mssIdx];
      if (mssCandle) {
        const mssY =
          curBias === "bullish" ? toY(mssCandle.high) : toY(mssCandle.low);
        const mssAlpha = curHighlight === "mss" ? 0.85 : 0.28;
        ctx.save();
        ctx.strokeStyle = `rgba(197, 168, 128, ${mssAlpha})`;
        ctx.lineWidth = curHighlight === "mss" ? 1.5 : 1;
        ctx.setLineDash([3, 5]);
        ctx.beginPath();
        ctx.moveTo(padLeft + stepX * (mssIdx - 10), mssY);
        ctx.lineTo(padLeft + stepX * (mssIdx + 16), mssY);
        ctx.stroke();
        ctx.fillStyle = `rgba(197, 168, 128, ${Math.min(1, mssAlpha + 0.2)})`;
        ctx.font = "600 10px ui-monospace, SFMono-Regular, monospace";
        ctx.fillText("MSS", padLeft + stepX * (mssIdx + 10), mssY - 6);
        ctx.restore();
      }

      // 5. Draw Candlesticks
      const baseAlpha = palette.isLight ? 0.34 : 0.38;
      const dispBoost =
        curHighlight === "displacement" || curHighlight === "ob" ? 0.72 : baseAlpha;

      candles.forEach((c, idx) => {
        const xCenter = padLeft + idx * stepX + stepX * 0.5;
        const yHigh = toY(c.high);
        const yLow = toY(c.low);
        const yOpen = toY(c.open);
        const yClose = toY(c.close);
        const bodyTop = Math.min(yOpen, yClose);
        const bodyH = Math.max(2, Math.abs(yClose - yOpen));

        const isDispCandle = idx >= fvgIdx - 1 && idx <= fvgIdx + 1;
        const alpha = isDispCandle ? dispBoost : baseAlpha;

        ctx.save();
        ctx.globalAlpha = alpha;
        const strokeColor = c.isBull ? palette.accent : palette.accent2;
        ctx.strokeStyle = strokeColor;
        ctx.fillStyle = c.isBull ? palette.accent : palette.accent2;
        ctx.lineWidth = 1.25;

        // Wick
        ctx.beginPath();
        ctx.moveTo(xCenter, yHigh);
        ctx.lineTo(xCenter, yLow);
        ctx.stroke();

        // Body
        if (c.isBull) {
          ctx.fillRect(xCenter - candleW / 2, bodyTop, candleW, bodyH);
        } else {
          ctx.fillRect(xCenter - candleW / 2, bodyTop, candleW, bodyH);
        }
        ctx.restore();
      });

      // 6. Live price line on right edge
      if (last) {
        const liveY = toY(last.close);
        ctx.save();
        ctx.strokeStyle = last.isBull ? palette.accent : palette.accent2;
        ctx.globalAlpha = 0.5;
        ctx.setLineDash([2, 4]);
        ctx.beginPath();
        ctx.moveTo(padLeft, liveY);
        ctx.lineTo(width - padRight, liveY);
        ctx.stroke();

        ctx.globalAlpha = 0.85;
        ctx.fillStyle = last.isBull ? palette.accent : palette.accent2;
        ctx.fillRect(width - padRight + 4, liveY - 9, 48, 18);
        ctx.fillStyle = "#0f1012";
        ctx.font = "700 10px ui-monospace, SFMono-Regular, monospace";
        ctx.fillText(last.close.toFixed(0), width - padRight + 9, liveY + 3.5);
        ctx.restore();
      }

      // 7. Interactive TradingView-style subtle crosshair
      const ptr = pointerRef.current;
      if (ptr.active && ptr.x > padLeft && ptr.x < width - padRight) {
        ctx.save();
        ctx.strokeStyle = palette.isLight
          ? "rgba(26,26,26,0.16)"
          : "rgba(230,230,225,0.14)";
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(ptr.x, padTop);
        ctx.lineTo(ptr.x, padTop + plotH);
        ctx.moveTo(padLeft, ptr.y);
        ctx.lineTo(width - padRight, ptr.y);
        ctx.stroke();
        ctx.restore();
      }

      if (!reduced) {
        rafId = requestAnimationFrame(draw);
      }
    };

    if (reduced) {
      draw(performance.now());
    } else {
      rafId = requestAnimationFrame(draw);
    }

    return () => {
      cancelAnimationFrame(rafId);
      themeObs.disconnect();
      ro?.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseleave", onMouseLeave);
    };
  }, [reduced]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pointer-events-none absolute inset-0 z-[1] opacity-95"
    />
  );
}
