import { useAuth } from '@/context/AuthContext';
import {
    authenticate,
    DEFAULT_TIMEOUT_MS,
    getLockEnabled,
    getLockTimeout,
    isLockAvailable,
    saveLockEnabled,
    saveLockTimeout,
} from '@/services/biometricService';
import {
    createContext,
    ReactNode,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import { AppState } from 'react-native';

export type ToggleResult = 'ok' | 'unavailable' | 'failed';

type LockValue = {
  ready: boolean;
  enabled: boolean;
  locked: boolean;
  timeoutMs: number;
  unlock: () => Promise<boolean>;
  setEnabled: (on: boolean) => Promise<ToggleResult>;
  setTimeoutMs: (ms: number) => Promise<void>;
};

const LockContext = createContext<LockValue | null>(null);

export function LockProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [ready, setReady] = useState(false);
  const [enabled, setEnabledState] = useState(false);
  const [locked, setLocked] = useState(false);
  const [timeoutMs, setTimeoutState] = useState(DEFAULT_TIMEOUT_MS);

  const busy = useRef(false); // true while a biometric prompt is open
  const backgroundedAt = useRef<number | null>(null);
  const hadUser = useRef(false);
  const timeoutRef = useRef(DEFAULT_TIMEOUT_MS); // latest value for the AppState listener

  // Cold start: begin locked if the lock is on
  useEffect(() => {
    Promise.all([getLockEnabled(), getLockTimeout()]).then(([on, ms]) => {
      timeoutRef.current = ms;
      setTimeoutState(ms);
      setEnabledState(on);
      setLocked(on);
      setReady(true);
    });
  }, []);

  // Lock again after the app stayed in the background for the chosen time
  useEffect(() => {
    if (!enabled) return;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') {
        if (!busy.current) backgroundedAt.current = Date.now();
      } else if (state === 'active') {
        const since = backgroundedAt.current;
        backgroundedAt.current = null;
        if (since != null && Date.now() - since >= timeoutRef.current) setLocked(true);
      }
    });
    return () => sub.remove();
  }, [enabled]);

  // After a logout, a fresh login should not ask for the fingerprint again
  useEffect(() => {
    if (user) hadUser.current = true;
    else if (hadUser.current) {
      hadUser.current = false;
      setLocked(false);
    }
  }, [user]);

  const unlock = useCallback(async () => {
    if (busy.current) return false;

    // Safety valve: if the phone's screen lock was removed, nothing can be
    // verified, so turn the app lock off instead of locking the user out.
    if (!(await isLockAvailable())) {
      await saveLockEnabled(false);
      setEnabledState(false);
      setLocked(false);
      return true;
    }

    busy.current = true;
    try {
      const ok = await authenticate();
      if (ok) setLocked(false);
      return ok;
    } finally {
      busy.current = false;
    }
  }, []);

  const setEnabled = useCallback(async (on: boolean): Promise<ToggleResult> => {
    if (on && !(await isLockAvailable())) return 'unavailable';

    busy.current = true;
    let ok = false;
    try {
      ok = await authenticate(on ? 'Confirm to turn on app lock' : 'Confirm to turn off app lock');
    } finally {
      busy.current = false;
    }
    if (!ok) return 'failed';

    await saveLockEnabled(on);
    setEnabledState(on);
    setLocked(false);
    return 'ok';
  }, []);

  const setTimeoutMs = useCallback(async (ms: number) => {
    timeoutRef.current = ms;
    setTimeoutState(ms);
    await saveLockTimeout(ms);
  }, []);

  const value = useMemo(
    () => ({ ready, enabled, locked, timeoutMs, unlock, setEnabled, setTimeoutMs }),
    [ready, enabled, locked, timeoutMs, unlock, setEnabled, setTimeoutMs]
  );

  return <LockContext.Provider value={value}>{children}</LockContext.Provider>;
}

export function useLock() {
  const ctx = useContext(LockContext);
  if (!ctx) throw new Error('useLock must be used inside LockProvider');
  return ctx;
}