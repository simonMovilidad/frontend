import { useEffect, useRef, useState } from "react";
import { LuBot, LuLoader, LuSend, LuSparkles, LuUser, LuX } from "react-icons/lu";
import { FleetAlert, Vehicle } from "@/interfaces/telemetry.interfaces";

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002';

type ChatMsg = { role: "user" | "assistant"; content: string };

const SUGGESTIONS = [
    "¿Qué vehículos están en estado crítico ahora?",
    "Resume las 3 alertas más urgentes",
    "¿A qué unidad despacho a recargar primero?",
];

export function FleetChat({
    vehicles,
    alerts,
}: {
    vehicles: Vehicle[];
    alerts: FleetAlert[];
}) {
    const [open, setOpen] = useState(false);
    const [messages, setMessages] = useState<ChatMsg[]>([
        {
            role: "assistant",
            content:
                "Hola, soy el copiloto IA de LogiTrack. Tengo visibilidad de toda la flota en vivo. Pregúntame por vehículos, alertas o KPIs.",
        },
    ]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const [unread, setUnread] = useState(0);
    const scrollRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        if (open) {
            scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
            inputRef.current?.focus();
            setUnread(0);
        }
    }, [open, messages, loading]);

    // Esc to close
    useEffect(() => {
        function onKey(e: KeyboardEvent) {
            if (e.key === "Escape") setOpen(false);
        }
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, []);

    async function send(text: string) {
        const trimmed = text.trim();
        if (!trimmed || loading) return;
        const next: ChatMsg[] = [...messages, { role: "user", content: trimmed }];
        setMessages(next);
        setInput("");
        setLoading(true);
        try {
            const res = await fetch(`${API_URL}/ai/chat`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ query: trimmed })
            });
            if (!res.ok) throw new Error('Failed to fetch from AI endpoint');
            const data = await res.json();
            setMessages((m) => [...m, { role: "assistant", content: data.answer }]);
            if (!open) setUnread((u) => u + 1);
        } catch (e) {
            const msg = e instanceof Error ? e.message : "Error desconocido";
            setMessages((m) => [
                ...m,
                {
                    role: "assistant",
                    content: `⚠️ No pude consultar a la IA: ${msg}. Reintenta en unos segundos.`,
                },
            ]);
        } finally {
            setLoading(false);
            requestAnimationFrame(() => inputRef.current?.focus());
        }
    }

    return (
        <>
            {/* Floating launcher */}
            <button
                onClick={() => setOpen((o) => !o)}
                aria-label={open ? "Cerrar copiloto IA" : "Abrir copiloto IA"}
                className="fixed bottom-5 right-5 z-[60] inline-flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[var(--shadow-glow)] transition-transform hover:scale-105 active:scale-95"
            >
                {open ? <LuX className="size-6" /> : <LuSparkles className="size-6" />}
                {!open && unread > 0 && (
                    <span className="absolute -right-1 -top-1 inline-flex size-5 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground">
                        {unread}
                    </span>
                )}
                {!open && (
                    <span className="pointer-events-none absolute inset-0 rounded-full border border-success/40 animate-ping" />
                )}
            </button>

            {/* Floating panel */}
            {open && (
                <div
                    role="dialog"
                    aria-label="Copiloto IA"
                    className="panel fixed bottom-24 right-5 z-[1000] flex h-[min(70vh,560px)] w-[min(92vw,400px)] flex-col overflow-hidden shadow-2xl"
                >
                    <div className="flex items-center justify-between border-b border-border px-4 py-3">
                        <div className="flex items-center gap-2">
                            <div className="rounded-md border border-success/40 bg-success/15 p-1.5 text-success">
                                <LuSparkles className="size-4" />
                            </div>
                            <div>
                                <div className="text-sm font-semibold">Copiloto IA</div>
                                <div className="text-[11px] text-muted-foreground">
                                    {vehicles.length} vehículos · {alerts.filter((a) => !a.acknowledged).length} alertas activas
                                </div>
                            </div>
                        </div>
                        <button
                            onClick={() => setOpen(false)}
                            className="rounded-md p-1 text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                            aria-label="Cerrar"
                        >
                            <LuX className="size-4" />
                        </button>
                    </div>

                    <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
                        {messages.map((m, i) => (
                            <div
                                key={i}
                                className={`flex gap-2 ${m.role === "user" ? "justify-end" : "justify-start"}`}
                            >
                                {m.role === "assistant" && (
                                    <div className="mt-0.5 shrink-0 rounded-md border border-border bg-background/60 p-1.5 text-success">
                                        <LuBot className="size-3.5" />
                                    </div>
                                )}
                                <div
                                    className={`max-w-[82%] whitespace-pre-wrap rounded-lg px-3 py-2 text-sm leading-relaxed ${m.role === "user"
                                        ? "bg-primary text-primary-foreground"
                                        : "bg-background/60 text-foreground border border-border"
                                        }`}
                                >
                                    {m.content}
                                </div>
                                {m.role === "user" && (
                                    <div className="mt-0.5 shrink-0 rounded-md border border-border bg-background/60 p-1.5 text-muted-foreground">
                                        <LuUser className="size-3.5" />
                                    </div>
                                )}
                            </div>
                        ))}
                        {loading && (
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                <LuLoader className="size-3.5 animate-spin" /> consultando flota…
                            </div>
                        )}
                    </div>

                    {messages.length <= 1 && (
                        <div className="flex flex-wrap gap-1.5 border-t border-border px-3 py-2">
                            {SUGGESTIONS.map((s) => (
                                <button
                                    key={s}
                                    onClick={() => send(s)}
                                    className="rounded-full border border-border bg-background/60 px-2.5 py-1 text-[11px] text-muted-foreground hover:border-success/50 hover:text-foreground"
                                >
                                    {s}
                                </button>
                            ))}
                        </div>
                    )}

                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            send(input);
                        }}
                        className="border-t border-border p-2"
                    >
                        <div className="flex items-end gap-2 rounded-md border border-border bg-background/60 px-2 py-1.5 focus-within:border-success/60">
                            <textarea
                                ref={inputRef}
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter" && !e.shiftKey) {
                                        e.preventDefault();
                                        send(input);
                                    }
                                }}
                                rows={1}
                                placeholder="Pregúntale al copiloto…"
                                className="max-h-32 flex-1 resize-none bg-transparent px-1 py-1 text-sm outline-none placeholder:text-muted-foreground"
                            />
                            <button
                                type="submit"
                                disabled={loading || !input.trim()}
                                className="inline-flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40"
                                aria-label="Enviar"
                            >
                                <LuSend className="size-4" />
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </>
    );
}
