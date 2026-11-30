"use client";

import { LocateFixed, MapPin, Maximize2, Minus, Plus } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";

import { cn } from "@/lib/cn";
import type { Dealership } from "@/lib/mocks/aftersales";

const TILE_SIZE = 256;
const DEFAULT_UNIT_ZOOM = 15;
const OVERVIEW_ZOOM = 9;
const MIN_ZOOM = 8;
const MAX_ZOOM = 17;
const SUBDOMAINS = ["a", "b", "c"] as const;

function latLngToWorld(lat: number, lng: number, zoom: number) {
  const scale = TILE_SIZE * 2 ** zoom;
  const x = ((lng + 180) / 360) * scale;
  const latRad = (lat * Math.PI) / 180;
  const y =
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) *
    scale;
  return { x, y };
}

function worldToLatLng(x: number, y: number, zoom: number) {
  const scale = TILE_SIZE * 2 ** zoom;
  const lng = (x / scale) * 360 - 180;
  const n = Math.PI - (2 * Math.PI * y) / scale;
  const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
  return { lat, lng };
}

function getOverviewCenter(dealerships: Dealership[]): { lat: number; lng: number } {
  if (!dealerships.length) {
    return { lat: -23.35, lng: -47.1 };
  }
  const sum = dealerships.reduce(
    (acc, item) => ({ lat: acc.lat + item.lat, lng: acc.lng + item.lng }),
    { lat: 0, lng: 0 },
  );
  return {
    lat: sum.lat / dealerships.length,
    lng: sum.lng / dealerships.length,
  };
}

export interface DealershipMapProps {
  dealerships: Dealership[];
  selected: Dealership;
  onSelect: (id: string) => void;
}

