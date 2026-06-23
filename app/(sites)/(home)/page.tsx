import { Metadata } from "next";
import HomePage from "./homePage";

export const metadata: Metadata = {
    title: "LogiTrack · Centro de Control de Flotas",
    description:
        "Portal corporativo de monitoreo de flotas en tiempo real: mapa en vivo, alertas de telemetría y copiloto IA.",
    openGraph: {
        title: "LogiTrack · Centro de Control de Flotas",
        description:
            "Dashboard reactivo con telemetría en vivo, alertas y asistente IA para operaciones de flota.",
    },
};


export default function Home() {
    return (
        <HomePage />
    )
}
