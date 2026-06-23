export type VehicleStatus =
  | "en_ruta"
  | "detenido"
  | "alerta"
  | "fuera_servicio";

export type Vehicle = {
  id: string;
  plate: string;
  driver: string;
  status: VehicleStatus;
  speed: number; // km/h
  fuel: number; // %
  lat: number;
  lng: number;
  heading: number; // deg
  zone: string;
  lastUpdate: number;
};

export type AlertSeverity = "info" | "warning" | "critical";

export type FleetAlert = {
  id: string;
  vehicleId: string;
  plate: string;
  type: string;
  severity: AlertSeverity;
  message: string;
  timestamp: number;
  acknowledged?: boolean;
  acknowledgedAt?: number;
};
