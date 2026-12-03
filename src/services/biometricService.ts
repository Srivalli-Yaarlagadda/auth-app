import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';

const KEY = 'app_lock_enabled';
const TIMEOUT_KEY = 'app_lock_timeout_ms';

export const DEFAULT_TIMEOUT_MS = 30000;

// Choices shown on the Security screen
export const TIMEOUT_OPTIONS: { ms: number; label: string }[] = [
  { ms: 0, label: 'Immediately' },
  { ms: 30000, label: 'After 30 seconds' },
  { ms: 60000, label: 'After 1 minute' },
  { ms: 300000, label: 'After 5 minutes' },
];

export async function getLockEnabled(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(KEY)) === '1';
  } catch {
    return false;
  }
}

export const saveLockEnabled = (on: boolean) =>
  on ? AsyncStorage.setItem(KEY, '1') : AsyncStorage.removeItem(KEY);

export async function getLockTimeout(): Promise<number> {
  try {
    const raw = await AsyncStorage.getItem(TIMEOUT_KEY);
    if (raw == null) return DEFAULT_TIMEOUT_MS;
    const ms = Number(raw);
    return TIMEOUT_OPTIONS.some((o) => o.ms === ms) ? ms : DEFAULT_TIMEOUT_MS;
  } catch {
    return DEFAULT_TIMEOUT_MS;
  }
}

export const saveLockTimeout = (ms: number) => AsyncStorage.setItem(TIMEOUT_KEY, String(ms));

// True if the phone has a fingerprint, face or PIN/pattern set up
export async function isLockAvailable(): Promise<boolean> {
  try {
    const level = await LocalAuthentication.getEnrolledLevelAsync();
    return level !== LocalAuthentication.SecurityLevel.NONE;
  } catch {
    return false;
  }
}

// Fingerprint/face first, phone PIN or pattern as fallback
export async function authenticate(message = 'Unlock auth-app'): Promise<boolean> {
  try {
    const res = await LocalAuthentication.authenticateAsync({
      promptMessage: message,
      disableDeviceFallback: false,
    });
    return res.success;
  } catch {
    return false;
  }
}