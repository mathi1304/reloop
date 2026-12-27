"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";
import { COIMBATORE_LOCALITIES, findLocality, roadDistanceKm } from "@/lib/coimbatore";
import type { PoolOrderShare } from "@/lib/pooling";

interface Props {
  orderedStops: PoolOrderShare[];
  totalRouteKm: number;
  vehicleName: string;
}

export default function CoimbatoreRouteMap({ orderedStops, totalRouteKm, vehicleName }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    let map: import("leaflet").Map | undefined;

    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !ref.current) return;
      map = L.map(ref.current, { scrollWheelZoom: false });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "&copy; OpenStreetMap contributors",
      }).addTo(map);

      const stops = orderedStops.map((stop, i) => ({ stop, idx: i + 1, loc: findLocality(stop.location) }));

      for (const loc of COIMBATORE_LOCALITIES) {
        const here = stops.filter((s) => s.loc.name === loc.name);
        const marker = L.circleMarker([loc.lat, loc.lng], {
          radius: here.length ? 11 : loc.isRecyclingHub ? 8 : 5,
          color: "#14241b",
          weight: 2,
          fillColor: loc.isRecyclingHub ? "#fcd34d" : here.length ? "#9bc480" : "#ffffff",
          fillOpacity: 1,
        }).addTo(map);

        const popup = document.createElement("div");
        popup.style.whiteSpace = "pre-line";
        popup.textContent = [loc.name, ...here.map((s) => `Stop ${s.idx}: ${s.stop.weightKg} kg · ₹${s.stop.shareInr}`)].join("\n");
        marker.bindPopup(popup);

        if (here.length) {
          marker.bindTooltip(here.map((s) => s.idx).join(", "), { permanent: true, direction: "top" });
        }
      }

      for (let i = 0; i < stops.length - 1; i++) {
        const a = stops[i].loc;
        const b = stops[i + 1].loc;
        if (a.name === b.name) continue;
        L.polyline([[a.lat, a.lng], [b.lat, b.lng]], { color: "#14241b", weight: 4, dashArray: "8 8" })
          .bindTooltip(`${roadDistanceKm(a.name, b.name)} km`)
          .addTo(map);
      }

      const focus = stops.length ? stops.map((s) => s.loc) : COIMBATORE_LOCALITIES;
      map.fitBounds(L.latLngBounds(focus.map((l) => [l.lat, l.lng] as [number, number])), {
        padding: [40, 40],
        maxZoom: 13,
      });
    })();

    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [orderedStops]);

  return (
    <section className="overflow-hidden rounded-3xl border border-ink/10 bg-forest text-cream shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
        <h3 className="text-sm font-extrabold">Coimbatore Pooled Route Map</h3>
        <span className="rounded-full bg-cream/10 px-3 py-1 text-xs font-semibold text-sage">
          {vehicleName} · {totalRouteKm} km
        </span>
      </div>
      <div ref={ref} role="region" aria-label="Pickup route map" className="relative z-0 isolate h-96 w-full" />
      <p className="px-5 py-3 text-xs text-cream/70">
        Numbers show pickup order. Dashed lines connect stops directly; they are not road directions.
      </p>
    </section>
  );
}