import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AlertsFeed } from '@/components/fleet/AlertsFeed';
import { FleetAlert } from '@/interfaces/telemetry.interfaces';

const alerts: FleetAlert[] = [
  {
    id: 'a1',
    vehicleId: 'v1',
    plate: 'ABC-123',
    type: 'OVERSPEED',
    severity: 'critical',
    message: 'Velocidad crítica',
    timestamp: Date.now() - 5_000,
  },
  {
    id: 'a2',
    vehicleId: 'v2',
    plate: 'XYZ-999',
    type: 'LOW_FUEL',
    severity: 'warning',
    message: 'Combustible bajo',
    timestamp: Date.now() - 10_000,
    acknowledged: true,
    acknowledgedAt: Date.now() - 2_000,
  },
];

describe('AlertsFeed', () => {
  it('should show only active alerts by default', () => {
    render(
      <AlertsFeed
        alerts={alerts}
        onAcknowledge={jest.fn()}
        onAcknowledgeAll={jest.fn()}
      />,
    );

    expect(screen.getByText('Velocidad crítica')).toBeInTheDocument();
    expect(screen.queryByText('Combustible bajo')).not.toBeInTheDocument();
    expect(screen.getByText('1 sin atender · 2 totales')).toBeInTheDocument();
  });

  it('should filter alerts by selected vehicle', () => {
    render(
      <AlertsFeed
        alerts={alerts}
        selectedVehicleId="v2"
        onAcknowledge={jest.fn()}
        onAcknowledgeAll={jest.fn()}
      />,
    );

    expect(screen.getByText(/Alertas de v2/)).toBeInTheDocument();
    expect(screen.getByText('0 sin atender · 1 totales')).toBeInTheDocument();
  });

  it('should acknowledge a single alert', async () => {
    const user = userEvent.setup();
    const onAcknowledge = jest.fn();

    render(
      <AlertsFeed
        alerts={alerts}
        onAcknowledge={onAcknowledge}
        onAcknowledgeAll={jest.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: /Atender$/i }));
    expect(onAcknowledge).toHaveBeenCalledWith('a1');
  });

  it('should switch to history view', async () => {
    const user = userEvent.setup();

    render(
      <AlertsFeed
        alerts={alerts}
        onAcknowledge={jest.fn()}
        onAcknowledgeAll={jest.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Historial' }));
    expect(screen.getByText('Combustible bajo')).toBeInTheDocument();
    expect(screen.queryByText('Velocidad crítica')).not.toBeInTheDocument();
  });
});
