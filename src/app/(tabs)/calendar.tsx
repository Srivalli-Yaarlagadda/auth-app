import { MonthGrid } from '@/components/MonthGrid';
import { TaskItem } from '@/components/TaskItem';
import { Typography } from '@/components/Typography';
import { useTasks } from '@/context/TaskContext';
import { useTheme } from '@/context/ThemeContext';
import { useNow } from '@/hooks/useNow';
import type { Task } from '@/services/taskService';
import { makeStyles } from '@/theme/makeStyles';
import {
    dayKey,
    dayTimestamp,
    formatDayLong,
    MONTHS,
    shiftMonth,
    startOfDay,
} from '@/utils/calendar';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const useStyles = makeStyles((c) => ({
  safe: { flex: 1, backgroundColor: c.background },
  list: { padding: 20, paddingBottom: 40, flexGrow: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 },
  todayBtn: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: c.primarySoft,
  },
  todayText: { color: c.primary, fontWeight: '700', fontSize: 13 },
  addBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: c.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: c.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.border,
    padding: 12,
    marginBottom: 14,
  },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  navBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: c.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitle: { fontSize: 18, fontWeight: '700' },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 18,
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: c.border,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  pills: { flexDirection: 'row', gap: 8, marginBottom: 6 },
  pill: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
  },
  pillValue: { fontSize: 18, fontWeight: '700' },
  dayHeader: { marginTop: 18, marginBottom: 12 },
  dayTitle: { fontSize: 17, fontWeight: '700' },
  empty: { alignItems: 'center', paddingTop: 30, paddingHorizontal: 30 },
}));

