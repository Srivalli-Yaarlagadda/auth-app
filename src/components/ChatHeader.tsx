import { useTheme } from '@/context/ThemeContext';
import { AGENT } from '@/services/chatTypes';
import { makeStyles } from '@/theme/makeStyles';
import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';
import { Typography } from './Typography';

type Props = { online: boolean; typing: boolean; connecting: boolean };

const useStyles = makeStyles((c) => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: c.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    position: 'absolute',
    right: -1,
    bottom: -1,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: c.surface,
  },
  name: { fontSize: 16, fontWeight: '700' },
  status: { fontSize: 12, fontWeight: '600' },
}));

export function ChatHeader({ online, typing, connecting }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();

  const status = connecting ? 'Connecting…' : typing ? 'typing…' : online ? 'Online' : 'Offline';
  const statusColor = typing ? colors.primary : online && !connecting ? colors.success : colors.textMuted;
  const dotColor = connecting ? colors.placeholder : online ? colors.success : colors.icon;

  return (
    <View style={styles.row}>
      <View>
        <View style={styles.avatar}>
          <Ionicons name="headset" size={20} color="#fff" />
        </View>
        <View style={[styles.dot, { backgroundColor: dotColor }]} />
      </View>
      <View>
        <Typography style={styles.name}>
          {AGENT.name} · {AGENT.role}
        </Typography>
        <Typography variant="caption" style={[styles.status, { color: statusColor }]}>
          {status}
        </Typography>
      </View>
    </View>
  );
}