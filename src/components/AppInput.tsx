import { useTheme } from '@/context/ThemeContext';
import { makeStyles } from '@/theme/makeStyles';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, TextInput, TextInputProps, View } from 'react-native';
import { Typography } from './Typography';

type Props = TextInputProps & { label: string; error?: string };

const useStyles = makeStyles((c) => ({
  wrap: { marginBottom: 16 },
  label: { marginBottom: 6, fontWeight: '600' },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: c.inputBorder,
    borderRadius: 10,
    paddingHorizontal: 12,
    backgroundColor: c.inputBg,
  },
  fieldError: { borderColor: c.danger },
  input: { flex: 1, paddingVertical: 12, fontSize: 16, color: c.text },
  error: { color: c.danger, marginTop: 4 },
}));

export function AppInput({ label, error, secureTextEntry, ...rest }: Props) {
  const [hidden, setHidden] = useState(!!secureTextEntry);
  const styles = useStyles();
  const { colors } = useTheme();

  return (
    <View style={styles.wrap}>
      <Typography variant="caption" style={styles.label}>{label}</Typography>
      <View style={[styles.field, !!error && styles.fieldError]}>
        <TextInput
          style={styles.input}
          placeholderTextColor={colors.placeholder}
          autoCapitalize="none"
          secureTextEntry={hidden}
          {...rest}
        />
        {secureTextEntry && (
          <Pressable onPress={() => setHidden((h) => !h)} hitSlop={10}>
            <Ionicons
              name={hidden ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={colors.textMuted}
            />
          </Pressable>
        )}
      </View>
      {!!error && <Typography variant="caption" style={styles.error}>{error}</Typography>}
    </View>
  );
}