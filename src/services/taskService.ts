import AsyncStorage from '@react-native-async-storage/async-storage';

export type Priority = 'low' | 'medium' | 'high';
export type ActivityType = 'add' | 'done' | 'undo' | 'edit' | 'delete';

export type Task = {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  done: boolean;
  createdAt: number;
  dueAt: number | null;
};

export type TaskInput = {
  title: string;
  description: string;
  priority: Priority;
  dueAt: number | null;
};

export type Activity = { id: string; type: ActivityType; text: string; time: number };

export type TaskData = { tasks: Task[]; activity: Activity[] };

// One key per user, so every account has its own tasks
const keyFor = (userId: string) => `taskdata:${userId}`;

export async function loadTaskData(userId: string): Promise<TaskData> {
  try {
    const raw = await AsyncStorage.getItem(keyFor(userId));
    if (!raw) return { tasks: [], activity: [] };
    const parsed = JSON.parse(raw);
    const tasks: Task[] = (parsed.tasks ?? []).map((t: Task) => ({
      ...t,
      dueAt: t.dueAt ?? null, // older tasks have no due date
    }));
    return { tasks, activity: parsed.activity ?? [] };
  } catch {
    return { tasks: [], activity: [] };
  }
}

export async function saveTaskData(userId: string, data: TaskData): Promise<void> {
  await AsyncStorage.setItem(keyFor(userId), JSON.stringify(data));
}