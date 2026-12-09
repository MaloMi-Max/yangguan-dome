import { AdaptiveDpr, OrbitControls, Preload } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import {
  XR,
  XROrigin,
  createXRStore,
  useXR,
  useXRControllerLocomotion,
  type XRStore,
} from "@react-three/xr";
import { Suspense, useRef, type ReactNode } from "react";
import type { Group } from "three";
import type { UvQuad } from "../domain/mapping";
import type { CameraPreset, VenueManifest, ViewerState } from "../domain/scene";
import { CameraRig } from "./CameraRig";
import { SceneEffects } from "./SceneEffects";
import { VenueScene } from "./VenueScene";

export const xrStore: XRStore = createXRStore();

interface StageCanvasProps {
  venue: VenueManifest;
  cameraPreset: CameraPreset;
  viewerState: ViewerState;
  videoElement?: HTMLVideoElement | null;
  videoReady?: boolean;
  uv: UvQuad;
}

/**
 * In immersive mode, the whole scene is parented to an XROrigin rig. The rig
 * lives at the player's feet; moving it moves the tracked headset and scene
 * together, which is how Quest-style smooth locomotion is implemented.
 */
function PlayerRig({
  cameraPreset,
  children,
}: {
  cameraPreset: CameraPreset;
  children: ReactNode;
}) {
  const rig = useRef<Group>(null);

  // Left thumbstick = move, right thumbstick = smooth turn.
  useXRControllerLocomotion(
    rig,
    { speed: 3.2 },
    { type: "smooth", speed: 2.4, deadZone: 0.32 },
    "left"
  );

  return (
    <XROrigin
      ref={rig}
      position={[cameraPreset.position[0], 0, cameraPreset.position[2]]}
    >
      {children}
    </XROrigin>
  );
}

/** Orbit + camera preset are desktop-only; the XR headset drives the camera in VR. */
function DesktopCamera({ preset }: { preset: CameraPreset }) {
  const isPresenting = useXR((xr) => xr.session != null);
  if (isPresenting) return null;
  return (
    <>
      <CameraRig preset={preset} />
      <OrbitControls
        makeDefault
        target={preset.target}
        minDistance={2}
        maxDistance={70}
        maxPolarAngle={Math.PI * 0.49}
      />
    </>
  );
}

export function StageCanvas({
  venue,
  cameraPreset,
  viewerState,
  videoElement,
  videoReady,
  uv,
}: StageCanvasProps) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{ position: cameraPreset.position, fov: 54, near: 0.08, far: 180 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
    >
      <XR store={xrStore}>
        <PlayerRig cameraPreset={cameraPreset}>
          <Suspense fallback={null}>
            <VenueScene
              venue={venue}
              viewerState={viewerState}
              videoElement={videoElement}
              videoReady={videoReady}
              uv={uv}
            />
            <DesktopCamera preset={cameraPreset} />
            <SceneEffects reflections={viewerState.reflections} />
            <AdaptiveDpr pixelated />
            <Preload all />
          </Suspense>
        </PlayerRig>
      </XR>
    </Canvas>
  );
}
