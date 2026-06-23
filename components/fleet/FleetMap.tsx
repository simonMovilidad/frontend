import { useEffect, useMemo, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import { Vehicle } from "@/interfaces/telemetry.interfaces";

const STATUS_COLOR: Record<Vehicle["status"], string> = {
    en_ruta: "oklch(0.74 0.17 158)",
    detenido: "oklch(0.82 0.16 75)",
    alerta: "oklch(0.65 0.23 25)",
    fuera_servicio: "oklch(0.55 0.02 240)",
};

function vehicleIcon(v: Vehicle): L.DivIcon {
    const color = STATUS_COLOR[v.status];
    const pulse = v.status === "alerta";
    return L.divIcon({
        className: "fleet-marker",
        html: `<div style="
      width:18px;height:18px;border-radius:50%;
      background:${color};
      border:2px solid oklch(0.96 0.01 240);
      box-shadow:0 0 0 2px oklch(0.18 0.02 240), 0 0 18px ${color};
      transform: rotate(${v.heading}deg);
      ${pulse ? "animation: ping 1.4s ease-out infinite;" : ""}
    "></div>`,
        iconSize: [18, 18],
        iconAnchor: [9, 9],
    });
}

export function FleetMap({
    vehicles,
    selectedId,
    onSelect,
}: {
    vehicles: Vehicle[];
    selectedId: string | null;
    onSelect: (id: string) => void;
}) {
    const containerRef = useRef<HTMLDivElement>(null);
    const mapRef = useRef<L.Map | null>(null);
    const markersRef = useRef<Map<string, L.Marker>>(new Map());

    // init
    useEffect(() => {
        if (!containerRef.current || mapRef.current) return;
        const map = L.map(containerRef.current, {
            zoomControl: true,
            attributionControl: true,
        }).setView([4.66, -74.08], 12);

        L.tileLayer(
            "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
            {
                attribution: "&copy; OpenStreetMap &copy; CARTO",
                subdomains: "abcd",
                maxZoom: 19,
            },
        ).addTo(map);

        mapRef.current = map;
        return () => {
            map.remove();
            mapRef.current = null;
            markersRef.current.clear();
        };
    }, []);

    // sync markers
    useEffect(() => {
        const map = mapRef.current;
        if (!map) return;
        const seen = new Set<string>();
        for (const v of vehicles) {
            seen.add(v.id);
            const existing = markersRef.current.get(v.id);
            if (existing) {
                existing.setLatLng([v.lat, v.lng]);
                existing.setIcon(vehicleIcon(v));
            } else {
                const m = L.marker([v.lat, v.lng], { icon: vehicleIcon(v) })
                    .addTo(map)
                    .on("click", () => onSelect(v.id));
                m.bindTooltip(`${v.plate} · ${v.driver}`, {
                    direction: "top",
                    offset: [0, -8],
                    className: "fleet-tooltip",
                });
                markersRef.current.set(v.id, m);
            }
        }
        // remove stale
        for (const [id, m] of markersRef.current) {
            if (!seen.has(id)) {
                m.remove();
                markersRef.current.delete(id);
            }
        }
    }, [vehicles, onSelect]);

    // focus selected
    useEffect(() => {
        if (!selectedId || !mapRef.current) return;
        const v = vehicles.find((x) => x.id === selectedId);
        if (!v) return;
        mapRef.current.flyTo([v.lat, v.lng], 14, { duration: 0.8 });
    }, [selectedId, vehicles]);

    const stats = useMemo(() => {
        const total = vehicles.length;
        const enRuta = vehicles.filter((v) => v.status === "en_ruta").length;
        return { total, enRuta };
    }, [vehicles]);

    return (
        <div className="relative h-full w-full overflow-hidden rounded-[var(--radius)] border border-border">
            <div ref={containerRef} className="absolute inset-0" />
            <div className="pointer-events-none absolute left-3 top-3 z-[400] flex items-center gap-2 rounded-md border border-border bg-panel/85 px-3 py-1.5 text-xs backdrop-blur">
                <span className="pulse-dot inline-block size-2 rounded-full bg-success text-success" />
                <span className="mono uppercase tracking-wider text-muted-foreground">
                    Mapa en vivo · {stats.enRuta}/{stats.total} activos
                </span>
            </div>
        </div>
    );
}
