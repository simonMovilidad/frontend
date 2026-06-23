import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { FleetAlert, Vehicle } from '@/interfaces/telemetry.interfaces';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002';

interface TelemetryState {
  vehicles: Vehicle[];
  alerts: FleetAlert[];
  eventsPerMin: number;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
}

const initialState: TelemetryState = {
  vehicles: [],
  alerts: [],
  eventsPerMin: 0,
  status: 'idle',
  error: null,
};

// Async Thunks for initial data fetch
export const fetchVehicles = createAsyncThunk(
  'telemetry/fetchVehicles',
  async () => {
    const response = await fetch(`${API_URL}/telemetry/vehicles`);
    if (!response.ok) throw new Error('Failed to fetch vehicles');
    const data = await response.json();
    return data.map((v: any) => {
      const t = v.telemetry?.[0];
      return {
        id: v.id,
        plate: v.licensePlate,
        driver: v.driverName || 'Desconocido',
        status: v.status === 'MOVING' ? 'en_ruta' : 'detenido',
        speed: t?.speed || 0,
        fuel: t?.fuelLevel || 100,
        lat: t?.latitude || 0,
        lng: t?.longitude || 0,
        heading: 0,
        zone: 'Principal',
        lastUpdate: t ? new Date(t.timestamp).getTime() : Date.now(),
      } as Vehicle;
    });
  }
);

export const fetchAlerts = createAsyncThunk(
  'telemetry/fetchAlerts',
  async () => {
    const response = await fetch(`${API_URL}/telemetry/alerts`);
    if (!response.ok) throw new Error('Failed to fetch alerts');
    const data = await response.json();
    return data.map((a: any) => ({
      id: a.id,
      vehicleId: a.vehicleId,
      plate: a.vehicle?.licensePlate || '',
      type: a.type,
      severity: a.severity === 'HIGH' ? 'critical' : a.severity === 'MEDIUM' ? 'warning' : 'info',
      message: a.message,
      timestamp: new Date(a.createdAt).getTime(),
      acknowledged: false,
    } as FleetAlert));
  }
);

export const telemetrySlice = createSlice({
  name: 'telemetry',
  initialState,
  reducers: {
    updateVehicle: (state, action: PayloadAction<any>) => {
      const payload = action.payload;
      const idx = state.vehicles.findIndex((v) => v.id === payload.vehicleId);
      const existing = idx !== -1 ? state.vehicles[idx] : null;
      const updated = {
        lat: payload.latitude,
        lng: payload.longitude,
        speed: payload.speed ?? 0,
        // Preserve existing fuel if payload doesn't include it (e.g. stop signal with speed:0)
        fuel: payload.fuelLevel !== undefined ? Math.round(payload.fuelLevel * 10) / 10 : (existing?.fuel ?? 100),
        status: (payload.speed > 0 ? 'en_ruta' : 'detenido') as Vehicle['status'],
        lastUpdate: payload.timestamp ? new Date(payload.timestamp).getTime() : Date.now(),
      };
      if (idx !== -1) {
        state.vehicles[idx] = { ...state.vehicles[idx], ...updated };
      } else {
        // Vehicle first seen via WebSocket — add it immediately
        state.vehicles.push({
          id: payload.vehicleId,
          plate: payload.licensePlate || payload.vehicleId.toUpperCase(),
          driver: payload.driverName || 'Conductor',
          zone: 'En campo',
          heading: 0,
          ...updated,
        } as Vehicle);
      }
    },
    addAlerts: (state, action: PayloadAction<any[]>) => {
      const mapped = action.payload.map((a) => ({
        id: a.id || String(Date.now() + Math.random()),
        vehicleId: a.vehicleId,
        plate: a.licensePlate || 'Vehículo',
        type: a.type,
        severity: a.severity === 'HIGH' ? 'critical' : a.severity === 'MEDIUM' ? 'warning' : 'info',
        message: a.message,
        timestamp: Date.now(),
        acknowledged: false,
      } as FleetAlert));
      
      state.alerts = [...mapped, ...state.alerts].slice(0, 200);
    },
    updateEventsPerMin: (state, action: PayloadAction<number>) => {
      state.eventsPerMin = action.payload;
    },
    acknowledgeAlert: (state, action: PayloadAction<string>) => {
      const alert = state.alerts.find((a) => a.id === action.payload);
      if (alert) {
        alert.acknowledged = true;
        alert.acknowledgedAt = Date.now();
      }
    },
    acknowledgeAllAlerts: (state) => {
      state.alerts.forEach((alert) => {
        if (!alert.acknowledged) {
          alert.acknowledged = true;
          alert.acknowledgedAt = Date.now();
        }
      });
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchVehicles.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(fetchVehicles.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.vehicles = action.payload;
      })
      .addCase(fetchVehicles.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.error.message || 'Failed to fetch vehicles';
      })
      .addCase(fetchAlerts.fulfilled, (state, action) => {
        state.alerts = action.payload;
      });
  },
});

export const {
  updateVehicle,
  addAlerts,
  updateEventsPerMin,
  acknowledgeAlert,
  acknowledgeAllAlerts,
} = telemetrySlice.actions;

export default telemetrySlice.reducer;
