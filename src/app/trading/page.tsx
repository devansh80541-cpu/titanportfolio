import type { Metadata } from "next";
import TradingDesk from "@/components/trading/TradingDesk";

export const metadata: Metadata = {
  title: "Trading — ICT Edge",
  description:
    "Intermediate ICT trading desk: Liquidity Hunts Time. Live candlestick backdrop, Sculta 3D monolith, and core Smart Money concepts.",
};

export default function TradingPage() {
  return <TradingDesk />;
}
