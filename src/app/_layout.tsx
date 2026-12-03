import { LockOverlay } from '@/components/LockOverlay';
import { ReminderSync } from '@/components/ReminderSync';
import { AuthProvider } from '@/context/AuthContext';
import { LockProvider } from '@/context/LockContext';
import { TaskProvider } from '@/context/TaskContext';
import { ThemeProvider, useTheme } from '@/context/ThemeContext';
import { ensureChannel } from '@/services/notificationService'; // also registers the notification handler
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';

// Create the high-priority channel at startup, before any reminder is scheduled
ensureChannel();

function RootNavigator() {
  const { colors, isDark } = useTheme();

  const header = {
    headerShown: true,
    headerStyle: { backgroundColor: colors.surface },
    headerTintColor: colors.text,
    headerShadowVisible: false,
  };

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="edit-profile" options={{ ...header, title: 'Edit profile' }} />
        <Stack.Screen name="change-password" options={{ ...header, title: 'Change password' }} />
        <Stack.Screen name="notifications" options={{ ...header, title: 'Notifications' }} />
        <Stack.Screen name="add-task" options={{ ...header, title: 'New task' }} />
        <Stack.Screen name="commute" options={{ ...header, title: 'Go to office' }} />
        <Stack.Screen name="set-office" options={{ ...header, title: 'Office location' }} />
        <Stack.Screen name="security" options={{ ...header, title: 'Security' }} />
        <Stack.Screen name="resume" options={{ ...header, title: 'Resume builder' }} />
        <Stack.Screen name="support-chat" options={{ ...header, title: 'Live support' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <LockProvider>
          <ReminderSync />
          <TaskProvider>
            <View style={{ flex: 1 }}>
              <RootNavigator />
              <LockOverlay />
            </View>
          </TaskProvider>
        </LockProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}