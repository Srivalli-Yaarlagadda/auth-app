import { Coord, distanceBetween } from '@/utils/geo';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { Linking, Platform } from 'react-native';

export type Place = Coord & { name: string; address: string };
export type Fix = Coord & { accuracy: number | null };
export type RouteInfo = {
  coords: Coord[];
  distanceM: number;
  durationS: number;
  estimated: boolean; // true = straight-line fallback, not a real road route
};
export type PermissionState = 'granted' | 'denied' | 'blocked';

// Positions less accurate than this (metres) are treated as unreliable
export const MAX_ACCURACY_M = 500;

// ---------- saved office (one per user) ----------
const keyFor = (userId: string) => `office:${userId}`;

export async function getOffice(userId: string): Promise<Place | null> {
  try {
    const raw = await AsyncStorage.getItem(keyFor(userId));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export const saveOffice = (userId: string, place: Place) =>
  AsyncStorage.setItem(keyFor(userId), JSON.stringify(place));

export const removeOffice = (userId: string) => AsyncStorage.removeItem(keyFor(userId));

// ---------- permission + current position ----------
export async function ensureLocationPermission(): Promise<PermissionState> {
  const current = await Location.getForegroundPermissionsAsync();
  if (current.granted) return 'granted';
  if (!current.canAskAgain) return 'blocked';

  const result = await Location.requestForegroundPermissionsAsync();
  if (result.granted) return 'granted';
  return result.canAskAgain ? 'denied' : 'blocked';
}

function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), ms);
    promise.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      (e) => {
        clearTimeout(timer);
        reject(e);
      }
    );
  });
}

const toFix = (pos: Location.LocationObject): Fix => ({
  latitude: pos.coords.latitude,
  longitude: pos.coords.longitude,
  accuracy: pos.coords.accuracy ?? null,
});

// Throws 'LOCATION_OFF' if GPS / location services are switched off
export async function getCurrentFix(): Promise<Fix> {
  const enabled = await Location.hasServicesEnabledAsync();
  if (!enabled) throw new Error('LOCATION_OFF');

  try {
    const pos = await withTimeout(
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
      20000,
      'TIMEOUT'
    );
    return toFix(pos);
  } catch (e) {
    // Only accept a last-known position if it is recent and accurate
    const last = await Location.getLastKnownPositionAsync({
      maxAge: 60000, // 1 minute
      requiredAccuracy: 200, // metres
    });
    if (last) return toFix(last);
    throw e;
  }
}

// Plain coordinate version (used by the Set office screen)
export async function getCurrentCoord(): Promise<Coord> {
  const { latitude, longitude } = await getCurrentFix();
  return { latitude, longitude };
}

// ---------- address search / readable address ----------
export async function searchAddress(query: string): Promise<Coord | null> {
  const results = await Location.geocodeAsync(query.trim());
  if (!results.length) return null;
  return { latitude: results[0].latitude, longitude: results[0].longitude };
}

export async function describeCoord(c: Coord): Promise<string> {
  try {
    const [p] = await Location.reverseGeocodeAsync(c);
    if (p) {
      const parts = [p.name, p.street, p.district, p.city, p.region].filter(
        (x): x is string => !!x
      );
      const unique = parts.filter((x, i) => parts.indexOf(x) === i);
      if (unique.length) return unique.slice(0, 4).join(', ');
    }
  } catch {
    // ignore, fall back to coordinates
  }
  return `${c.latitude.toFixed(5)}, ${c.longitude.toFixed(5)}`;
}

// ---------- route (free OSRM demo server, no API key) ----------
export async function fetchRoute(from: Coord, to: Coord): Promise<RouteInfo> {
  const url =
    `https://router.project-osrm.org/route/v1/driving/` +
    `${from.longitude},${from.latitude};${to.longitude},${to.latitude}` +
    `?overview=full&geometries=geojson`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);

  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error('ROUTE_HTTP');
    const data = await res.json();
    const route = data?.routes?.[0];
    if (data?.code !== 'Ok' || !route) throw new Error('NO_ROUTE');

    return {
      coords: route.geometry.coordinates.map(([lon, lat]: [number, number]) => ({
        latitude: lat,
        longitude: lon,
      })),
      distanceM: route.distance,
      durationS: route.duration,
      estimated: false,
    };
  } catch {
    // Fallback: straight line, assuming about 25 km/h average
    const straight = distanceBetween(from, to);
    return {
      coords: [from, to],
      distanceM: straight,
      durationS: straight / (25000 / 3600),
      estimated: true,
    };
  } finally {
    clearTimeout(timer);
  }
}

// ---------- turn-by-turn navigation in the phone's maps app ----------
export async function openNavigation(dest: Coord) {
  const { latitude, longitude } = dest;
  const web = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}&travelmode=driving`;
  try {
    if (Platform.OS === 'ios') {
      await Linking.openURL(`http://maps.apple.com/?daddr=${latitude},${longitude}&dirflg=d`);
    } else {
      await Linking.openURL(`google.navigation:q=${latitude},${longitude}&mode=d`);
    }
  } catch {
    await Linking.openURL(web); // no maps app found, open in the browser
  }
}