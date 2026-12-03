import { AppButton } from '@/components/AppButton';
import { Typography } from '@/components/Typography';
import { useAuth } from '@/context/AuthContext';
import { useLock } from '@/context/LockContext';
import { useTheme } from '@/context/ThemeContext';
import { makeStyles } from '@/theme/makeStyles';
import { Ionicons } from '@expo/vector-icons';
import { useEffect } from 'react';
import { Modal, View } from 'react-native';

const useStyles = makeStyles((c) => ({
  screen: {
    flex: 1,
    backgroundColor: c.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 12,
  },
  badge: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: c.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  button: { alignSelf: 'stretch', marginTop: 16 },
}));

export function LockOverlay() {
  const { user } = useAuth();
  const { ready, enabled, locked, unlock } = useLock();
  const styles = useStyles();
  const { colors } = useTheme();

  // Cover the screen until we know whether the lock is on
  const show = !ready || (!!user && enabled && locked);

  // Ask for the fingerprint automatically when the lock appears
  useEffect(() => {
    if (ready && show) unlock();
  }, [ready, show, unlock]);

  return (
    <Modal visible={show} animationType="fade" statusBarTranslucent onRequestClose={() => {}}>
      <View style={styles.screen}>
        {ready && (
          <>
            <View style={styles.badge}>
              <Ionicons name="lock-closed" size={36} color={colors.primary} />
            </View>
            <Typography variant="title">App locked</Typography>
            <Typography variant="caption" style={{ textAlign: 'center' }}>
              Use your fingerprint, face or phone PIN to continue.
            </Typography>
            <View style={styles.button}>
              <AppButton title="Unlock" onPress={unlock} />
            </View>
          </>
        )}
      </View>
    </Modal>
  );
}