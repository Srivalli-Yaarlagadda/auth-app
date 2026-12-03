import { makeStyles } from '@/theme/makeStyles';
import { ActivityIndicator, Pressable } from 'react-native';
import { Typography } from './Typography';

type Props = {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'danger';
};

const useStyles = makeStyles((c) => ({
  btn: {
    backgroundColor: c.primary,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 8,
  },
  danger: { backgroundColor: '#DC2626' },
  text: { color: '#fff', fontWeight: '600' },
}));

export function AppButton({ title, onPress, loading, disabled, variant = 'primary' }: Props) {
  const styles = useStyles();
  const inactive = loading || disabled;

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      style={({ pressed }) => [
        styles.btn,
        variant === 'danger' && styles.danger,
        (pressed || inactive) && { opacity: 0.6 },
      ]}
    >
      {loading ? <ActivityIndicator color="#fff" /> : <Typography style={styles.text}>{title}</Typography>}
    </Pressable>
  );
}