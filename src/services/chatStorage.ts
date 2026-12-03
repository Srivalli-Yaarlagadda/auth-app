import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ChatMessage } from './chatTypes';

const MAX_MESSAGES = 300;
const keyFor = (userId: string) => `chat:${userId}`;

export async function loadMessages(userId: string): Promise<ChatMessage[]> {
  try {
    const raw = await AsyncStorage.getItem(keyFor(userId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveMessages(userId: string, messages: ChatMessage[]) {
  await AsyncStorage.setItem(keyFor(userId), JSON.stringify(messages.slice(-MAX_MESSAGES)));
}

export const clearMessages = (userId: string) => AsyncStorage.removeItem(keyFor(userId));

let counter = 0;
export const newMessageId = () => `${Date.now()}-${counter++}`;