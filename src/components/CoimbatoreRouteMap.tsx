"use client";

import { useMemo } from "react";
import { MapPin, Recycle, Route } from "lucide-react";
import { COIMBATORE_LOCALITIES, findLocality, roadDistanceKm } from "@/lib/coimbatore";
import type { PoolOrderShare } from "@/lib/pooling";

interface Props {
  orderedStops: PoolOrderShare[];
  totalRouteKm: number;
  vehicleName: string;
}

const VIEW_W = 560;
const VIEW_H = 340;
const PAD_X = 52;
const PAD_Y = 38;

export default function CoimbatoreRouteMap({
  orderedStops,
  totalRouteKm,
  vehicleName,
}: Props) {
  const bounds = useMemo(() => {
    const lats = COIMBATORE_LOCALITIES.map((l) => l.lat);
    const lngs = COIMBATORE_LOCALITIES.map((l) => l.lng);
    return {
      minLat: Math.min(...lats) - 0.012,
      maxLat: Math.max(...lats) + 0.012,
      minLng: Math.min(...lngs) - 0.015,
      maxLng: Math.max(...lngs) + 0.015,
    };
  }, []);

  function project(lat: number, lng: number) {
    const x =
      PAD_X +
      ((lng - bounds.minLng) / (bounds.maxLng - bounds.minLng)) * (VIEW_W - PAD_X * 2);
    const y =
      VIEW_H -
      PAD_Y -
      ((lat - bounds.minLat) / (bounds.maxLat - bounds.minLat)) * (VIEW_H - PAD_Y * 2);
    return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
  }

  const stopPoints = useMemo(() => {
    return orderedStops.map((stop, idx) => {
      const loc = findLocality(stop.location);
      const pos = project(loc.lat, loc.lng);
      return { stop, loc, idx: idx + 1, ...pos };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderedStops]);

  const legs = useMemo(() => {
    const out: Array<{ x1: number; y1: number; x2: number; y2: number; km: number }> = [];
    for (let i = 0; i < stopPoints.length - 1; i++) {
      const a = stopPoints[i];
      const b = stopPoints[i + 1];
      out.push({
        x1: a.x,
        y1: a.y,
        x2: b.x,
        y2: b.y,
        km: roadDistanceKm(a.loc.name, b.loc.name),
      });
    }
    return out;
  }, [stopPoints]);

  const activeNames = new Set(stopPoints.map((s) => s.loc.name));

  return (
    <section className="overflow-hidden rounded-3xl border border-ink/10 bg-[#0e1b13] text-cream shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cream/10 px-5 py-3.5">
        <div className="flex items-center gap-2">
          <Route size={16} className="text-sage" />
          <h3 className="text-sm font-extrabold">Coimbatore Pooled Route Map</h3>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-cream/75">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-sage" /> Pickup stop
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-300" /> Pollachi Rd C&amp;D Plant
          </span>
          <span className="rounded-full bg-cream/10 px-2.5 py-0.5 text-sage">
            {vehicleName} · {totalRouteKm} km
          </span>
        </div>
      </div>

      <div className="relative p-3">
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          role="img"
          aria-label="Coimbatore pooled transport pickup route map"
          className="h-auto w-full rounded-2xl bg-[#13241a]"
        >
          {/* Subtle coordinate grid */}
          {[85, 170, 255].map((y) => (
            <line
              key={`h-${y}`}
              x1={0}
              y1={y}
              x2={VIEW_W}
              y2={y}
              stroke="#9bc480"
              strokeOpacity={0.08}
              strokeDasharray="4 6"
            />
          ))}
          {[140, 280, 420].map((x) => (
            <line
              key={`v-${x}`}
              x1={x}
              y1={0}
              x2={x}
              y2={VIEW_H}
              stroke="#9bc480"
              strokeOpacity={0.08}
              strokeDasharray="4 6"
            />
          ))}

          {/* Compass / city watermark */}
          <text
            x={16}
            y={22}
            fill="#9bc480"
            fillOpacity={0.45}
            fontSize={10}
            fontWeight={700}
            letterSpacing="1.5"
          >
            COIMBATORE METRO CORRIDOR (GPS PROJECTION)
          </text>

          {/* Route polyline segments */}
          {legs.map((leg, i) => {
            const mx = (leg.x1 + leg.x2) / 2;
            const my = (leg.y1 + leg.y2) / 2;
            return (
              <g key={`leg-${i}`}>
                <line
                  x1={leg.x1}
                  y1={leg.y1}
                  x2={leg.x2}
                  y2={leg.y2}
                  stroke="#9bc480"
                  strokeWidth={3}
                  strokeDasharray="7 5"
                  strokeLinecap="round"
                />
                <rect
                  x={mx - 22}
                  y={my - 9}
                  width={44}
                  height={16}
                  rx={8}
                  fill="#0e1b13"
                  stroke="#9bc480"
                  strokeOpacity={0.55}
                />
                <text
                  x={mx}
                  y={my + 3}
                  textAnchor="middle"
                  fill="#f7efe1"
                  fontSize={9}
                  fontWeight={700}
                >
                  {leg.km} km
                </text>
              </g>
            );
          })}

          {/* All Coimbatore localities */}
          {COIMBATORE_LOCALITIES.map((loc) => {
            const { x, y } = project(loc.lat, loc.lng);
            const isSelected = activeNames.has(loc.name);
            const isHub = Boolean(loc.isRecyclingHub);

            return (
              <g key={loc.name}>
                <circle
                  cx={x}
                  cy={y}
                  r={isHub ? 7 : isSelected ? 5 : 3.5}
                  fill={isHub ? "#fcd34d" : isSelected ? "#9bc480" : "#f7efe1"}
                  fillOpacity={isHub || isSelected ? 0.95 : 0.35}
                />
                {!isSelected && (
                  <text
                    x={x + 9}
                    y={y + 3}
                    fill={isHub ? "#fde68a" : "#f7efe1"}
                    fillOpacity={isHub ? 0.9 : 0.48}
                    fontSize={9.5}
                    fontWeight={isHub ? 700 : 500}
                  >
                    {loc.name}
                  </text>
                )}
              </g>
            );
          })}

          {/* Numbered active pickup pins */}
          {stopPoints.map((pt) => (
            <g key={pt.stop.id}>
              <circle cx={pt.x} cy={pt.y} r={14} fill="#9bc480" fillOpacity={0.22} />
              <circle cx={pt.x} cy={pt.y} r={9.5} fill="#9bc480" stroke="#0e1b13" strokeWidth={2} />
              <text
                x={pt.x}
                y={pt.y + 3.5}
                textAnchor="middle"
                fill="#14241b"
                fontSize={10}
                fontWeight={800}
              >
                {pt.idx}
              </text>
              <text
                x={pt.x + 13}
                y={pt.y - 2}
                fill="#f7efe1"
                fontSize={10.5}
                fontWeight={800}
              >
                {pt.loc.name}
              </text>
              <text
                x={pt.x + 13}
                y={pt.y + 10}
                fill="#9bc480"
                fontSize={9}
                fontWeight={600}
              >
                {pt.stop.weightKg} kg · ₹{pt.stop.shareInr}
              </text>
            </g>
          ))}
        </svg>

        {orderedStops.length === 0 ? (
          <p className="mt-2.5 flex items-center gap-1.5 px-2 text-xs text-cream/65">
            <MapPin size={13} className="text-sage" />
            Select at least one Coimbatore order to visualize the multi-stop pickup path.
          </p>
        ) : (
          <p className="mt-2.5 flex items-center gap-1.5 px-2 text-xs text-cream/70">
            <Recycle size={13} className="text-amber-300" />
            Grade C clearance lots route south to the Pollachi Road C&amp;D Recycling Plant instead
            of illegal roadside dumping.
          </p>
        )}
      </div>
    </section>
  );
}
