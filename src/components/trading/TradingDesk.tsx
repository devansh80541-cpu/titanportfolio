"use client";

import { useRef, useState, type ComponentType, type RefAttributes } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import KineticText from "@/components/typography/KineticText";
import Magnetic from "@/components/cursor/Magnetic";
import ICTBackgroundChart, {
  type ChartBias,
  type HighlightConcept,
} from "@/components/trading/ICTBackgroundChart";
import ICTModelCanvas from "@/components/trading/ICTModelCanvas";
import { ActivityIcon, type ActivityIconHandle } from "@/components/icons/activity";
import {
  ChartSplineIcon,
  type ChartSplineIconHandle,
} from "@/components/icons/chart-spline";
import { ClockIcon, type ClockIconHandle } from "@/components/icons/clock";
import { EyeIcon, type EyeIconHandle } from "@/components/icons/eye";
import {
  GitCompareArrowsIcon,
  type GitCompareArrowsIconHandle,
} from "@/components/icons/git-compare-arrows";
import { LayersIcon, type LayersIconHandle } from "@/components/icons/layers";
import {
  TrendingUpIcon,
  type TrendingUpIconHandle,
} from "@/components/icons/trending-up";
import { ZapIcon, type ZapHandle } from "@/components/icons/zap";
import { EASE_EXPO } from "@/lib/utils";
import { play } from "@/lib/sound";

type AnimIconHandle = {
  startAnimation: () => void;
  stopAnimation: () => void;
};

type AnimIconProps = {
  size?: number;
  className?: string;
};

type ICTConcept = {
  id: HighlightConcept;
  code: string;
  title: string;
  mantra: string;
  tag: string;
  Icon: ComponentType<AnimIconProps & RefAttributes<AnimIconHandle>>;
};

const ICT_CONCEPTS: ICTConcept[] = [
  {
    id: "fvg",
    code: "01",
    title: "FVG",
    mantra: "Imbalance fills itself.",
    tag: "3-Candle Gap",
    Icon: ChartSplineIcon as ComponentType<
      AnimIconProps & RefAttributes<ChartSplineIconHandle>
    >,
  },
  {
    id: "mss",
    code: "02",
    title: "MSS",
    mantra: "Structure flips fast.",
    tag: "Trend Shift",
    Icon: TrendingUpIcon as ComponentType<
      AnimIconProps & RefAttributes<TrendingUpIconHandle>
    >,
  },
  {
    id: "liquidity",
    code: "03",
    title: "BSL / SSL",
    mantra: "Stops fuel expansion.",
    tag: "Liquidity Pool",
    Icon: ActivityIcon as ComponentType<
      AnimIconProps & RefAttributes<ActivityIconHandle>
    >,
  },
  {
    id: "ob",
    code: "04",
    title: "ORDER BLOCK",
    mantra: "Institutions load here.",
    tag: "Smart Footprint",
    Icon: LayersIcon as ComponentType<
      AnimIconProps & RefAttributes<LayersIconHandle>
    >,
  },
  {
    id: "killzone",
    code: "05",
    title: "KILLZONE",
    mantra: "Time unlocks volatility.",
    tag: "NY · LDN",
    Icon: ClockIcon as ComponentType<
      AnimIconProps & RefAttributes<ClockIconHandle>
    >,
  },
  {
    id: "displacement",
    code: "06",
    title: "DISPLACEMENT",
    mantra: "Pure institutional speed.",
    tag: "Impulse Leg",
    Icon: ZapIcon as ComponentType<AnimIconProps & RefAttributes<ZapHandle>>,
  },
  {
    id: "draw",
    code: "07",
    title: "DOL",
    mantra: "Magnet for price.",
    tag: "Draw Target",
    Icon: EyeIcon as ComponentType<AnimIconProps & RefAttributes<EyeIconHandle>>,
  },
  {
    id: "smt",
    code: "08",
    title: "SMT",
    mantra: "Divergence reveals truth.",
    tag: "Cross Pair",
    Icon: GitCompareArrowsIcon as ComponentType<
      AnimIconProps & RefAttributes<GitCompareArrowsIconHandle>
    >,
  },
];

