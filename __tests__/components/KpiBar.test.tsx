import { render, screen } from '@testing-library/react';
import { KpiBar } from '@/components/fleet/KpiBar';
import { FleetAlert, Vehicle } from '@/interfaces/telemetry.interfaces';

const vehicles: Vehicle[] = [
  {
    id: 'v1',
    plate: 'ABC-123',
    driver: 'Juan',
    status: 'en_ruta',
    speed: 80,
    fuel: 60,
    lat: 0,
    lng: 0,
    heading: 0,
    zone: 'Norte',
    lastUpdate: Date.now(),
  },
  {
    id: 'v2',
    plate: 'XYZ-999',
    driver: 'Ana',
    status: 'detenido',
    speed: 0,
    fuel: 20,
    lat: 0,
    lng: 0,
    heading: 0,
    zone: 'Sur',
    lastUpdate: Date.now(),
  },
  {
    id: 'v3',
    plate: 'ALERT-1',
    driver: 'Luis',
    status: 'alerta',
    speed: 10,
    fuel: 90,
    lat: 0,
    lng: 0,
    heading: 0,
    zone: 'Centro',
    lastUpdate: Date.now(),
  },
];

const alerts: FleetAlert[] = [
  {
    id: 'a1',
    vehicleId: 'v1',
    plate: 'ABC-123',
    type: 'OVERSPEED',
    severity: 'critical',
    message: 'Crítica reciente',
    timestamp: Date.now() - 10_000,
  },
  {
    id: 'a2',
    vehicleId: 'v2',
    plate: 'XYZ-999',
    type: 'LOW_FUEL',
    severity: 'warning',
    message: 'Combustible bajo',
    timestamp: Date.now() - 120_000,
  },
];

describe('KpiBar', () => {
  it('should render fleet KPIs from live data', () => {
    render(<KpiBar vehicles={vehicles} alerts={alerts} eventsPerMin={17} />);

    expect(screen.getByText('Flota total')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('1 en ruta')).toBeInTheDocument();
    expect(screen.getByText('En alerta')).toBeInTheDocument();
    expect(screen.getByText('30 km/h')).toBeInTheDocument();
    expect(screen.getByText('57%')).toBeInTheDocument();
    expect(screen.getByText('17')).toBeInTheDocument();
    expect(screen.getByText('Críticas / 1min')).toBeInTheDocument();
    expect(screen.getByText('telemetría')).toBeInTheDocument();
  });

  it('should show zero averages when fleet is empty', () => {
    render(<KpiBar vehicles={[]} alerts={[]} eventsPerMin={0} />);

    expect(screen.getByText('0 km/h')).toBeInTheDocument();
    expect(screen.getByText('0%')).toBeInTheDocument();
  });
});
