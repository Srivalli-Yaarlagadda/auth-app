import { useTheme } from '@/context/ThemeContext';
import { makeStyles } from '@/theme/makeStyles';
import { formatDue } from '@/utils/time';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { Typography } from './Typography';

type Props = {
  value: number | null;
  onChange: (ts: number | null) => void;
};

const useStyles = makeStyles((c) => ({
  wrap: { marginBottom: 16 },
  label: { marginBottom: 6, fontWeight: '600' },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: c.inputBorder,
    borderRadius: 10,
    paddingHorizontal: 12,
    backgroundColor: c.inputBg,
  },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 },
}));

export function DueDatePicker({ value, onChange }: Props) {
  const [showIOS, setShowIOS] = useState(false);
  const styles = useStyles();
  const { colors, isDark } = useTheme();

  const openAndroid = () => {
    DateTimePickerAndroid.open({
      value: new Date(value ?? Date.now()),
      mode: 'date',
      minimumDate: new Date(),
      onChange: (event, date) => {
        if (event.type !== 'set' || !date) return;
        // Step 2: pick the time for the chosen date
        DateTimePickerAndroid.open({
          value: date,
          mode: 'time',
          is24Hour: false,
          onChange: (timeEvent, time) => {
            if (timeEvent.type !== 'set' || !time) return;                                                                                                            
            const result = new Date(date);
            result.setHours(time.getHours(), time.getMinutes(), 0, 0);
            onChange(result.getTime());
          },
        });
      },
    });
  };

  const open = () => {
    if (Platform.OS === 'android') {
      openAndroid();
      return;
    }
    if (value == null) onChange(Date.now() + 60 * 60 * 1000); // default: 1 hour from now
    setShowIOS((s) => !s);
  };

  return (
    <View style={styles.wrap}>
      <Typography variant="caption" style={styles.label}>Due date (optional)</Typography>

      <View style={styles.field}>
        <Pressable style={styles.main} onPress={open}>
          <Ionicons name="calendar-outline" size={20} color={colors.primary} />
          <Typography style={{ flex: 1, color: value ? colors.text : colors.placeholder }}>
            {value ? formatDue(value) : 'No due date'}
          </Typography>
        </Pressable>

        {value != null && (
          <Pressable
            onPress={() => {
              onChange(null);
              setShowIOS(false);
            }}
            hitSlop={10}
          >
            <Ionicons name="close-circle" size={20} color={colors.icon} />
          </Pressable>
        )}
      </View>

      {Platform.OS === 'ios' && showIOS && (
        <DateTimePicker
          value={new Date(value ?? Date.now())}
          mode="datetime"
          display="spinner"
          themeVariant={isDark ? 'dark' : 'light'}
          minimumDate={new Date()}
          onChange={(_, date) => date && onChange(date.getTime())}
        />
      )}
    </View>
  );
}