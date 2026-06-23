import { Vehicle } from "./telemetry.interfaces";
import { Alert } from "./alerts.interfaces";

export interface FleetChatInput {
  vehicles: Vehicle[];
  alerts: Alert[];
  messages: ChatMessage[];
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}
