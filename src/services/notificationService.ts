import type { Task } from '@/services/taskService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

export type NotificationSettings = {
  enabled: boolean;
  dailyReminder: boolean;
  reminderHour: number; // 0-23
  reminderMinute: number; // 0-59
  emailUpdates: boolean; // stored only (mock), a real backend would use it
};

export const DEFAULT_SETTINGS: NotificationSettings = {
  enabled: false,
  dailyReminder: false,
  reminderHour: 9,
  reminderMinute: 0,
  emailUpdates: true,
};

const REMINDER_ID = 'daily-reminder';
const TASK_PREFIX = 'task-';
// New ID on purpose: Android never changes the importance of an existing channel
const CHANNEL_ID = 'reminders-urgent';
const OLD_CHANNEL_IDS = ['default', 'reminders-high'];
const keyFor = (userId: string) => `notification-settings:${userId}`;

// Show the notification as a banner + sound even while the app is open
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

let channelReady = false;

// Android only. MAX importance = heads-up popup with sound, PUBLIC = visible on lock screen.
export async function ensureChannel() {
  if (Platform.OS !== 'android' || channelReady) return;
  try {
    for (const id of OLD_CHANNEL_IDS) {
      await Notifications.deleteNotificationChannelAsync(id).catch(() => {});
    }
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Reminders',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#4F46E5',
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      sound: 'default',
      enableLights: true,
      enableVibrate: true,
      bypassDnd: false,
    });
    channelReady = true;
  } catch (e) {
    console.warn('Notification channel setup failed:', e);
  }
}

// Older saved settings have no reminderMinute; the spread fills it from the defaults (0)
export async function getSettings(userId: string): Promise<NotificationSettings> {
  const raw = await AsyncStorage.getItem(keyFor(userId));
  return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
}

export async function saveSettings(userId: string, settings: NotificationSettings) {
  await AsyncStorage.setItem(keyFor(userId), JSON.stringify(settings));
}

export async function requestPermission(): Promise<boolean> {
  await ensureChannel(); // Android needs a channel before asking (never throws)
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const result = await Notifications.requestPermissionsAsync();
  return result.granted;
}

export async function applyReminder(settings: NotificationSettings) {
  // Same identifier replaces the old schedule, so we never get duplicates
  await Notifications.cancelScheduledNotificationAsync(REMINDER_ID).catch(() => {});

  if (!settings.enabled || !settings.dailyReminder) return;

  await ensureChannel();
  await Notifications.scheduleNotificationAsync({
    identifier: REMINDER_ID,
    content: {
      title: 'Daily reminder',
      body: 'Check your tasks for today.',
      sound: 'default',
      priority: Notifications.AndroidNotificationPriority.MAX,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: settings.reminderHour,
      minute: settings.reminderMinute,
      channelId: CHANNEL_ID,
    },
  });
}

// Reschedules the daily reminder from a user's saved settings.
// Used after login or session restore, because logout cancels all scheduled notifications.
// If the user has no daily reminder (or permission was revoked), it just clears any old one.
export async function restoreDailyReminder(userId: string) {
  try {
    const settings = await getSettings(userId);
    const permission = await Notifications.getPermissionsAsync();
    await applyReminder({ ...settings, enabled: settings.enabled && permission.granted });
  } catch (e) {
    console.warn('Could not restore daily reminder:', e);
  }
}

// Default 10 seconds so you have time to press Home or lock the screen
export async function sendTestNotification(seconds = 10) {
  await ensureChannel();
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Test notification',
      body: 'Notifications are working. 🎉',
      sound: 'default',
      priority: Notifications.AndroidNotificationPriority.MAX,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds,
      channelId: CHANNEL_ID,
    },
  });
}

// Makes the scheduled task reminders match the task list:
// pending tasks with a future due date get a reminder, everything else is cancelled.
export async function syncTaskReminders(tasks: Task[]) {
  try {
    const permission = await Notifications.getPermissionsAsync();
    const now = Date.now();

    const wanted = permission.granted
      ? tasks.filter((t) => !t.done && !!t.dueAt && t.dueAt > now)
      : [];
    const wantedIds = new Set(wanted.map((t) => TASK_PREFIX + t.id));

    // Cancel reminders for tasks that are done, deleted, or no longer have a due date
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    const stale = scheduled.filter(
      (n) => n.identifier.startsWith(TASK_PREFIX) && !wantedIds.has(n.identifier)
    );
    await Promise.all(
      stale.map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier).catch(() => {}))
    );

    if (wanted.length === 0) return;
    await ensureChannel();

    for (const task of wanted) {
      const id = TASK_PREFIX + task.id;
      await Notifications.cancelScheduledNotificationAsync(id).catch(() => {}); // replace old time
      await Notifications.scheduleNotificationAsync({
        identifier: id,
        content: {
          title: `Task due: ${task.title}`,
          body: task.description || 'This task is due now.',
          sound: 'default',
          priority: Notifications.AndroidNotificationPriority.MAX,
          data: { taskId: task.id },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: new Date(task.dueAt as number),
          channelId: CHANNEL_ID,
        },
      });
    }
  } catch (e) {
    console.warn('Could not sync task reminders:', e);
  }
}