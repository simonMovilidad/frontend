"use client"
import { lazy, Suspense, useEffect, useState } from "react";
import { LuRadio } from "react-icons/lu";

import { AlertsFeed } from "@/components/fleet/AlertsFeed";
import { FleetChat } from "@/components/fleet/FleetChat";
import { KpiBar } from "@/components/fleet/KpiBar";
import { VehicleList } from "@/components/fleet/VehicleList";
import { useTelemetry } from "@/hooks/use-telemetry";

const FleetMap = lazy(() =>
  import("@/components/fleet/FleetMap").then((m) => ({ default: m.FleetMap })),
);

export default function HomePage() {
  const { vehicles, alerts, eventsPerMin, acknowledgeAlert, acknowledgeAll } =
    useTelemetry(14);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <div className="dark min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-4 py-3 md:px-6">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-md border border-success/40 bg-success/10 text-success shadow-[var(--shadow-glow)]">
              <LuRadio className="size-4" />
            </div>
            <div>
              <div className="text-sm font-semibold leading-tight">LogiTrack</div>
              <div className="text-[11px] uppercase tracking-wider text-muted-foreground">
                Centro de Control · Telemetría en vivo
              </div>
            </div>
          </div>
          <div className="flex items-center gap-4 text-[11px] text-muted-foreground">
            <div className="hidden items-center gap-2 md:flex">
              <span className="pulse-dot inline-block size-2 rounded-full bg-success text-success" />
              <span className="mono uppercase tracking-wider">
                Pipeline activo · {eventsPerMin} ev/min
              </span>
            </div>
            <div className="mono uppercase tracking-wider">v0.1 · MVP</div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] space-y-4 px-4 py-4 md:px-6">
        <KpiBar vehicles={vehicles} alerts={alerts} eventsPerMin={eventsPerMin} />

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <section className="lg:col-span-3 h-[480px] lg:h-[640px]">
            <VehicleList
              vehicles={vehicles}
              selectedId={selectedId}
              onSelect={setSelectedId}
            />
          </section>

          <section className="lg:col-span-6 h-[480px] lg:h-[640px]">
            <Suspense
              fallback={
                <div className="panel grid-bg flex h-full items-center justify-center text-xs text-muted-foreground">
                  Cargando mapa…
                </div>
              }
            >
              {mounted ? (
                <FleetMap
                  vehicles={vehicles}
                  selectedId={selectedId}
                  onSelect={setSelectedId}
                />
              ) : (
                <div className="panel grid-bg h-full" />
              )}
            </Suspense>
          </section>

          <section className="lg:col-span-3 h-[480px] lg:h-[640px]">
            <AlertsFeed
              alerts={alerts}
              selectedVehicleId={selectedId}
              onClearSelection={() => setSelectedId(null)}
              onAcknowledge={acknowledgeAlert}
              onAcknowledgeAll={acknowledgeAll}
            />
          </section>
        </div>

        <FleetChat vehicles={vehicles} alerts={alerts} />

        <footer className="py-6 text-center text-[11px] text-muted-foreground">
          LogiTrack · Portal Corporativo · Datos simulados para demostración del pipeline de telemetría
        </footer>
      </main>
    </div>
  );
}
