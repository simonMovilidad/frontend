import { useMemo, useState } from "react";
import {
    LuOctagonAlert,
    LuTriangleAlert,
    LuCheckCheck,
    LuChevronLeft,
    LuChevronRight,
    LuInfo,
} from "react-icons/lu";

import { AlertSeverity, FleetAlert } from "@/interfaces/telemetry.interfaces";

const SEV_ICON = {
    critical: LuOctagonAlert,
    warning: LuTriangleAlert,
    info: LuInfo,
} as const;

const SEV_CLS: Record<AlertSeverity, string> = {
    critical: "text-destructive border-destructive/40 bg-destructive/10",
    warning: "text-warning border-warning/40 bg-warning/10",
    info: "text-muted-foreground border-border bg-muted/40",
};

function timeAgo(ts: number) {
    const s = Math.max(1, Math.round((Date.now() - ts) / 1000));
    if (s < 60) return `${s}s`;
    const m = Math.floor(s / 60);
    if (m < 60) return `${m}m`;
    const h = Math.floor(m / 60);
    return `${h}h`;
}

type ViewFilter = "active" | "history" | "all";
type SevFilter = "all" | AlertSeverity;

const PAGE_SIZE = 8;

export function AlertsFeed({
    alerts,
    selectedVehicleId,
    onClearSelection,
    onAcknowledge,
    onAcknowledgeAll,
}: {
    alerts: FleetAlert[];
    selectedVehicleId?: string | null;
    onClearSelection?: () => void;
    onAcknowledge: (id: string) => void;
    onAcknowledgeAll: () => void;
}) {
    const [view, setView] = useState<ViewFilter>("active");
    const [sev, setSev] = useState<SevFilter>("all");
    const [page, setPage] = useState(1);

    const filtered = useMemo(() => {
        return alerts.filter((a) => {
            if (selectedVehicleId && a.vehicleId !== selectedVehicleId) return false;
            if (view === "active" && a.acknowledged) return false;
            if (view === "history" && !a.acknowledged) return false;
            if (sev !== "all" && a.severity !== sev) return false;
            return true;
        });
    }, [alerts, view, sev, selectedVehicleId]);

    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    const safePage = Math.min(page, totalPages);
    const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

    const relevantAlerts = useMemo(() => {
        return selectedVehicleId ? alerts.filter(a => a.vehicleId === selectedVehicleId) : alerts;
    }, [alerts, selectedVehicleId]);

    const activeCount = relevantAlerts.filter((a) => !a.acknowledged).length;

    function changeView(v: ViewFilter) {
        setView(v);
        setPage(1);
    }
    function changeSev(s: SevFilter) {
        setSev(s);
        setPage(1);
    }

    return (
        <div className="panel flex h-full flex-col overflow-hidden">
            <div className="border-b border-border px-4 py-3">
                <div className="flex items-center justify-between">
                    <div>
                        <div className="text-sm font-semibold">
                            {selectedVehicleId ? `Alertas de ${selectedVehicleId}` : "Alertas en tiempo real"}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                            <span>{activeCount} sin atender · {relevantAlerts.length} totales</span>
                            {selectedVehicleId && onClearSelection && (
                                <button
                                    onClick={onClearSelection}
                                    className="text-primary hover:underline"
                                >
                                    Ver todas
                                </button>
                            )}
                        </div>
                    </div>
                    <button
                        onClick={onAcknowledgeAll}
                        disabled={activeCount === 0}
                        className="inline-flex items-center gap-1 rounded-md border border-border bg-background/60 px-2 py-1 text-[11px] text-muted-foreground transition-colors hover:border-success/50 hover:text-foreground disabled:opacity-40"
                        title="Marcar todas como atendidas"
                    >
                        <LuCheckCheck className="size-3" /> Atender todas
                    </button>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    {(
                        [
                            ["active", `Activas (${activeCount})`],
                            ["history", "Historial"],
                            ["all", "Todas"],
                        ] as Array<[ViewFilter, string]>
                    ).map(([key, label]) => (
                        <button
                            key={key}
                            onClick={() => changeView(key)}
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] transition-colors ${view === key
                                ? "border-success/60 bg-success/15 text-success"
                                : "border-border bg-background/40 text-muted-foreground hover:text-foreground"
                                }`}
                        >
                            {label}
                        </button>
                    ))}
                    <span className="mx-1 h-3 w-px bg-border" />
                    {(
                        [
                            ["all", "Todas"],
                            ["critical", "Críticas"],
                            ["warning", "Warning"],
                            ["info", "Info"],
                        ] as Array<[SevFilter, string]>
                    ).map(([key, label]) => (
                        <button
                            key={key}
                            onClick={() => changeSev(key)}
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] transition-colors ${sev === key
                                ? "border-foreground/40 bg-foreground/10 text-foreground"
                                : "border-border bg-background/40 text-muted-foreground hover:text-foreground"
                                }`}
                        >
                            {label}
                        </button>
                    ))}
                </div>
            </div>

            <div className="flex-1 overflow-y-auto">
                {pageItems.length === 0 ? (
                    <div className="px-4 py-8 text-center text-xs text-muted-foreground">
                        {view === "history"
                            ? "Sin alertas atendidas aún."
                            : "Sin alertas. Sistema nominal."}
                    </div>
                ) : (
                    <ul className="divide-y divide-border">
                        {pageItems.map((a) => {
                            const Icon = SEV_ICON[a.severity];
                            return (
                                <li
                                    key={a.id}
                                    className={`flex items-start gap-3 px-4 py-3 ${SEV_CLS[a.severity]} ${a.acknowledged ? "opacity-60" : ""
                                        }`}
                                >
                                    <Icon className="mt-0.5 size-4 shrink-0" />
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-xs font-semibold uppercase tracking-wide">
                                                {a.type}
                                            </span>
                                            <span className="mono text-[10px] text-muted-foreground">
                                                {timeAgo(a.timestamp)}
                                            </span>
                                        </div>
                                        <div className="mt-0.5 text-sm text-foreground/90">{a.message}</div>
                                        <div className="mt-1.5 flex items-center justify-between gap-2">
                                            {a.acknowledged ? (
                                                <span className="mono text-[10px] uppercase tracking-wider text-success">
                                                    ✓ Atendida {a.acknowledgedAt ? `· ${timeAgo(a.acknowledgedAt)}` : ""}
                                                </span>
                                            ) : (
                                                <span className="mono text-[10px] uppercase tracking-wider text-muted-foreground">
                                                    {a.plate}
                                                </span>
                                            )}
                                            {!a.acknowledged && (
                                                <button
                                                    onClick={() => onAcknowledge(a.id)}
                                                    className="inline-flex items-center gap-1 rounded-md border border-border bg-background/60 px-2 py-0.5 text-[10px] font-medium text-foreground transition-colors hover:border-success/60 hover:text-success"
                                                >
                                                    <LuCheckCheck className="size-3" /> Atender
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>

            {filtered.length > PAGE_SIZE && (
                <div className="flex items-center justify-between border-t border-border px-3 py-2 text-[11px] text-muted-foreground">
                    <span className="mono">
                        {(safePage - 1) * PAGE_SIZE + 1}–
                        {Math.min(safePage * PAGE_SIZE, filtered.length)} de {filtered.length}
                    </span>
                    <div className="flex items-center gap-1">
                        <button
                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                            disabled={safePage === 1}
                            className="inline-flex size-6 items-center justify-center rounded-md border border-border bg-background/60 hover:text-foreground disabled:opacity-40"
                            aria-label="Anterior"
                        >
                            <LuChevronLeft className="size-3" />
                        </button>
                        <span className="mono px-1">
                            {safePage}/{totalPages}
                        </span>
                        <button
                            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                            disabled={safePage === totalPages}
                            className="inline-flex size-6 items-center justify-center rounded-md border border-border bg-background/60 hover:text-foreground disabled:opacity-40"
                            aria-label="Siguiente"
                        >
                            <LuChevronRight className="size-3" />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
