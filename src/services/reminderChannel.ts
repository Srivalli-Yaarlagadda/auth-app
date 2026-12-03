import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// New id on purpose: Android never lets an app raise the importance of an
// existing channel, so the old one can't be fixed in place.
export const REMINDER_CHANNEL_ID = 'reminders-v2';

export async function ensureReminderChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
    name: 'Task reminders',
    importance: Notifications.AndroidImportance.MAX, // heads-up pop-up with sound
    vibrationPattern: [0, 250, 250, 250],
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    sound: 'default',
    enableLights: true,
    bypassDnd: false,
  });
}