export default function DealershipMap({
  dealerships,
  selected,
  onSelect,
}: DealershipMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState({ width: 640, height: 420 });
  const [viewState, setViewState] = useState({
    focusId: selected.id,
    lat: selected.lat,
    lng: selected.lng,
    zoom: DEFAULT_UNIT_ZOOM,
  });

  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originWorldX: number;
    originWorldY: number;
    zoom: number;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const activeView =
    viewState.focusId === selected.id
      ? viewState
      : {
          focusId: selected.id,
          lat: selected.lat,
          lng: selected.lng,
          zoom: DEFAULT_UNIT_ZOOM,
        };

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    const updateSize = () => {
      const rect = element.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setViewport({ width: rect.width, height: rect.height });
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const centerWorld = useMemo(
    () => latLngToWorld(activeView.lat, activeView.lng, activeView.zoom),
    [activeView.lat, activeView.lng, activeView.zoom],
  );

  const tiles = useMemo(() => {
    const halfW = viewport.width / 2;
    const halfH = viewport.height / 2;
    const minTileX = Math.floor((centerWorld.x - halfW) / TILE_SIZE) - 1;
    const maxTileX = Math.floor((centerWorld.x + halfW) / TILE_SIZE) + 1;
    const minTileY = Math.floor((centerWorld.y - halfH) / TILE_SIZE) - 1;
    const maxTileY = Math.floor((centerWorld.y + halfH) / TILE_SIZE) + 1;
    const maxIndex = 2 ** activeView.zoom;

    const list: { key: string; url: string; left: number; top: number }[] = [];
    for (let tx = minTileX; tx <= maxTileX; tx += 1) {
      for (let ty = minTileY; ty <= maxTileY; ty += 1) {
        if (ty < 0 || ty >= maxIndex) continue;
        const wrappedX = ((tx % maxIndex) + maxIndex) % maxIndex;
        const subdomain =
          SUBDOMAINS[Math.abs(wrappedX + ty) % SUBDOMAINS.length];
        list.push({
          key: `${activeView.zoom}-${tx}-${ty}`,
          url: `https://${subdomain}.tile.openstreetmap.org/${activeView.zoom}/${wrappedX}/${ty}.png`,
          left: tx * TILE_SIZE - centerWorld.x + halfW,
          top: ty * TILE_SIZE - centerWorld.y + halfH,
        });
      }
    }
    return list;
  }, [centerWorld.x, centerWorld.y, viewport.width, viewport.height, activeView.zoom]);

  const markers = useMemo(() => {
    const halfW = viewport.width / 2;
    const halfH = viewport.height / 2;
    return dealerships.map((unit) => {
      const pos = latLngToWorld(unit.lat, unit.lng, activeView.zoom);
      return {
        unit,
        left: pos.x - centerWorld.x + halfW,
        top: pos.y - centerWorld.y + halfH,
      };
    });
  }, [dealerships, centerWorld.x, centerWorld.y, viewport.width, viewport.height, activeView.zoom]);

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("button")) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originWorldX: centerWorld.x,
      originWorldY: centerWorld.y,
      zoom: activeView.zoom,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    const next = worldToLatLng(
      drag.originWorldX - dx,
      drag.originWorldY - dy,
      drag.zoom,
    );
    setViewState({
      focusId: selected.id,
      lat: next.lat,
      lng: next.lng,
      zoom: drag.zoom,
    });
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId === event.pointerId) {
      dragRef.current = null;
      setIsDragging(false);
    }
  };

  const handleZoom = (delta: number) => {
    setViewState({
      focusId: selected.id,
      lat: activeView.lat,
      lng: activeView.lng,
      zoom: Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, activeView.zoom + delta)),
    });
  };

  const handleRecenterUnit = () => {
    setViewState({
      focusId: selected.id,
      lat: selected.lat,
      lng: selected.lng,
      zoom: DEFAULT_UNIT_ZOOM,
    });
  };

  const handleOverview = () => {
    const center = getOverviewCenter(dealerships);
    setViewState({
      focusId: selected.id,
      lat: center.lat,
      lng: center.lng,
      zoom: OVERVIEW_ZOOM,
    });
  };

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label={`Mapa interativo de concessionárias Toyota — ${selected.name}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={cn(
        "relative h-[340px] w-full touch-none overflow-hidden bg-[#ECEFF3] select-none wide:h-[460px]",
        isDragging ? "cursor-grabbing" : "cursor-grab",
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:20px_20px] opacity-40"
      />

      {tiles.map((tile) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={tile.key}
          src={tile.url}
          alt=""
          draggable={false}
          decoding="async"
          style={{
            position: "absolute",
            left: tile.left,
            top: tile.top,
            width: TILE_SIZE,
            height: TILE_SIZE,
            maxWidth: "none",
          }}
          className="pointer-events-none select-none"
        />
      ))}

      {markers.map(({ unit, left, top }) => {
        const isActive = unit.id === selected.id;
        return (
          <div
            key={unit.id}
            style={{
              left,
              top,
              transform: "translate(-50%, -100%)",
            }}
            className={cn(
              "absolute transition-transform duration-150",
              isActive ? "z-20" : "z-10 hover:z-30",
            )}
          >
            <button
              type="button"
              onClick={() => {
                onSelect(unit.id);
                setViewState({
                  focusId: unit.id,
                  lat: unit.lat,
                  lng: unit.lng,
                  zoom: DEFAULT_UNIT_ZOOM,
                });
              }}
              aria-label={`Selecionar ${unit.name}`}
              aria-pressed={isActive}
              className="group relative flex cursor-pointer flex-col items-center outline-none"
            >
              <span
                className={cn(
                  "mb-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap shadow-card transition-colors",
                  isActive
                    ? "border-[#EB0A1E]/25 bg-[#EB0A1E] text-white"
                    : "border-border bg-surface/95 text-fg group-hover:border-ink",
                )}
              >
                {unit.name}
              </span>

              <span className="relative flex items-center justify-center">
                {isActive ? (
                  <span
                    aria-hidden
                    className="absolute size-11 animate-ping rounded-full bg-[#EB0A1E]/25"
                  />
                ) : null}
                <span
                  className={cn(
                    "relative flex items-center justify-center rounded-full border-[3px] border-white shadow-raised transition-transform",
                    isActive
                      ? "size-10 bg-[#EB0A1E] text-white scale-105"
                      : "size-8 bg-ink text-white group-hover:scale-105",
                  )}
                >
                  <MapPin aria-hidden size={isActive ? 18 : 15} strokeWidth={2.4} />
                </span>
              </span>
            </button>
          </div>
        );
      })}

      <div className="pointer-events-none absolute top-3 left-3 z-30 inline-flex items-center gap-2 rounded-full border border-border bg-surface/95 px-3 py-1.5 text-xs font-semibold text-fg shadow-card backdrop-blur-xs">
        <span aria-hidden className="size-2.5 rounded-full bg-[#EB0A1E]" />
        <span>
          {dealerships.length}{" "}
          {dealerships.length === 1
            ? "unidade Toyota no mapa"
            : "unidades Toyota no mapa"}
        </span>
      </div>

      <div className="absolute top-3 right-3 z-30 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => handleZoom(1)}
          aria-label="Aproximar mapa"
          title="Aproximar"
          className="flex size-9 cursor-pointer items-center justify-center rounded-xl border border-border bg-surface/95 text-fg shadow-card transition-colors hover:bg-surface-muted"
        >
          <Plus aria-hidden size={17} />
        </button>
        <button
          type="button"
          onClick={() => handleZoom(-1)}
          aria-label="Afastar mapa"
          title="Afastar"
          className="flex size-9 cursor-pointer items-center justify-center rounded-xl border border-border bg-surface/95 text-fg shadow-card transition-colors hover:bg-surface-muted"
        >
          <Minus aria-hidden size={17} />
        </button>
        <button
          type="button"
          onClick={handleRecenterUnit}
          aria-label="Centralizar na unidade selecionada"
          title="Centralizar unidade"
          className="flex size-9 cursor-pointer items-center justify-center rounded-xl border border-border bg-surface/95 text-[#EB0A1E] shadow-card transition-colors hover:bg-primary-soft"
        >
          <LocateFixed aria-hidden size={17} />
        </button>
        {dealerships.length > 1 ? (
          <button
            type="button"
            onClick={handleOverview}
            aria-label="Ver todas as unidades Toyota"
            title="Ver todas as unidades"
            className="flex size-9 cursor-pointer items-center justify-center rounded-xl border border-border bg-surface/95 text-fg shadow-card transition-colors hover:bg-surface-muted"
          >
            <Maximize2 aria-hidden size={16} />
          </button>
        ) : null}
      </div>

      <div className="pointer-events-none absolute right-2.5 bottom-2 z-30 rounded-md bg-surface/85 px-2 py-0.5 text-[10px] font-medium text-fg-muted backdrop-blur-xs">
        © OpenStreetMap contributors
      </div>
    </div>
  );
}
