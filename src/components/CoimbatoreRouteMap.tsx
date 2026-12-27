"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";
import { Route } from "lucide-react";
import {
  COIMBATORE_LOCALITIES,
  findLocality,
  getRecyclingHub,
  roadDistanceKm,
} from "@/lib/coimbatore";
import type { PoolOrderShare } from "@/lib/pooling";

interface Props {
  orderedStops: PoolOrderShare[];
  totalRouteKm: number;
  vehicleName: string;
  routeToRecyclingHub?: boolean;
}

type LeafletContainer = HTMLDivElement & { _leaflet_id?: number };

export default function CoimbatoreRouteMap({
  orderedStops,
  totalRouteKm,
  vehicleName,
  routeToRecyclingHub = false,
}: Props) {
  const ref = useRef<LeafletContainer>(null);

  useEffect(() => {
    let cancelled = false;
    let map: import("leaflet").Map | undefined;

    (async () => {
      const L = (await import("leaflet")).default;
      const container = ref.current;
      if (cancelled || !container) return;

      if (container._leaflet_id) {
        delete container._leaflet_id;
      }

      map = L.map(container, { scrollWheelZoom: false });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "&copy; OpenStreetMap contributors",
      }).addTo(map);

      const hub = getRecyclingHub();
      const stops = orderedStops.map((stop, i) => ({
        stop,
        idx: i + 1,
        loc: findLocality(stop.location),
      }));

      for (const loc of COIMBATORE_LOCALITIES) {
        const here = stops.filter((s) => s.loc.name === loc.name);
        const marker = L.circleMarker([loc.lat, loc.lng], {
          radius: loc.isRecyclingHub && routeToRecyclingHub ? 12 : here.length ? 11 : loc.isRecyclingHub ? 8 : 5,
          color: "#14241b",
          weight: 2,
          fillColor: loc.isRecyclingHub ? "#fcd34d" : here.length ? "#9bc480" : "#ffffff",
          fillOpacity: 1,
        }).addTo(map);

        const popup = document.createElement("div");
        popup.style.whiteSpace = "pre-line";
        popup.textContent = [
          `${loc.name} (${loc.zone})`,
          ...(loc.isRecyclingHub && routeToRecyclingHub ? ["Authorized C&D Final Drop-off"] : []),
          ...here.map((s) => `Stop ${s.idx}: ${s.stop.weightKg} kg · ₹${s.stop.shareInr}`),
        ].join("\n");
        marker.bindPopup(popup);

        if (here.length) {
          marker.bindTooltip(here.map((s) => s.idx).join(", "), {
            permanent: true,
            direction: "top",
          });
        } else if (loc.isRecyclingHub && routeToRecyclingHub) {
          marker.bindTooltip("C&D Hub", { permanent: true, direction: "bottom" });
        }
      }

      for (let i = 0; i < stops.length - 1; i++) {
        const a = stops[i].loc;
        const b = stops[i + 1].loc;
        if (a.name === b.name) continue;
        L.polyline(
          [
            [a.lat, a.lng],
            [b.lat, b.lng],
          ],
          { color: "#14241b", weight: 4, dashArray: "8 8" }
        )
          .bindTooltip(`${roadDistanceKm(a.name, b.name)} km road est.`)
          .addTo(map);
      }

      // Draw final gold drop-off leg to Pollachi Road C&D Recycling Plant when enabled
      if (routeToRecyclingHub && stops.length > 0) {
        const lastLoc = stops[stops.length - 1].loc;
        if (lastLoc.name !== hub.name) {
          L.polyline(
            [
              [lastLoc.lat, lastLoc.lng],
              [hub.lat, hub.lng],
            ],
            { color: "#d97706", weight: 4, dashArray: "6 6" }
          )
            .bindTooltip(`${roadDistanceKm(lastLoc.name, hub.name)} km → Pollachi Rd C&D Plant`)
            .addTo(map);
        }
      }

      const focus = stops.length
        ? routeToRecyclingHub
          ? [...stops.map((s) => s.loc), hub]
          : stops.map((s) => s.loc)
        : COIMBATORE_LOCALITIES;
      map.fitBounds(
        L.latLngBounds(focus.map((l) => [l.lat, l.lng] as [number, number])),
        { padding: [40, 40], maxZoom: 13 }
      );
      requestAnimationFrame(() => map?.invalidateSize());
    })();

    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [orderedStops, routeToRecyclingHub]);

  return (
    <section className="overflow-hidden rounded-3xl border border-ink/10 bg-forest text-cream shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
        <div className="flex items-center gap-2">
          <Route size={16} className="text-sage" />
          <h3 className="text-sm font-extrabold">Coimbatore Pooled Route Map</h3>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-cream/80">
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
      <div
        ref={ref}
        role="region"
        aria-label="Coimbatore pooled pickup route map"
        className="relative z-0 isolate h-80 w-full bg-[#e8ede5] sm:h-96"
      />
      <p className="px-5 py-3 text-xs text-cream/70">
        {routeToRecyclingHub
          ? "Gold dashed leg routes final bulk/clearance drop-off directly to the Authorized Pollachi Road C&D Recycling Plant."
          : "Numbers show optimized pickup order; tap any marker for weight & cost split. Toggle C&D Plant routing below for Grade C milk-runs."}
      </p>
    </section>
  );
}
