import {
    ensureLocationPermission,
    fetchRoute,
    getCurrentFix,
    MAX_ACCURACY_M,
    PermissionState,
    Place,
    RouteInfo,
} from '@/services/locationService';
import { Coord, distanceBetween } from '@/utils/geo';
import * as Location from 'expo-location';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

const messageFor = (e: unknown) =>
  (e as Error)?.message === 'LOCATION_OFF'
    ? 'Location is switched off. Turn on GPS on your device.'
    : 'Could not get your location. Check GPS and try again.';

export function useCommute(office: Place | null) {
  const [permission, setPermission] = useState<PermissionState | 'checking'>('checking');
  const [current, setCurrent] = useState<Coord | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [route, setRoute] = useState<RouteInfo | null>(null);
  const [routing, setRouting] = useState(false);
  const [attempt, setAttempt] = useState(0); // bump to restart tracking

  const lastRouteFrom = useRef<Coord | null>(null);
  const lastOfficeKey = useRef('');
  const requestId = useRef(0);

  // Track the position only while this screen is focused
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      let sub: Location.LocationSubscription | null = null;

      (async () => {
        const state = await ensureLocationPermission();
        if (cancelled) return;
        setPermission(state);
        if (state !== 'granted') return;

        setLocating(true);
        setLocationError(null);
        try {
          const fix = await getCurrentFix();
          if (!cancelled) {
            setCurrent({ latitude: fix.latitude, longitude: fix.longitude });
            setAccuracy(fix.accuracy);
          }
        } catch (e) {
          if (!cancelled) setLocationError(messageFor(e));
        } finally {
          if (!cancelled) setLocating(false);
        }

        try {
          const s = await Location.watchPositionAsync(
            { accuracy: Location.Accuracy.High, distanceInterval: 20, timeInterval: 5000 },
            (pos) => {
              // Ignore coarse network guesses, they can be tens of km off
              if (pos.coords.accuracy != null && pos.coords.accuracy > MAX_ACCURACY_M) return;
              setCurrent({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
              setAccuracy(pos.coords.accuracy ?? null);
            }
          );
          if (cancelled) s.remove();
          else sub = s;
        } catch {
          // live tracking is optional
        }
      })();

      return () => {
        cancelled = true;
        sub?.remove();
      };
    }, [attempt])
  );

  // Re-fetch the route only when the office changes or you have moved 150 m or more
  const loadRoute = useCallback(async () => {
    if (!office || !current) return;
    const key = `${office.latitude},${office.longitude}`;
    const moved = lastRouteFrom.current ? distanceBetween(lastRouteFrom.current, current) : Infinity;
    if (key === lastOfficeKey.current && moved < 150) return;

    lastOfficeKey.current = key;
    lastRouteFrom.current = current;
    const id = ++requestId.current;
    setRouting(true);
    const result = await fetchRoute(current, office);
    if (id === requestId.current) {
      setRoute(result);
      setRouting(false);
    }
  }, [office, current]);

  useEffect(() => {
    loadRoute();
  }, [loadRoute]);

  useEffect(() => {
    if (!office) {
      setRoute(null);
      lastOfficeKey.current = '';
      lastRouteFrom.current = null;
    }
  }, [office]);

  const straight = useMemo(
    () => (office && current ? distanceBetween(current, office) : null),
    [office, current]
  );

  // Manual refresh: new position + new route
  const refresh = useCallback(async () => {
    if (permission !== 'granted') return;
    setLocating(true);
    setLocationError(null);
    try {
      const fix = await getCurrentFix();
      lastRouteFrom.current = null; // forces a new route
      setCurrent({ latitude: fix.latitude, longitude: fix.longitude });
      setAccuracy(fix.accuracy);
    } catch (e) {
      setLocationError(messageFor(e));
    } finally {
      setLocating(false);
    }
  }, [permission]);

  // Re-check permission and restart tracking
  const retry = useCallback(() => setAttempt((a) => a + 1), []);

  return {
    permission,
    current,
    accuracy,
    locating,
    locationError,
    route,
    routing,
    straight,
    refresh,
    retry,
  };
}