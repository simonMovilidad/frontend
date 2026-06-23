import { AlertSeverity } from "./telemetry.interfaces";

export interface Alert {
  id: string;
  vehicleId: string;
  plate: string;
  type: string;
  severity: AlertSeverity;
  message: string;
  timestamp: number;
}
