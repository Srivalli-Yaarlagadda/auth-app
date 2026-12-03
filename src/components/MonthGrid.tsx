import { useTheme } from '@/context/ThemeContext';
import type { Task } from '@/services/taskService';
import { makeStyles } from '@/theme/makeStyles';
import { dayKey, dayTimestamp, monthWeeks, WEEKDAYS } from '@/utils/calendar';
import { memo } from 'react';
import { Pressable, View } from 'react-native';
import { Typography } from './Typography';

type Props = {
  year: number;
  month: number; // 0-11
  selected: number; // timestamp of the selected day
  today: number; // timestamp of today
  byDay: Map<string, Task[]>;
  now: number;
  cellSize: number;
  onSelect: (dayTs: number) => void;
};

const useStyles = makeStyles((c) => ({
  row: { flexDirection: 'row' },
  weekday: { alignItems: 'center', paddingVertical: 6 },
  weekdayText: { fontWeight: '600' },
  cell: { alignItems: 'center', justifyContent: 'center' },
  circle: { alignItems: 'center', justifyContent: 'center' },
  circleToday: { borderWidth: 1.5, borderColor: c.primary },
  circleSelected: { backgroundColor: c.primary, borderWidth: 0 },
  dayText: { fontSize: 15, fontWeight: '600' },
  dayTextSelected: { color: '#fff' },
  dotSlot: { height: 8, marginTop: 3, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 6, height: 6, borderRadius: 3 },
}));

function MonthGridBase({ year, month, selected, today, byDay, now, cellSize, onSelect }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();

  const weeks = monthWeeks(year, month);
  const selectedKey = dayKey(selected);
  const todayKey = dayKey(today);
  const circle = Math.min(38, cellSize - 12);

  // One dot per day, showing the most urgent status:
  // overdue (red) > pending (amber) > all done (green)
  const dotColorFor = (tasks: Task[]): string | null => {
    if (tasks.length === 0) return null;
    const pending = tasks.filter((t) => !t.done);
    if (pending.length === 0) return colors.success;
    if (pending.some((t) => t.dueAt != null && t.dueAt < now)) return colors.danger;
    return colors.warning;
  };

  return (
    <View>
      <View style={styles.row}>
        {WEEKDAYS.map((w, i) => (
          <View key={i} style={[styles.weekday, { width: cellSize }]}>
            <Typography variant="caption" style={styles.weekdayText}>{w}</Typography>
          </View>
        ))}
      </View>

      {weeks.map((week, wi) => (
        <View key={wi} style={styles.row}>
          {week.map((day, di) => {
            if (day == null) {
              return <View key={di} style={{ width: cellSize, height: cellSize }} />;
            }

            const ts = dayTimestamp(year, month, day);
            const key = dayKey(ts);
            const isSelected = key === selectedKey;
            const isToday = key === todayKey;
            const dotColor = dotColorFor(byDay.get(key) ?? []);

            return (
              <Pressable
                key={di}
                onPress={() => onSelect(ts)}
                style={[styles.cell, { width: cellSize, height: cellSize }]}
              >
                <View
                  style={[
                    styles.circle,
                    { width: circle, height: circle, borderRadius: circle / 2 },
                    isToday && styles.circleToday,
                    isSelected && styles.circleSelected,
                  ]}
                >
                  <Typography style={[styles.dayText, isSelected && styles.dayTextSelected]}>
                    {day}
                  </Typography>
                </View>

                <View style={styles.dotSlot}>
                  {dotColor && <View style={[styles.dot, { backgroundColor: dotColor }]} />}
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

export const MonthGrid = memo(MonthGridBase);