export default function CalendarScreen() {
  const { tasks, toggleTask, deleteTask } = useTasks();
  const router = useRouter();
  const styles = useStyles();
  const { colors } = useTheme();
  const now = useNow();
  const { width } = useWindowDimensions();

  const todayTs = startOfDay(now);
  const cellSize = Math.floor((width - 64) / 7); // screen padding 20 + card padding 12, both sides

  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const [selected, setSelected] = useState(() => startOfDay(Date.now()));

  // Tasks grouped by due day, pending first then by time
  const byDay = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const t of tasks) {
      if (!t.dueAt) continue;
      const key = dayKey(t.dueAt);
      const list = map.get(key);
      if (list) list.push(t);
      else map.set(key, [t]);
    }
    map.forEach((list) =>
      list.sort((a, b) => Number(a.done) - Number(b.done) || (a.dueAt as number) - (b.dueAt as number))
    );
    return map;
  }, [tasks]);

  // Numbers for the month being viewed.
  // pending = tasks not done yet (this drops as you complete tasks)
  const monthStats = useMemo(() => {
    let total = 0;
    let done = 0;
    let overdue = 0;
    for (const t of tasks) {
      if (!t.dueAt) continue;
      const d = new Date(t.dueAt);
      if (d.getFullYear() !== cursor.year || d.getMonth() !== cursor.month) continue;
      total++;
      if (t.done) done++;
      else if (t.dueAt < now) overdue++;
    }
    return { total, done, pending: total - done, overdue };
  }, [tasks, cursor, now]);

  const unscheduled = useMemo(() => tasks.filter((t) => !t.done && !t.dueAt).length, [tasks]);

  const dayTasks = byDay.get(dayKey(selected)) ?? [];
  const dayDone = dayTasks.filter((t) => t.done).length;
  const dayPending = dayTasks.length - dayDone;
  const selectedIsToday = dayKey(selected) === dayKey(todayTs);

  const daySummary =
    dayTasks.length === 0
      ? 'Nothing due'
      : dayPending === 0
      ? `All ${dayTasks.length} done ✓`
      : `${dayPending} pending · ${dayDone} done`;

  const goMonth = (delta: number) => {
    const next = shiftMonth(cursor.year, cursor.month, delta);
    setCursor(next);
    const t = new Date(todayTs);
    const isCurrent = next.year === t.getFullYear() && next.month === t.getMonth();
    setSelected(isCurrent ? todayTs : dayTimestamp(next.year, next.month, 1));
  };

  const goToday = () => {
    const d = new Date(todayTs);
    setCursor({ year: d.getFullYear(), month: d.getMonth() });
    setSelected(todayTs);
  };

  const onEdit = useCallback(
    (id: string) => router.push({ pathname: '/add-task', params: { id } }),
    [router]
  );

  const onDelete = useCallback(
    (id: string) => {
      const task = tasks.find((t) => t.id === id);
      Alert.alert('Delete task', `Delete "${task?.title}"?`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => deleteTask(id) },
      ]);
    },
    [tasks, deleteTask]
  );

  const legend = [
    { label: 'Overdue', color: colors.danger },
    { label: 'Pending', color: colors.warning },
    { label: 'Done', color: colors.success },
  ];

  const Header = (
    <View>
      <View style={styles.titleRow}>
        <Typography variant="title" style={{ flex: 1 }}>Calendar</Typography>
        <Pressable style={styles.todayBtn} onPress={goToday}>
          <Typography style={styles.todayText}>Today</Typography>
        </Pressable>
        <Pressable style={styles.addBtn} onPress={() => router.push('/add-task')}>
          <Ionicons name="add" size={24} color="#fff" />
        </Pressable>
      </View>

      <View style={styles.card}>
        <View style={styles.monthRow}>
          <Pressable style={styles.navBtn} onPress={() => goMonth(-1)} hitSlop={8}>
            <Ionicons name="chevron-back" size={20} color={colors.text} />
          </Pressable>
          <Typography style={styles.monthTitle}>
            {MONTHS[cursor.month]} {cursor.year}
          </Typography>
          <Pressable style={styles.navBtn} onPress={() => goMonth(1)} hitSlop={8}>
            <Ionicons name="chevron-forward" size={20} color={colors.text} />
          </Pressable>
        </View>

        <MonthGrid
          year={cursor.year}
          month={cursor.month}
          selected={selected}
          today={todayTs}
          byDay={byDay}
          now={now}
          cellSize={cellSize}
          onSelect={setSelected}
        />

        <View style={styles.legend}>
          {legend.map((l) => (
            <View key={l.label} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: l.color }]} />
              <Typography variant="caption">{l.label}</Typography>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.pills}>
        <View style={styles.pill}>
          <Typography style={styles.pillValue}>{monthStats.pending}</Typography>
          <Typography variant="caption">Due this month</Typography>
        </View>
        <View style={styles.pill}>
          <Typography style={[styles.pillValue, { color: colors.success }]}>{monthStats.done}</Typography>
          <Typography variant="caption">Done</Typography>
        </View>
        <View style={styles.pill}>
          <Typography
            style={[styles.pillValue, monthStats.overdue > 0 && { color: colors.danger }]}
          >
            {monthStats.overdue}
          </Typography>
          <Typography variant="caption">Overdue</Typography>
        </View>
      </View>

      {monthStats.total > 0 && (
        <Typography variant="caption" style={{ marginTop: 6 }}>
          {monthStats.done} of {monthStats.total} completed this month
        </Typography>
      )}

      {unscheduled > 0 && (
        <Typography variant="caption" style={{ marginTop: 4 }}>
          {unscheduled === 1
            ? '1 pending task without a due date is not shown here.'
            : `${unscheduled} pending tasks without a due date are not shown here.`}
        </Typography>
      )}

      <View style={styles.dayHeader}>
        <Typography style={styles.dayTitle}>
          {selectedIsToday ? 'Today · ' : ''}
          {formatDayLong(selected)}
        </Typography>
        <Typography variant="caption">{daySummary}</Typography>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <FlatList
        data={dayTasks}
        extraData={now}
        keyExtractor={(t) => t.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={Header}
        renderItem={({ item }) => (
          <TaskItem
            task={item}
            now={now}
            onToggle={toggleTask}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="calendar-clear-outline" size={44} color={colors.border} />
            <Typography variant="subtitle" style={{ textAlign: 'center', marginTop: 10 }}>
              No tasks due on this day.
            </Typography>
          </View>
        }
      />
    </SafeAreaView>
  );
}