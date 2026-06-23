import { useMemo, useState } from "react";
import { LuFuel, LuGauge, LuMapPin, LuSearch, LuX } from "react-icons/lu";

import { Vehicle, VehicleStatus } from "@/interfaces/telemetry.interfaces";


const STATUS_LABEL: Record<VehicleStatus, string> = {
    en_ruta: "En ruta",
    detenido: "Detenido",
    alerta: "Alerta",
    fuera_servicio: "Fuera de servicio",
};

const STATUS_CLS: Record<VehicleStatus, string> = {
    en_ruta: "bg-success/15 text-success border-success/30",
    detenido: "bg-warning/15 text-warning border-warning/30",
    alerta: "bg-destructive/15 text-destructive border-destructive/40",
    fuera_servicio: "bg-muted text-muted-foreground border-border",
};

export function VehicleList({
    vehicles,
    selectedId,
    onSelect,
}: {
    vehicles: Vehicle[];
    selectedId: string | null;
    onSelect: (id: string | null) => void;
}) {
    const [query, setQuery] = useState("");

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return vehicles;
        return vehicles.filter(
            (v) =>
                v.plate.toLowerCase().includes(q) ||
                v.driver.toLowerCase().includes(q) ||
                v.zone.toLowerCase().includes(q),
        );
    }, [vehicles, query]);

    return (
        <div className="panel flex h-full flex-col overflow-hidden">
            <div className="border-b border-border px-4 py-3">
                <div className="flex items-center justify-between">
                    <div>
                        <div className="text-sm font-semibold">Vehículos</div>
                        <div className="text-[11px] text-muted-foreground">
                            {filtered.length} de {vehicles.length} unidades
                        </div>
                    </div>
                    <div className="mono text-[10px] uppercase tracking-wider text-muted-foreground">
                        LIVE
                    </div>
                </div>
                <div className="mt-2 flex items-center gap-2 rounded-md border border-border bg-background/60 px-2 py-1.5 focus-within:border-success/50">
                    <LuSearch className="size-3.5 text-muted-foreground" />
                    <input
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Buscar placa, conductor o zona…"
                        className="flex-1 bg-transparent text-xs outline-none placeholder:text-muted-foreground"
                    />
                    {query && (
                        <button
                            onClick={() => setQuery("")}
                            className="text-muted-foreground hover:text-foreground"
                            aria-label="Limpiar búsqueda"
                        >
                            <LuX className="size-3.5" />
                        </button>
                    )}
                </div>
            </div>
            <div className="flex-1 overflow-y-auto">
                {filtered.length === 0 ? (
                    <div className="px-4 py-8 text-center text-xs text-muted-foreground">
                        Sin resultados para {query}
                    </div>
                ) : (
                    <ul className="divide-y divide-border">
                        {filtered.map((v) => {
                            const selected = v.id === selectedId;
                            return (
                                <li key={v.id}>
                                    <button
                                        onClick={() => onSelect(selected ? null : v.id)}
                                        className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-accent/40 ${selected ? "bg-accent/60" : ""
                                            }`}
                                    >
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2">
                                                <span className="mono text-sm font-semibold">{v.plate}</span>
                                                <span
                                                    className={`rounded-full border px-1.5 py-0.5 text-[10px] font-medium ${STATUS_CLS[v.status]}`}
                                                >
                                                    {STATUS_LABEL[v.status]}
                                                </span>
                                            </div>
                                            <div className="mt-0.5 truncate text-xs text-muted-foreground">
                                                {v.driver}
                                            </div>
                                            <div className="mt-1.5 flex items-center gap-3 text-[11px] text-muted-foreground">
                                                <span className="inline-flex items-center gap-1">
                                                    <LuGauge className="size-3" /> <span className="mono">{Number(v.speed).toFixed(1)}</span> km/h
                                                </span>
                                                <span
                                                    className={`inline-flex items-center gap-1 ${v.fuel < 20 ? "text-warning" : ""}`}
                                                >
                                                    <LuFuel className="size-3" /> <span className="mono">{Number(v.fuel).toFixed(1)}%</span>
                                                </span>
                                                <span className="inline-flex items-center gap-1">
                                                    <LuMapPin className="size-3" /> {v.zone}
                                                </span>
                                            </div>
                                        </div>
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>
        </div>
    );
}
