"use client";

import { useEffect, useMemo, useRef } from "react";
import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Group } from "three";

/**
 * Renders the Sculta-sculpted 3D ICT Candlestick & FVG Monolith (`/models/ict_monolith.glb`).
 * Features smooth entrance scale, pointer tilt, and slow sculptural float.
 */
export default function ICTMonolithModel({
  bias = "bullish",
}: {
  bias?: "bullish" | "bearish";
}) {
  const groupRef = useRef<Group>(null);
  const targetScale = useRef(1);
  const currentScale = useRef(0);
  const mouseX = useRef(0);
  const mouseY = useRef(0);

  const { scene } = useGLTF("/models/ict_monolith.glb");
  const cloned = useMemo(() => scene.clone(true) as THREE.Object3D, [scene]);

  useEffect(() => {
    cloned.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        const name = mesh.name.toLowerCase();
        const mat = mesh.material as THREE.MeshStandardMaterial | undefined;
        if (mat && (name.includes("fvg") || mat.name.toLowerCase().includes("fvg"))) {
          const glassMat = mat.clone();
          glassMat.transparent = true;
          glassMat.opacity = 0.26;
          glassMat.depthWrite = false;
          glassMat.roughness = 0.15;
          glassMat.metalness = 0.2;
          mesh.material = glassMat;
        }
      }
    });
  }, [cloned]);

  useEffect(() => {
    const group = groupRef.current;
    if (!group) return;

    const box = new THREE.Box3().setFromObject(cloned);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());

    cloned.position.set(-center.x, -center.y, -center.z);

    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    targetScale.current = 2.85 / maxDim;
    currentScale.current = targetScale.current * 0.6;
    group.scale.setScalar(currentScale.current);
  }, [cloned]);

  useEffect(() => {
    let raf = false;
    const onMove = (e: MouseEvent) => {
      if (raf) return;
      raf = true;
      requestAnimationFrame(() => {
        mouseX.current = (e.clientX / window.innerWidth - 0.5) * 2;
        mouseY.current = (e.clientY / window.innerHeight - 0.5) * 2;
        raf = false;
      });
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  useFrame((state) => {
    const group = groupRef.current;
    if (!group) return;

    const t = state.clock.getElapsedTime();

    if (currentScale.current < targetScale.current) {
      currentScale.current = THREE.MathUtils.lerp(
        currentScale.current,
        targetScale.current,
        0.12
      );
      group.scale.setScalar(currentScale.current);
    }

    group.position.y = Math.sin(t * 1.3) * 0.07;

    const biasTilt = bias === "bullish" ? 0 : Math.PI;
    const targetRotY = -0.35 + mouseX.current * 0.35;
    const targetRotX = 0.18 + mouseY.current * 0.18;
    const targetRotZ = biasTilt * 0.04;

    group.rotation.y = THREE.MathUtils.lerp(group.rotation.y, targetRotY, 0.05);
    group.rotation.x = THREE.MathUtils.lerp(group.rotation.x, targetRotX, 0.05);
    group.rotation.z = THREE.MathUtils.lerp(group.rotation.z, targetRotZ, 0.05);
  });

  return (
    <group ref={groupRef} rotation={[0.18, -0.35, 0]} dispose={null}>
      <primitive object={cloned} />
    </group>
  );
}

useGLTF.preload("/models/ict_monolith.glb");
