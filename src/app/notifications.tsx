import { AppButton } from '@/components/AppButton';
import { LoadingScreen } from '@/components/LoadingScreen';
import { Typography } from '@/components/Typography';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useNotificationSettings } from '@/hooks/useNotificationSettings';
import { NotificationSettings, sendTestNotification } from '@/services/notificationService';
import { makeStyles } from '@/theme/makeStyles';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Redirect } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, Platform, Pressable, ScrollView, Switch, View } from 'react-native';

type IconName = keyof typeof Ionicons.glyphMap;

// Quick shortcuts (on the hour). Any other time can be set with the time row.
const PRESET_HOURS = [8, 9, 12, 18, 20];

const formatTime = (h: number, m: number) =>
  `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;

const useStyles = makeStyles((c) => ({
  container: { padding: 20, paddingBottom: 40, backgroundColor: c.background, flexGrow: 1 },
  section: { fontSize: 15, fontWeight: '700', color: c.textMuted, marginTop: 16, marginBottom: 8 },
  card: { backgroundColor: c.surface, borderRadius: 14, borderWidth: 1, borderColor: c.border },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: c.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeWrap: { paddingHorizontal: 14, paddingBottom: 14 },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: c.inputBorder,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: c.inputBg,
    marginBottom: 14,
  },
  timeValue: { flex: 1, fontSize: 18, fontWeight: '700' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: c.chip,
  },
  chipActive: { backgroundColor: c.primary },
  chipText: { fontSize: 13, fontWeight: '600', color: c.chipText },
}));

function SwitchRow({
  icon,
  label,
  description,
  value,
  onChange,
  disabled,
}: {
  icon: IconName;
  label: string;
  description: string;
  value: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  const styles = useStyles();
  const { colors } = useTheme();

  return (
    <View style={[styles.row, disabled && { opacity: 0.5 }]}>
      <View style={styles.rowIcon}>
        <Ionicons name={icon} size={18} color={colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Typography>{label}</Typography>
        <Typography variant="caption">{description}</Typography>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        trackColor={{ false: colors.switchOff, true: colors.switchTrack }}
        thumbColor={value ? colors.primary : '#F9FAFB'}
      />
    </View>
  );
}

export default function NotificationsScreen() {
  const { user } = useAuth();
  const { settings, loading, update } = useNotificationSettings();
  const styles = useStyles();
  const { colors, isDark } = useTheme();
  const [showIOS, setShowIOS] = useState(false);

  if (!user) return <Redirect href="/login" />;
  if (loading) return <LoadingScreen />;

  const change = async (patch: Partial<NotificationSettings>) => {
    const ok = await update(patch);
    if (!ok) {
      Alert.alert(
        'Permission needed',
        'Please allow notifications for this app in your device settings.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open settings', onPress: () => Linking.openSettings() },
        ]
      );
    }
  };

  const pickedDate = new Date();
  pickedDate.setHours(settings.reminderHour, settings.reminderMinute, 0, 0);

  const applyTime = (date?: Date) => {
    if (!date) return;
    change({ reminderHour: date.getHours(), reminderMinute: date.getMinutes() });
  };

  const openTimePicker = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: pickedDate,
        mode: 'time',
        is24Hour: false,
        onChange: (event, date) => {
          if (event.type === 'set') applyTime(date);
        },
      });
    } else {
      setShowIOS((s) => !s);
    }
  };

  const onTest = async () => {
    await sendTestNotification();
    Alert.alert('Sent', 'Notification arrives in 10 seconds. Try pressing Home or locking the screen now.');
  };

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <Typography style={styles.section}>General</Typography>
      <View style={styles.card}>
        <SwitchRow
          icon="notifications-outline"
          label="Enable notifications"
          description="Allow this app to notify you"
          value={settings.enabled}
          onChange={(v) => change({ enabled: v })}
        />
      </View>

      <Typography style={styles.section}>Reminders</Typography>
      <View style={styles.card}>
        <SwitchRow
          icon="alarm-outline"
          label="Daily reminder"
          description="A notification at the same time every day"
          value={settings.dailyReminder}
          onChange={(v) => change({ dailyReminder: v })}
          disabled={!settings.enabled}
        />

        {settings.enabled && settings.dailyReminder && (
          <View style={styles.timeWrap}>
            <Typography variant="caption" style={{ marginBottom: 8 }}>Remind me at</Typography>

            <Pressable
              style={({ pressed }) => [styles.timeRow, pressed && { opacity: 0.7 }]}
              onPress={openTimePicker}
            >
              <Ionicons name="time-outline" size={22} color={colors.primary} />
              <Typography style={styles.timeValue}>
                {formatTime(settings.reminderHour, settings.reminderMinute)}
              </Typography>
              <Typography variant="caption" style={{ color: colors.primary, fontWeight: '600' }}>
                Change
              </Typography>
            </Pressable>

            {Platform.OS === 'ios' && showIOS && (
              <DateTimePicker
                value={pickedDate}
                mode="time"
                display="spinner"
                themeVariant={isDark ? 'dark' : 'light'}
                onChange={(_, date) => applyTime(date)}
              />
            )}

            <Typography variant="caption" style={{ marginBottom: 8 }}>Quick picks</Typography>
            <View style={styles.chips}>
              {PRESET_HOURS.map((h) => {
                const active = settings.reminderHour === h && settings.reminderMinute === 0;
                return (
                  <Pressable
                    key={h}
                    onPress={() => change({ reminderHour: h, reminderMinute: 0 })}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Typography style={[styles.chipText, active && { color: '#fff' }]}>
                      {formatTime(h, 0)}
                    </Typography>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}
      </View>

      <Typography style={styles.section}>Email</Typography>
      <View style={styles.card}>
        <SwitchRow
          icon="mail-outline"
          label="Email updates"
          description="Product news and account activity"
          value={settings.emailUpdates}
          onChange={(v) => change({ emailUpdates: v })}
        />
      </View>

      <View style={{ marginTop: 28 }}>
        <AppButton
          title="Send test notification"
          onPress={onTest}
          disabled={!settings.enabled}
        />
      </View>
    </ScrollView>
  );
}