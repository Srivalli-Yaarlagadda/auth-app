import { useTheme } from '@/context/ThemeContext';
import { makeStyles } from '@/theme/makeStyles';
import type { DayBar } from '@/utils/dashboardStats';
import { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import { Typography } from './Typography';

const BAR_AREA = 120;
const COUNT_ROW = 16;
const COL_PADDING = 6;
const GRID_TOP = COL_PADDING + COUNT_ROW; // where the bars area starts

const useStyles = makeStyles((c) => ({
  wrap: { position: 'relative' },
  gridLine: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: c.border, opacity: 0.6 },
  cols: { flexDirection: 'row' },
  col: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: COL_PADDING,
    marginHorizontal: 1,
    borderRadius: 12,
  },
  colToday: { backgroundColor: c.primarySoft },
  count: { fontSize: 11, height: COUNT_ROW, fontWeight: '700' },
  barArea: { height: BAR_AREA, justifyContent: 'flex-end', alignItems: 'center' },
  stack: { width: 22, borderRadius: 8, overflow: 'hidden' },
  emptyBar: { width: 22, height: 4, borderRadius: 2, backgroundColor: c.border },
  day: { marginTop: 8, fontWeight: '700' },
  date: { fontSize: 11 },
}));

type Props = {
  bars: DayBar[];
  replayKey: string; // change this to replay the grow-in animation
};

export function WeekChart({ bars, replayKey }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration: 650,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [replayKey, progress]);

  const max = Math.max(...bars.map((b) => b.total), 1);

  const grow = (count: number) =>
    progress.interpolate({
      inputRange: [0, 1],
      outputRange: [0, count > 0 ? Math.max(4, (count / max) * BAR_AREA) : 0],
    });

  return (
    <View style={styles.wrap}>
      {/* Faint gridlines behind the bars */}
      {[0, 1, 2, 3].map((i) => (
        <View key={i} style={[styles.gridLine, { top: GRID_TOP + (i * BAR_AREA) / 3 }]} />
      ))}

      <View style={styles.cols}>
        {bars.map((b) => {
          const todayText = b.isToday ? { color: colors.primary } : undefined;
          return (
            <View key={b.key} style={[styles.col, b.isToday && styles.colToday]}>
              <Typography variant="caption" style={[styles.count, todayText]}>
                {b.total > 0 ? b.total : ''}
              </Typography>

              <View style={styles.barArea}>
                {b.total === 0 ? (
                  <View style={styles.emptyBar} />
                ) : (
                  <View style={styles.stack}>
                    {b.pending > 0 && (
                      <Animated.View style={{ height: grow(b.pending), backgroundColor: colors.primary }} />
                    )}
                    {b.done > 0 && (
                      <Animated.View style={{ height: grow(b.done), backgroundColor: colors.success }} />
                    )}
                  </View>
                )}
              </View>

              <Typography variant="caption" style={[styles.day, todayText]}>{b.label}</Typography>
              <Typography variant="caption" style={[styles.date, todayText]}>{b.date}</Typography>
            </View>
          );
        })}
      </View>
    </View>
  );
}