"use client";

import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";

const ICTMonolithModel = lazy(() => import("./ICTMonolithModel"));

function StudioLighting() {
  return (
    <>
      <ambientLight intensity={0.55} />
      <directionalLight position={[4, 6, 4]} intensity={1.8} color="#C5A880" />
      <directionalLight position={[-4, 3, 2]} intensity={0.65} color="#F4F4F0" />
      <directionalLight position={[0, 3, -5]} intensity={1.0} color="#B85B35" />
    </>
  );
}

/**
 * Self-contained R3F Canvas for the Sculta 3D ICT Monolith.
 * Freezes render loop when scrolled out of view.
 */
export default function ICTModelCanvas({
  bias,
}: {
  bias: "bullish" | "bearish";
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const [frameloop, setFrameloop] = useState<"always" | "never">("always");

  useEffect(() => {
    if (reduced) return;
    const el = wrapRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([entry]) => setFrameloop(entry.isIntersecting ? "always" : "never"),
      { threshold: 0.02 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduced]);

  if (reduced) {
    return (
      <div className="grid h-full w-full place-items-center text-xs uppercase tracking-[0.2em] text-muted">
        SCULTA 3D · ICT
      </div>
    );
  }

  return (
    <div ref={wrapRef} className="relative h-full w-full">
      <Canvas
        frameloop={frameloop}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: "high-performance",
        }}
        dpr={[1, 1.5]}
        camera={{ position: [0, 1.35, 5.2], fov: 36 }}
        style={{ width: "100%", height: "100%", pointerEvents: "auto" }}
      >
        <Suspense fallback={null}>
          <ICTMonolithModel bias={bias} />
        </Suspense>
        <StudioLighting />
        <OrbitControls
          enablePan={false}
          enableZoom={false}
          enableRotate={true}
          autoRotate
          autoRotateSpeed={0.55}
          minPolarAngle={Math.PI / 4}
          maxPolarAngle={Math.PI / 1.9}
        />
      </Canvas>
    </div>
  );
}
