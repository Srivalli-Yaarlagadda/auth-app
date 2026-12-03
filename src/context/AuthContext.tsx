import type { User } from '@/services/authService';
import * as auth from '@/services/authService';
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
} from 'react';

type State = { user: User | null; isLoading: boolean };

type Action =
  | { type: 'RESTORE'; user: User | null }
  | { type: 'SIGN_IN'; user: User }
  | { type: 'UPDATE_USER'; user: User }
  | { type: 'SIGN_OUT' };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'RESTORE':
      return { user: action.user, isLoading: false };
    case 'SIGN_IN':
      return { user: action.user, isLoading: false };
    case 'UPDATE_USER':
      return { ...state, user: action.user };
    case 'SIGN_OUT':
      return { user: null, isLoading: false };
    default:
      return state;
  }
}

type AuthContextType = State & {
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updateProfile: (name: string, email: string) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
};

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, { user: null, isLoading: true });

  // On app start: check for a saved session
  useEffect(() => {
    auth.getSession().then((user) => dispatch({ type: 'RESTORE', user }));
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const user = await auth.login(email, password);
    dispatch({ type: 'SIGN_IN', user });
  }, []);

  const signUp = useCallback(async (name: string, email: string, password: string) => {
    const user = await auth.register(name, email, password);
    dispatch({ type: 'SIGN_IN', user });
  }, []);

  const signOut = useCallback(async () => {
    await auth.logout();
    dispatch({ type: 'SIGN_OUT' });
  }, []);

  const resetPassword = useCallback((email: string) => auth.forgotPassword(email), []);

  const updateProfile = useCallback(
    async (name: string, email: string) => {
      if (!state.user) return;
      const user = await auth.updateProfile(state.user.id, name, email);
      dispatch({ type: 'UPDATE_USER', user });
    },
    [state.user]
  );

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      if (!state.user) return;
      await auth.changePassword(state.user.id, currentPassword, newPassword);
    },
    [state.user]
  );

  const value = useMemo(
    () => ({ ...state, signIn, signUp, signOut, resetPassword, updateProfile, changePassword }),
    [state, signIn, signUp, signOut, resetPassword, updateProfile, changePassword]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}