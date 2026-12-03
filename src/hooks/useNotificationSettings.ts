import { useAuth } from '@/context/AuthContext';
import {
  applyReminder,
  DEFAULT_SETTINGS,
  getSettings,
  NotificationSettings,
  requestPermission,
  saveSettings,
} from '@/services/notificationService';
import { useCallback, useEffect, useState } from 'react';

export function useNotificationSettings() {
  const { user } = useAuth();
  const [settings, setSettings] = useState<NotificationSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  // Load this user's saved settings
  useEffect(() => {
    if (!user) return;
    getSettings(user.id).then((s) => {
      setSettings(s);
      setLoading(false);
    });
  }, [user?.id]);

  // Returns false if the user denied the system permission
  const update = useCallback(
    async (patch: Partial<NotificationSettings>): Promise<boolean> => {
      if (!user) return false;

      if (patch.enabled) {
        const granted = await requestPermission();
        if (!granted) return false;
      }

      const next = { ...settings, ...patch };
      if (!next.enabled) next.dailyReminder = false; // master switch off turns reminder off

      await applyReminder(next);
      await saveSettings(user.id, next);
      setSettings(next);
      return true;
    },
    [user, settings]
  );

  return { settings, loading, update };
}