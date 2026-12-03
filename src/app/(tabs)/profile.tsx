import { AppButton } from '@/components/AppButton';
import { Avatar } from '@/components/Avatar';
import { Typography } from '@/components/Typography';
import { useAuth } from '@/context/AuthContext';
import { ThemeMode, useTheme } from '@/context/ThemeContext';
import { useAvatar } from '@/hooks/useAvatar';
import { pickFromGallery, takePhoto } from '@/services/avatarService';
import { makeStyles } from '@/theme/makeStyles';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Alert, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type IconName = keyof typeof Ionicons.glyphMap;

const MODES: { key: ThemeMode; label: string; icon: IconName }[] = [
  { key: 'system', label: 'System', icon: 'phone-portrait-outline' },
  { key: 'light', label: 'Light', icon: 'sunny-outline' },
  { key: 'dark', label: 'Dark', icon: 'moon-outline' },
];

const useStyles = makeStyles((c) => ({
  safe: { flex: 1, backgroundColor: c.background },
  container: { padding: 20, paddingBottom: 40 },
  hero: { alignItems: 'center', marginVertical: 20 },
  camera: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: c.primary,
    borderWidth: 2,
    borderColor: c.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
  divider: { height: 1, backgroundColor: c.border, marginLeft: 62 },
  modeRow: { flexDirection: 'row', gap: 6, padding: 6 },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
  },
  modeBtnActive: { backgroundColor: c.primary },
  modeText: { fontSize: 14, fontWeight: '600', color: c.textMuted },
}));

function InfoRow({ icon, label, value }: { icon: IconName; label: string; value?: string }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      <View style={styles.rowIcon}>
        <Ionicons name={icon} size={18} color={colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Typography variant="caption">{label}</Typography>
        <Typography>{value}</Typography>
      </View>
    </View>
  );
}

function MenuRow({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}>
      <View style={styles.rowIcon}>
        <Ionicons name={icon} size={18} color={colors.primary} />
      </View>
      <Typography style={{ flex: 1 }}>{label}</Typography>
      <Ionicons name="chevron-forward" size={18} color={colors.icon} />
    </Pressable>
  );
}

export default function Profile() {
  const { user, signOut } = useAuth();
  const { avatar, setAvatar } = useAvatar();
  const { mode, setMode, colors } = useTheme();
  const router = useRouter();
  const styles = useStyles();

  const confirmLogout = () =>
    Alert.alert('Log out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: signOut },
    ]);

  const choose = async (pick: () => Promise<string | null>) => {
    try {
      const uri = await pick();
      if (uri) await setAvatar(uri);
    } catch (e) {
      if ((e as Error).message === 'PERMISSION_DENIED') {
        Alert.alert('Permission needed', 'Please allow camera access in your device settings.');
      } else {
        Alert.alert('Error', 'Could not get the photo. Please try again.');
      }
    }
  };

  const changePhoto = () => {
    const buttons: any[] = [
      { text: 'Take photo', onPress: () => choose(takePhoto) },
      { text: 'Choose from gallery', onPress: () => choose(pickFromGallery) },
    ];
    if (avatar) {
      buttons.push({ text: 'Remove photo', style: 'destructive', onPress: () => setAvatar(null) });
    }
    buttons.push({ text: 'Cancel', style: 'cancel' });
    Alert.alert('Profile photo', undefined, buttons);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Pressable onPress={changePhoto}>
            <Avatar name={user?.name} uri={avatar} size={96} />
            <View style={styles.camera}>
              <Ionicons name="camera" size={16} color="#fff" />
            </View>
          </Pressable>
          <Typography variant="title" style={{ marginTop: 14 }}>{user?.name}</Typography>
          <Typography variant="subtitle">{user?.email}</Typography>
        </View>

        <Typography style={styles.section}>Account</Typography>
        <View style={styles.card}>
          <InfoRow icon="person-outline" label="Full name" value={user?.name} />
          <View style={styles.divider} />
          <InfoRow icon="mail-outline" label="Email" value={user?.email} />
        </View>

        <Typography style={styles.section}>Appearance</Typography>
        <View style={[styles.card, styles.modeRow]}>
          {MODES.map((m) => {
            const active = mode === m.key;
            return (
              <Pressable
                key={m.key}
                onPress={() => setMode(m.key)}
                style={[styles.modeBtn, active && styles.modeBtnActive]}
              >
                <Ionicons name={m.icon} size={18} color={active ? '#fff' : colors.textMuted} />
                <Typography style={[styles.modeText, active && { color: '#fff' }]}>{m.label}</Typography>
              </Pressable>
            );
          })}
        </View>

        <Typography style={styles.section}>Settings</Typography>
        <View style={styles.card}>
          <MenuRow icon="create-outline" label="Edit profile" onPress={() => router.push('/edit-profile')} />
          <View style={styles.divider} />
          <MenuRow icon="lock-closed-outline" label="Change password" onPress={() => router.push('/change-password')} />
          <View style={styles.divider} />
          <MenuRow icon="notifications-outline" label="Notifications" onPress={() => router.push('/notifications')} />
          <View style={styles.divider} />
          <MenuRow icon="finger-print-outline" label="Security" onPress={() => router.push('/security')} />
          <View style={styles.divider} />
          <MenuRow icon="document-text-outline" label="Resume builder" onPress={() => router.push('/resume')} />
        </View>

        <View style={{ marginTop: 28 }}>
          <AppButton title="Log out" variant="danger" onPress={confirmLogout} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}