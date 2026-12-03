import { Typography } from '@/components/Typography';
import { useAuth } from '@/context/AuthContext';
import { useLock } from '@/context/LockContext';
import { useTheme } from '@/context/ThemeContext';
import { TIMEOUT_OPTIONS } from '@/services/biometricService';
import { makeStyles } from '@/theme/makeStyles';
import { Ionicons } from '@expo/vector-icons';
import { Redirect } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, Switch, View } from 'react-native';

const useStyles = makeStyles((c) => ({
  screen: { flex: 1, backgroundColor: c.background, padding: 20 },
  card: {
    backgroundColor: c.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: c.border,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: c.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: { fontSize: 15, fontWeight: '700', color: c.textMuted, marginTop: 24, marginBottom: 8 },
  divider: { height: 1, backgroundColor: c.border, marginLeft: 16 },
  option: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  hint: { marginTop: 8, paddingHorizontal: 4 },
}));

export default function SecurityScreen() {
  const { user } = useAuth();
  const { enabled, setEnabled, timeoutMs, setTimeoutMs } = useLock();
  const styles = useStyles();
  const { colors } = useTheme();
  const [busy, setBusy] = useState(false);

  if (!user) return <Redirect href="/login" />;

  const onToggle = async (on: boolean) => {
    setBusy(true);
    const result = await setEnabled(on);
    setBusy(false);

    if (result === 'unavailable') {
      Alert.alert(
        'Set up a screen lock first',
        'Add a fingerprint, face or PIN in your phone settings, then try again.'
      );
    } else if (result === 'failed') {
      Alert.alert('Not confirmed', 'App lock was not changed.');
    }
  };

  return (
    <View style={styles.screen}>
      <View style={styles.card}>
        <View style={styles.row}>
          <View style={styles.icon}>
            <Ionicons name="finger-print" size={22} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Typography style={{ fontWeight: '700' }}>App lock</Typography>
            <Typography variant="caption">
              Ask for fingerprint, face or PIN when the app opens or returns from the background.
            </Typography>
          </View>
          <Switch
            value={enabled}
            onValueChange={onToggle}
            disabled={busy}
            trackColor={{ true: colors.primary }}
          />
        </View>
      </View> 

      <Typography style={styles.section}>Auto-lock</Typography>
      <View style={[styles.card, !enabled && { opacity: 0.5 }]}>
        {TIMEOUT_OPTIONS.map((o, i) => {
          const selected = timeoutMs === o.ms;
          return (
            <View key={o.ms}>
              {i > 0 && <View style={styles.divider} />}
              <Pressable
                disabled={!enabled}
                onPress={() => setTimeoutMs(o.ms)}
                style={({ pressed }) => [styles.option, pressed && { opacity: 0.6 }]}
              >
                <Typography style={selected ? { fontWeight: '700', color: colors.primary } : undefined}>
                  {o.label}
                </Typography>
                {selected && <Ionicons name="checkmark-circle" size={22} color={colors.primary} />}
              </Pressable>
            </View>
          );
        })}
      </View>
      <Typography variant="caption" style={styles.hint}>
        {enabled
          ? 'How long the app can stay in the background before it asks you to unlock again.'
          : 'Turn on App lock to change the auto-lock time.'}
      </Typography>
    </View>
  );
}