const EXECUTION_STEPS = [
  { step: "01 · SWEEP", line: "Raid the stops." },
  { step: "02 · SHIFT", line: "Break internal structure." },
  { step: "03 · ENTER", line: "Snipe the FVG." },
];

function ICTConceptCard({
  concept,
  index,
  isHighlighted,
  onHover,
}: {
  concept: ICTConcept;
  index: number;
  isHighlighted: boolean;
  onHover: (id: HighlightConcept) => void;
}) {
  const iconRef = useRef<AnimIconHandle>(null);
  const { Icon } = concept;

  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay: 0.06 * index, ease: EASE_EXPO }}
      onMouseEnter={() => {
        iconRef.current?.startAnimation();
        onHover(concept.id);
        play("hover");
      }}
      onMouseLeave={() => {
        iconRef.current?.stopAnimation();
        onHover("all");
      }}
      data-cursor="hover"
      className={`theme-fade group relative overflow-hidden rounded-2xl border p-6 backdrop-blur-md transition-all duration-300 ${
        isHighlighted
          ? "border-accent bg-surface/90 shadow-[0_12px_36px_rgba(197,168,128,0.14)] -translate-y-1"
          : "border-line bg-surface/70 hover:border-accent/60 hover:bg-surface/85"
      }`}
    >
      <div className="mb-5 flex items-center justify-between">
        <span className="font-mono text-xs font-semibold tracking-[0.2em] text-accent">
          {concept.code} · {concept.tag}
        </span>
        <span className="grid size-10 place-items-center rounded-full border border-line bg-bg/60 text-accent transition-colors duration-200 group-hover:border-accent">
          <Icon ref={iconRef} size={20} />
        </span>
      </div>

      <h2 className="font-display text-lg font-extrabold uppercase tracking-tight text-fg xl:text-xl">
        {concept.title}
      </h2>

      <p className="mt-2 text-sm font-medium tracking-wide text-muted transition-colors duration-200 group-hover:text-fg">
        {concept.mantra}
      </p>
    </motion.article>
  );
}

