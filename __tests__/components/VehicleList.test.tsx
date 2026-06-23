import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { VehicleList } from '@/components/fleet/VehicleList';
import { Vehicle } from '@/interfaces/telemetry.interfaces';

const vehicles: Vehicle[] = [
  {
    id: 'v1',
    plate: 'ABC-123',
    driver: 'Juan Pérez',
    status: 'en_ruta',
    speed: 60,
    fuel: 80,
    lat: 0,
    lng: 0,
    heading: 0,
    zone: 'Norte',
    lastUpdate: Date.now(),
  },
  {
    id: 'v2',
    plate: 'XYZ-999',
    driver: 'Ana López',
    status: 'detenido',
    speed: 0,
    fuel: 45,
    lat: 0,
    lng: 0,
    heading: 0,
    zone: 'Centro',
    lastUpdate: Date.now(),
  },
];

describe('VehicleList', () => {
  it('should render all vehicles by default', () => {
    render(
      <VehicleList vehicles={vehicles} selectedId={null} onSelect={jest.fn()} />,
    );

    expect(screen.getByText('ABC-123')).toBeInTheDocument();
    expect(screen.getByText('XYZ-999')).toBeInTheDocument();
    expect(screen.getByText('2 de 2 unidades')).toBeInTheDocument();
  });

  it('should filter vehicles by plate, driver or zone', async () => {
    const user = userEvent.setup();

    render(
      <VehicleList vehicles={vehicles} selectedId={null} onSelect={jest.fn()} />,
    );

    const input = screen.getByPlaceholderText('Buscar placa, conductor o zona…');
    await user.type(input, 'ana');

    expect(screen.queryByText('ABC-123')).not.toBeInTheDocument();
    expect(screen.getByText('XYZ-999')).toBeInTheDocument();
    expect(screen.getByText('1 de 2 unidades')).toBeInTheDocument();
  });

  it('should call onSelect when a vehicle row is clicked', async () => {
    const user = userEvent.setup();
    const onSelect = jest.fn();

    render(
      <VehicleList vehicles={vehicles} selectedId={null} onSelect={onSelect} />,
    );

    await user.click(screen.getByText('ABC-123'));
    expect(onSelect).toHaveBeenCalledWith('v1');
  });
});
