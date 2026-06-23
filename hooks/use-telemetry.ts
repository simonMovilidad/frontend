import { useCallback, useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { io } from "socket.io-client";

import { AppDispatch, RootState } from "../store";
import {
  fetchVehicles,
  fetchAlerts,
  updateVehicle,
  addAlerts,
  updateEventsPerMin,
  acknowledgeAlert,
  acknowledgeAllAlerts,
} from "../store/telemetrySlice";

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:3002';

export function useTelemetry(count = 12) {
  const dispatch = useDispatch<AppDispatch>();
  const vehicles = useSelector((state: RootState) => state.telemetry.vehicles);
  const alerts = useSelector((state: RootState) => state.telemetry.alerts);
  const eventsPerMin = useSelector((state: RootState) => state.telemetry.eventsPerMin);
  
  const eventBuf = useRef<number[]>([]);
  const hasFetched = useRef(false);

  useEffect(() => {
    if (!hasFetched.current) {
      hasFetched.current = true;
      dispatch(fetchVehicles());
      dispatch(fetchAlerts());
    }

    const socket = io(`${WS_URL}/events`);

    socket.on("telemetry.update", (payload: any) => {
      // Calculate events per minute
      const now = Date.now();
      eventBuf.current.push(now);
      eventBuf.current = eventBuf.current.filter((t) => now - t < 60_000);
      dispatch(updateEventsPerMin(eventBuf.current.length));

      // Update vehicle in Redux
      dispatch(updateVehicle(payload));
    });

    socket.on("alert.new", (newAlerts: any[]) => {
      dispatch(addAlerts(newAlerts));
    });

    return () => {
      socket.disconnect();
    };
  }, [dispatch]);

  const onAcknowledgeAlert = useCallback((id: string) => {
    dispatch(acknowledgeAlert(id));
  }, [dispatch]);

  const onAcknowledgeAll = useCallback(() => {
    dispatch(acknowledgeAllAlerts());
  }, [dispatch]);

  return { 
    vehicles, 
    alerts, 
    eventsPerMin, 
    acknowledgeAlert: onAcknowledgeAlert, 
    acknowledgeAll: onAcknowledgeAll 
  };
}