export default function TradingDesk() {
  const [bias, setBias] = useState<ChartBias>("bullish");
  const [highlight, setHighlight] = useState<HighlightConcept>("all");
  const heroIconRef = useRef<ActivityIconHandle>(null);

  return (
    <div className="theme-fade relative min-h-screen w-full bg-bg text-fg">
      {/* Live ICT candlestick chart layered behind the page */}
      <ICTBackgroundChart bias={bias} highlight={highlight} />

      {/* Soft radial readability scrim so foreground typography stays crisp */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-[2] bg-gradient-to-b from-bg/55 via-bg/25 to-bg/70"
      />

      <main
        id="main"
        className="relative z-10 mx-auto w-full max-w-[1680px] px-6 pb-28 pt-28 md:px-10 md:pt-36 lg:px-16"
      >
        {/* Top bar */}
        <div className="mb-10 flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/"
            data-cursor="hover"
            className="link-underline inline-flex items-center gap-2 text-sm text-muted transition-colors duration-200 hover:text-fg"
          >
            <ArrowLeft className="size-4" />
            Back to Titan
          </Link>

          <div
            className="inline-flex items-center gap-1 rounded-full border border-line bg-surface/85 p-1 backdrop-blur-md"
            role="group"
            aria-label="Chart bias"
          >
            {(["bullish", "bearish"] as const).map((mode) => {
              const active = bias === mode;
              return (
                <button
                  key={mode}
                  onClick={() => {
                    setBias(mode);
                    play("toggle");
                  }}
                  data-cursor="hover"
                  className={`relative rounded-full px-4 py-1.5 font-mono text-xs font-semibold uppercase tracking-[0.16em] transition-colors ${
                    active
                      ? mode === "bullish"
                        ? "text-[#0f1012]"
                        : "text-[#f4f4f0]"
                      : "text-muted hover:text-fg"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="ict-bias-pill"
                      className={`absolute inset-0 rounded-full ${
                        mode === "bullish" ? "bg-accent" : "bg-accent2"
                      }`}
                      transition={{ type: "spring", stiffness: 380, damping: 28 }}
                    />
                  )}
                  <span className="relative z-10">{mode}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Hero split: Catchy 3-word ICT definition + Sculta 3D Monolith */}
        <section className="grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12">
          <div>
            <div
              onMouseEnter={() => heroIconRef.current?.startAnimation()}
              onMouseLeave={() => heroIconRef.current?.stopAnimation()}
              className="mb-6 inline-flex items-center gap-2.5 rounded-full border border-accent/40 bg-surface/80 px-4 py-1.5 backdrop-blur-md"
            >
              <ActivityIcon
                ref={heroIconRef}
                size={16}
                className="text-accent"
              />
              <span className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-accent">
                ICT · INTERMEDIATE
              </span>
            </div>

            <h1 className="font-display font-extrabold uppercase leading-[0.9] tracking-[-0.03em]">
              <KineticText
                as="span"
                text="LIQUIDITY"
                className="block whitespace-nowrap text-[clamp(2.4rem,5.4vw,5.75rem)]"
                delay={0.1}
                magneticWarp={true}
              />
              <KineticText
                as="span"
                text="HUNTS TIME."
                className="mt-2 block text-[clamp(1.75rem,3.6vw,3.75rem)] text-accent"
                delay={0.25}
                magneticWarp={true}
              />
            </h1>

            <p className="mt-6 font-display text-2xl font-bold uppercase tracking-tight text-fg/90 md:text-3xl">
              Price seeks imbalance.
            </p>

            {/* 3-Step Execution Loop (each strictly 3 words) */}
            <div className="mt-10 grid gap-3 sm:grid-cols-3">
              {EXECUTION_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="theme-fade rounded-xl border border-line bg-surface/75 px-4 py-3.5 backdrop-blur-md"
                >
                  <p className="font-mono text-[11px] font-bold tracking-[0.18em] text-accent">
                    {item.step}
                  </p>
                  <p className="mt-1 font-display text-sm font-bold uppercase tracking-wide text-fg">
                    {item.line}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Sculta 3D ICT Monolith Canvas */}
          <div className="relative flex flex-col">
            <div className="relative h-[360px] w-full overflow-hidden rounded-3xl border border-line bg-surface/55 backdrop-blur-md sm:h-[420px] lg:h-[480px]">
              <div className="pointer-events-none absolute left-5 top-5 z-10 flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-accent animate-pulse" />
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">
                  SCULTA 3D · FVG MONOLITH
                </span>
              </div>
              <div className="pointer-events-none absolute bottom-4 right-5 z-10 font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
                DRAG TO ORBIT · 立体
              </div>
              <ICTModelCanvas bias={bias} />
            </div>
          </div>
        </section>

        {/* ICT Concepts Grid — powered by lucide-animated SVG icons */}
        <section className="mt-20" aria-label="ICT Core Concepts">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.22em] text-accent">
                CORE CONCEPTS · 概念
              </p>
              <h2 className="mt-2 font-display text-3xl font-extrabold uppercase tracking-tight md:text-4xl">
                SMART MONEY EDGE
              </h2>
            </div>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted">
              HOVER TO SYNC CHART
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {ICT_CONCEPTS.map((concept, i) => (
              <ICTConceptCard
                key={concept.id}
                concept={concept}
                index={i}
                isHighlighted={highlight === concept.id}
                onHover={setHighlight}
              />
            ))}
          </div>
        </section>

        <div className="mt-16 flex justify-center">
          <Magnetic force={0.25}>
            <Link
              href="/"
              data-cursor="hover"
              className="theme-fade inline-flex items-center gap-2 rounded-full border border-line bg-surface/80 px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-muted backdrop-blur-md transition-colors hover:border-accent hover:text-fg"
            >
              <ArrowLeft className="size-3.5" />
              Return to Portfolio
            </Link>
          </Magnetic>
        </div>
      </main>
    </div>
  );
}
