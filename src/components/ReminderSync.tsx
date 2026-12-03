import { useAuth } from '@/context/AuthContext';
import { restoreDailyReminder } from '@/services/notificationService';
import { useEffect } from 'react';

export function ReminderSync() {
  const { user } = useAuth();

  // Runs on login, on session restore at app start, and when switching accounts
  useEffect(() => {
    if (!user) return;
    restoreDailyReminder(user.id);
  }, [user?.id]);

  return null;
}