"use client";

import { OrbitControls } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { Loader2, Rotate3d } from "lucide-react";
import Image from "next/image";
import { Component, type ReactNode, Suspense, useEffect, useState } from "react";

import CorollaModel from "@/components/3d/CorollaModel";

const SIDE_PROFILE_FOV = 24;
const CAR_LENGTH_SPAN = 3.4;
const CAR_HEIGHT_SPAN = 1.05;
const SIDE_PROFILE_CAMERA_Y = -0.02;

function SideProfileCameraRig({ active }: { active: boolean }) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    if (!active || size.width <= 0 || size.height <= 0) {
      return;
    }

    const aspect = size.width / size.height;
    const fovRad = (SIDE_PROFILE_FOV * Math.PI) / 180;
    const tanHalfFov = Math.tan(fovRad / 2);

    const distForHeight = CAR_HEIGHT_SPAN / 0.68 / (2 * tanHalfFov);
    const distForWidth = CAR_LENGTH_SPAN / 0.86 / (2 * tanHalfFov * aspect);
    const optimalDistance = Math.max(distForHeight, distForWidth);

    camera.position.set(-optimalDistance, SIDE_PROFILE_CAMERA_Y, 0);
    camera.lookAt(0, SIDE_PROFILE_CAMERA_Y, 0);
    invalidate();
  }, [active, camera, size.width, size.height, invalidate]);

  return null;
}

interface CanvasErrorBoundaryProps {
  children: ReactNode;
  fallback: ReactNode;
}

interface CanvasErrorBoundaryState {
  hasError: boolean;
}

class CanvasErrorBoundary extends Component<
  CanvasErrorBoundaryProps,
  CanvasErrorBoundaryState
> {
  state: CanvasErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): CanvasErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

export interface VehicleCanvasProps {
  height?: number;
  autoRotateSpeed?: number;
  color?: string;
  paintColor?: string;
  progress?: number;
  sideProfileOnly?: boolean;
  className?: string;
}

export default function VehicleCanvas({
  height = 300,
  autoRotateSpeed = 0.8,
  color,
  paintColor,
  progress,
  sideProfileOnly = false,
  className = "",
}: VehicleCanvasProps) {
  const [isModelLoaded, setIsModelLoaded] = useState(false);

  const cameraPosition: [number, number, number] = sideProfileOnly
    ? [-3.4, SIDE_PROFILE_CAMERA_Y, 0]
    : [0, 1.35, 4.4];
  const cameraFov = sideProfileOnly ? SIDE_PROFILE_FOV : 40;

  const fallbackView = (
    <div className="relative size-full">
      <Image
        src="/img/corolla.webp"
        alt="Toyota Corolla"
        fill
        sizes="(min-width: 960px) 600px, 100vw"
        className="object-cover"
      />
    </div>
  );

  return (
    <div
      style={sideProfileOnly ? { height, minHeight: height } : { minHeight: height }}
      className={`relative w-full min-w-0 overflow-hidden rounded-2xl bg-ink-soft select-none ${className}`}
    >
      <CanvasErrorBoundary fallback={fallbackView}>
        <Canvas
          dpr={[1, 1.5]}
          frameloop={sideProfileOnly ? "demand" : "always"}
          gl={{ antialias: true, powerPreference: "high-performance" }}
          style={{ width: "100%", height: "100%", minHeight: height }}
          camera={{
            position: cameraPosition,
            fov: cameraFov,
            near: 0.1,
            far: 100,
          }}
          onCreated={({ gl, scene, camera, invalidate }) => {
            gl.localClippingEnabled = true;
            scene.environmentIntensity = 1.0;
            if (sideProfileOnly) {
              camera.lookAt(0, SIDE_PROFILE_CAMERA_Y, 0);
              invalidate();
            }
          }}
        >
          <SideProfileCameraRig active={sideProfileOnly} />

          <ambientLight intensity={1.35} />
          <hemisphereLight args={["#ffffff", "#232630", 1.05]} />

          <directionalLight position={[0, 2.6, 6]} intensity={2.6} />
          <directionalLight position={[3.8, 3.8, 4.2]} intensity={2.0} />
          <directionalLight position={[-3.8, 3.8, 4.2]} intensity={2.0} />
          <directionalLight position={[-5.5, 2.4, 0]} intensity={2.2} />
          <directionalLight position={[0, 4.5, -5]} intensity={1.2} />
          <directionalLight position={[-4, 3, -4]} intensity={1.2} />

          <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, sideProfileOnly ? -0.56 : -0.78, 0]}
          >
            <circleGeometry args={[2.1, 48]} />
            <meshBasicMaterial color="#0b0c10" transparent opacity={0.45} />
          </mesh>

          {!sideProfileOnly ? (
            <OrbitControls
              enableZoom={false}
              enablePan={false}
              autoRotate
              autoRotateSpeed={autoRotateSpeed}
              target={[0, 0, 0]}
              maxPolarAngle={Math.PI / 2.1}
              minPolarAngle={Math.PI / 4}
            />
          ) : null}

          <Suspense fallback={null}>
            <CorollaModel
              color={color}
              paintColor={paintColor}
              progress={progress}
              onLoaded={() => setIsModelLoaded(true)}
            />
          </Suspense>
        </Canvas>
      </CanvasErrorBoundary>

      {!isModelLoaded ? (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-ink-soft/75">
          <Loader2
            aria-hidden
            size={24}
            className="animate-spin text-primary"
          />
          <span className="text-xs font-medium text-fg-inverse-muted">
            Carregando modelo 3D...
          </span>
        </div>
      ) : null}

      {!sideProfileOnly ? (
        <div className="pointer-events-none absolute right-4 bottom-4 flex items-center gap-1.5 rounded-full border border-white/15 bg-ink/75 px-3 py-1.5 text-xs font-semibold tracking-[0.3px] text-white">
          <Rotate3d aria-hidden size={14} strokeWidth={2.2} />
          <span>Arraste para girar 3D</span>
        </div>
      ) : null}
    </div>
  );
}
