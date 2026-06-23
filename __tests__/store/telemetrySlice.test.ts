import { configureStore } from '@reduxjs/toolkit';
import telemetryReducer, {
  fetchAlerts,
  fetchVehicles,
  updateVehicle,
  addAlerts,
  updateEventsPerMin,
  acknowledgeAlert,
  acknowledgeAllAlerts,
} from '@/store/telemetrySlice';
import { FleetAlert, Vehicle } from '@/interfaces/telemetry.interfaces';

function createTestStore() {
  return configureStore({
    reducer: { telemetry: telemetryReducer },
  });
}

const sampleVehicle: Vehicle = {
  id: 'veh-1',
  plate: 'ABC-123',
  driver: 'Juan',
  status: 'en_ruta',
  speed: 60,
  fuel: 80,
  lat: 4.6,
  lng: -74.08,
  heading: 0,
  zone: 'Principal',
  lastUpdate: Date.now(),
};

describe('telemetrySlice', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('reducers', () => {
    it('should update an existing vehicle from websocket payload', () => {
      const store = createTestStore();
      store.dispatch({
        type: fetchVehicles.fulfilled.type,
        payload: [sampleVehicle],
      });

      store.dispatch(
        updateVehicle({
          vehicleId: 'veh-1',
          latitude: 4.7,
          longitude: -74.09,
          speed: 90,
          fuelLevel: 75.55,
          timestamp: '2024-01-01T12:00:00.000Z',
        }),
      );

      const updated = store.getState().telemetry.vehicles[0];
      expect(updated.lat).toBe(4.7);
      expect(updated.lng).toBe(-74.09);
      expect(updated.speed).toBe(90);
      expect(updated.fuel).toBe(75.6);
      expect(updated.status).toBe('en_ruta');
    });

    it('should preserve fuel when websocket payload omits fuelLevel', () => {
      const store = createTestStore();
      store.dispatch({
        type: fetchVehicles.fulfilled.type,
        payload: [sampleVehicle],
      });

      store.dispatch(
        updateVehicle({
          vehicleId: 'veh-1',
          latitude: 4.7,
          longitude: -74.09,
          speed: 0,
        }),
      );

      expect(store.getState().telemetry.vehicles[0].fuel).toBe(80);
      expect(store.getState().telemetry.vehicles[0].status).toBe('detenido');
    });

    it('should add a new vehicle when websocket event arrives first', () => {
      const store = createTestStore();

      store.dispatch(
        updateVehicle({
          vehicleId: 'veh-new',
          licensePlate: 'NEW-01',
          driverName: 'Ana',
          latitude: 4.61,
          longitude: -74.07,
          speed: 40,
          fuelLevel: 90,
        }),
      );

      const vehicle = store.getState().telemetry.vehicles[0];
      expect(vehicle.id).toBe('veh-new');
      expect(vehicle.plate).toBe('NEW-01');
      expect(vehicle.driver).toBe('Ana');
      expect(vehicle.zone).toBe('En campo');
    });

    it('should prepend websocket alerts and cap list at 200', () => {
      const store = createTestStore();
      const existing: FleetAlert[] = Array.from({ length: 199 }, (_, i) => ({
        id: `old-${i}`,
        vehicleId: 'veh-1',
        plate: 'ABC',
        type: 'TEST',
        severity: 'info',
        message: 'old',
        timestamp: Date.now(),
      }));
      store.dispatch({ type: fetchAlerts.fulfilled.type, payload: existing });

      store.dispatch(
        addAlerts([
          { vehicleId: 'veh-1', type: 'OVERSPEED', severity: 'HIGH', message: 'Crítico' },
          { vehicleId: 'veh-2', type: 'LOW_FUEL', severity: 'MEDIUM', message: 'Bajo' },
        ]),
      );

      const alerts = store.getState().telemetry.alerts;
      expect(alerts).toHaveLength(200);
      expect(alerts[0].severity).toBe('critical');
      expect(alerts[1].severity).toBe('warning');
    });

    it('should update events per minute', () => {
      const store = createTestStore();
      store.dispatch(updateEventsPerMin(42));
      expect(store.getState().telemetry.eventsPerMin).toBe(42);
    });

    it('should acknowledge one alert and all alerts', () => {
      const store = createTestStore();
      const alerts: FleetAlert[] = [
        {
          id: 'a1',
          vehicleId: 'veh-1',
          plate: 'ABC',
          type: 'OVERSPEED',
          severity: 'critical',
          message: 'm1',
          timestamp: Date.now(),
        },
        {
          id: 'a2',
          vehicleId: 'veh-2',
          plate: 'XYZ',
          type: 'LOW_FUEL',
          severity: 'warning',
          message: 'm2',
          timestamp: Date.now(),
        },
      ];
      store.dispatch({ type: fetchAlerts.fulfilled.type, payload: alerts });

      store.dispatch(acknowledgeAlert('a1'));
      expect(store.getState().telemetry.alerts[0].acknowledged).toBe(true);
      expect(store.getState().telemetry.alerts[1].acknowledged).toBeFalsy();

      store.dispatch(acknowledgeAllAlerts());
      expect(store.getState().telemetry.alerts.every((a) => a.acknowledged)).toBe(true);
    });
  });

  describe('async thunks', () => {
    it('should fetch and map vehicles from API', async () => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => [
          {
            id: 'veh-1',
            licensePlate: 'ABC-123',
            driverName: 'Juan',
            status: 'MOVING',
            telemetry: [
              {
                latitude: 4.6,
                longitude: -74.08,
                speed: 55,
                fuelLevel: 70,
                timestamp: '2024-01-01T10:00:00.000Z',
              },
            ],
          },
        ],
      });

      const store = createTestStore();
      await store.dispatch(fetchVehicles());

      const { vehicles, status } = store.getState().telemetry;
      expect(status).toBe('succeeded');
      expect(vehicles).toHaveLength(1);
      expect(vehicles[0]).toMatchObject({
        id: 'veh-1',
        plate: 'ABC-123',
        driver: 'Juan',
        status: 'en_ruta',
        speed: 55,
        fuel: 70,
        lat: 4.6,
        lng: -74.08,
      });
      expect(global.fetch).toHaveBeenCalledWith(
        'http://test-api:3002/telemetry/vehicles',
      );
    });

    it('should set failed status when vehicle fetch fails', async () => {
      (global.fetch as jest.Mock).mockResolvedValue({ ok: false });

      const store = createTestStore();
      await store.dispatch(fetchVehicles());

      expect(store.getState().telemetry.status).toBe('failed');
      expect(store.getState().telemetry.error).toBeTruthy();
    });

    it('should fetch and map alerts from API', async () => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => [
          {
            id: 'alert-1',
            vehicleId: 'veh-1',
            type: 'OVERSPEED',
            severity: 'HIGH',
            message: 'Velocidad crítica',
            createdAt: '2024-01-01T10:00:00.000Z',
            vehicle: { licensePlate: 'ABC-123' },
          },
        ],
      });

      const store = createTestStore();
      await store.dispatch(fetchAlerts());

      const alert = store.getState().telemetry.alerts[0];
      expect(alert).toMatchObject({
        id: 'alert-1',
        plate: 'ABC-123',
        severity: 'critical',
        message: 'Velocidad crítica',
        acknowledged: false,
      });
    });
  });
});
