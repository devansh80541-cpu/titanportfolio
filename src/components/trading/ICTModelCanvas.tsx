"use client";

import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";

const ICTMonolithModel = lazy(() => import("./ICTMonolithModel"));

function StudioLighting() {
  return (
    <>
      <hemisphereLight args={["#ffffff", "#1e222b", 1.1]} />
      <ambientLight intensity={0.75} />
      <directionalLight position={[5, 7, 6]} intensity={1.8} color="#fff7e6" />
      <directionalLight position={[-5, 4, 4]} intensity={1.1} color="#d6fff0" />
      <directionalLight position={[0, 3, -6]} intensity={1.2} color="#ffd0d8" />
      <pointLight position={[0, 2.5, 3.5]} intensity={1.4} color="#ffffff" />
    </>
  );
}

/**
 * Self-contained R3F Canvas for the vibrant 3D ICT Monolith.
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

  if (reduced) return null;

  return (
    <div ref={wrapRef} className="relative h-full w-full">
      <Canvas
        frameloop={frameloop}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: "high-performance",
          toneMappingExposure: 1.15,
        }}
        dpr={[1, 1.75]}
        camera={{ position: [0, 1.15, 5.1], fov: 35 }}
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
          enableDamping={true}
          dampingFactor={0.06}
          autoRotate
          autoRotateSpeed={0.75}
          minPolarAngle={Math.PI / 4}
          maxPolarAngle={Math.PI / 1.9}
        />
      </Canvas>
    </div>
  );
}
