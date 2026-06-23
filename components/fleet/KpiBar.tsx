
import { FleetAlert, Vehicle } from "@/interfaces/telemetry.interfaces";
import { LuActivity, LuFuel, LuGauge, LuRadio, LuShieldAlert, LuTruck } from "react-icons/lu";


function Kpi({
    label,
    value,
    hint,
    icon: Icon,
    tone = "default",
}: {
    label: string;
    value: string;
    hint?: string;
    icon: React.ComponentType<{ className?: string }>;
    tone?: "default" | "success" | "warning" | "danger";
}) {
    const toneCls =
        tone === "success"
            ? "text-success"
            : tone === "warning"
                ? "text-warning"
                : tone === "danger"
                    ? "text-destructive"
                    : "text-foreground";
    return (
        <div className="panel flex items-center gap-3 px-4 py-3">
            <div className="rounded-md border border-border bg-background/50 p-2">
                <Icon className={`size-4 ${toneCls}`} />
            </div>
            <div className="min-w-0 flex-1">
                <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                    {label}
                </div>
                <div className={`mono text-xl font-semibold leading-tight ${toneCls}`}>{value}</div>
                {hint ? <div className="text-[11px] text-muted-foreground">{hint}</div> : null}
            </div>
        </div>
    );
}

export function KpiBar({
    vehicles,
    alerts,
    eventsPerMin,
}: {
    vehicles: Vehicle[];
    alerts: FleetAlert[];
    eventsPerMin: number;
}) {
    const enRuta = vehicles.filter((v) => v.status === "en_ruta").length;
    const enAlerta = vehicles.filter((v) => v.status === "alerta").length;
    const avgSpeed = vehicles.length
        ? Math.round(vehicles.reduce((s, v) => s + v.speed, 0) / vehicles.length)
        : 0;
    const avgFuel = vehicles.length
        ? Math.round(vehicles.reduce((s, v) => s + v.fuel, 0) / vehicles.length)
        : 0;
    const criticals = alerts.filter(
        (a) => a.severity === "critical" && Date.now() - a.timestamp < 60_000,
    ).length;

    return (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <Kpi label="Flota total" value={String(vehicles.length)} icon={LuTruck} hint={`${enRuta} en ruta`} />
            <Kpi
                label="En alerta"
                value={String(enAlerta)}
                icon={LuShieldAlert}
                tone={enAlerta ? "danger" : "default"}
            />
            <Kpi
                label="Críticas / 1min"
                value={String(criticals)}
                icon={LuActivity}
                tone={criticals ? "danger" : "success"}
            />
            <Kpi label="Velocidad prom." value={`${avgSpeed} km/h`} icon={LuGauge} />
            <Kpi
                label="Combustible prom."
                value={`${avgFuel}%`}
                icon={LuFuel}
                tone={avgFuel < 25 ? "warning" : "default"}
            />
            <Kpi
                label="Eventos / min"
                value={String(eventsPerMin)}
                icon={LuRadio}
                tone="success"
                hint="telemetría"
            />
        </div>
    );
}
