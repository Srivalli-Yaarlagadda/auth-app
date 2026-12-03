import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

export type User = { id: string; name: string; email: string };
type StoredUser = User & { password: string };

const USERS_KEY = 'users';
const SESSION_KEY = 'session';
const wait = (ms = 600) => new Promise((r) => setTimeout(r, ms)); // fake network delay

async function getUsers(): Promise<StoredUser[]> {
  const raw = await AsyncStorage.getItem(USERS_KEY);
  return raw ? JSON.parse(raw) : [];
}

export async function register(name: string, email: string, password: string): Promise<User> {
  await wait();
  const users = await getUsers();
  const exists = users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase());
  if (exists) throw new Error('An account with this email already exists');

  const newUser: StoredUser = {
    id: Date.now().toString(),
    name: name.trim(),
    email: email.trim(),
    password,
  };
  await AsyncStorage.setItem(USERS_KEY, JSON.stringify([...users, newUser]));

  const { password: _pw, ...user } = newUser;
  await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(user));
  return user;
}

export async function login(email: string, password: string): Promise<User> {
  await wait();
  const users = await getUsers();
  const found = users.find(
    (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password
  );
  if (!found) throw new Error('Invalid email or password');

  const { password: _pw, ...user } = found;
  await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(user));
  return user;
}

export async function forgotPassword(email: string): Promise<void> {
  await wait();
  const users = await getUsers();
  const exists = users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase());
  if (!exists) throw new Error('No account found with this email');
  // Real app: backend sends a reset email here.
}

export async function getSession(): Promise<User | null> {
  const raw = await AsyncStorage.getItem(SESSION_KEY);
  return raw ? JSON.parse(raw) : null;
}

export async function logout(): Promise<void> {
  // Stop scheduled reminders from firing after the user logs out
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
  await AsyncStorage.removeItem(SESSION_KEY);
}

export async function updateProfile(id: string, name: string, email: string): Promise<User> {
  await wait();
  const users = await getUsers();

  const taken = users.some(
    (u) => u.id !== id && u.email.toLowerCase() === email.trim().toLowerCase()
  );
  if (taken) throw new Error('This email is already used by another account');

  const updated = users.map((u) =>
    u.id === id ? { ...u, name: name.trim(), email: email.trim() } : u
  );
  await AsyncStorage.setItem(USERS_KEY, JSON.stringify(updated));

  const current = updated.find((u) => u.id === id)!;
  const { password: _pw, ...user } = current;
  await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(user));
  return user;
}

export async function changePassword(
  id: string,
  currentPassword: string,
  newPassword: string
): Promise<void> {
  await wait();
  const users = await getUsers();
  const found = users.find((u) => u.id === id);

  if (!found) throw new Error('Account not found');
  if (found.password !== currentPassword) throw new Error('Current password is incorrect');
  if (newPassword === currentPassword) throw new Error('New password must be different');

  const updated = users.map((u) => (u.id === id ? { ...u, password: newPassword } : u));
  await AsyncStorage.setItem(USERS_KEY, JSON.stringify(updated));
  // The session stores no password, so the user stays logged in.
}