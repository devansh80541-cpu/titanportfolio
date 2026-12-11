"use client";

import { useEffect, useMemo, useRef } from "react";
import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Group } from "three";

/**
 * Renders the vibrant 3D ICT Candlestick & FVG Monolith (`/models/ict_monolith.glb`).
 * Uses clean entrance scaling and gentle vertical hover while leaving rotation
 * cleanly to OrbitControls so user dragging never fights pointer tilt.
 */
export default function ICTMonolithModel({
  bias = "bullish",
}: {
  bias?: "bullish" | "bearish";
}) {
  const groupRef = useRef<Group>(null);
  const targetScale = useRef(1);
  const currentScale = useRef(0.6);

  const { scene } = useGLTF("/models/ict_monolith.glb");
  const cloned = useMemo(() => scene.clone(true) as THREE.Object3D, [scene]);

  useEffect(() => {
    cloned.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        const mat = mesh.material as THREE.MeshStandardMaterial | undefined;
        if (!mat) return;
        const m = mat.clone();
        const matName = m.name.toLowerCase();
        // Make FVG ribbon subtly luminous & glassy without Z-fighting
        if (matName.includes("fvg")) {
          m.transparent = true;
          m.opacity = 0.82;
        }
        m.needsUpdate = true;
        mesh.material = m;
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
    targetScale.current = 2.95 / maxDim;
    currentScale.current = targetScale.current * 0.72;
    group.scale.setScalar(currentScale.current);
  }, [cloned]);

  useFrame((state) => {
    const group = groupRef.current;
    if (!group) return;

    const t = state.clock.getElapsedTime();

    if (currentScale.current < targetScale.current) {
      currentScale.current = THREE.MathUtils.lerp(
        currentScale.current,
        targetScale.current,
        0.14
      );
      group.scale.setScalar(currentScale.current);
    }

    group.position.y = Math.sin(t * 1.4) * 0.06;

    const targetTiltZ = bias === "bullish" ? 0.02 : -0.04;
    group.rotation.z = THREE.MathUtils.lerp(group.rotation.z, targetTiltZ, 0.06);
  });

  return (
    <group ref={groupRef} rotation={[0.12, -0.35, 0]} dispose={null}>
      <primitive object={cloned} />
    </group>
  );
}

useGLTF.preload("/models/ict_monolith.glb");
