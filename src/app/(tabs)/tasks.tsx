import { LoadingScreen } from '@/components/LoadingScreen';
import { TaskItem } from '@/components/TaskItem';
import { Typography } from '@/components/Typography';
import { useTasks } from '@/context/TaskContext';
import { useTheme } from '@/context/ThemeContext';
import { useNow } from '@/hooks/useNow';
import { Priority } from '@/services/taskService';
import { makeStyles } from '@/theme/makeStyles';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type Filter = 'all' | 'pending' | 'overdue' | 'done';
type SortKey = 'smart' | 'due' | 'priority' | 'az' | 'newest';

const SORTS: { key: SortKey; label: string }[] = [
  { key: 'smart', label: 'Smart' },
  { key: 'due', label: 'Due date' },
  { key: 'priority', label: 'Priority' },
  { key: 'az', label: 'A–Z' },
  { key: 'newest', label: 'Newest' },
];

const PRIORITY_ORDER: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

const useStyles = makeStyles((c) => ({
  safe: { flex: 1, backgroundColor: c.background },
  header: { paddingHorizontal: 20, paddingTop: 12 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  clear: { color: c.danger, fontWeight: '600' },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    marginTop: 16,
  },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: 15, color: c.text },
  chipsScroll: { flexGrow: 0, marginTop: 14 },
  sortScroll: { flexGrow: 0, marginTop: 10, marginBottom: 6 },
  chips: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  chip: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20, backgroundColor: c.chip },
  chipActive: { backgroundColor: c.primary },
  chipDanger: { backgroundColor: c.danger + '22' },
  chipText: { fontSize: 13, fontWeight: '600', color: c.chipText },
  sortLabel: { fontSize: 13, fontWeight: '600', color: c.textMuted, marginRight: 2 },
  list: { padding: 20, paddingBottom: 100, flexGrow: 1 },
  empty: { alignItems: 'center', justifyContent: 'center', paddingTop: 80, paddingHorizontal: 30 },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: c.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
}));

export default function TasksScreen() {
  const { tasks, stats, isLoading, toggleTask, deleteTask, clearCompleted } = useTasks();
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState<SortKey>('smart');
  const [query, setQuery] = useState('');
  const now = useNow();
  const styles = useStyles();
  const { colors } = useTheme();

  const overdueCount = useMemo(
    () => tasks.filter((t) => !t.done && !!t.dueAt && t.dueAt < now).length,
    [tasks, now]
  );

  const visible = useMemo(() => {
    // Every typed word must appear in the title or description
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);

    const list = tasks
      .filter((t) => {
        if (filter === 'done') return t.done;
        if (filter === 'pending') return !t.done;
        if (filter === 'overdue') return !t.done && !!t.dueAt && t.dueAt < now;
        return true;
      })
      .filter((t) => {
        if (words.length === 0) return true;
        const hay = `${t.title} ${t.description}`.toLowerCase();
        return words.every((w) => hay.includes(w));
      });

    const byDue = (a: (typeof tasks)[number], b: (typeof tasks)[number]) => {
      const ad = a.dueAt ?? Infinity; // tasks without a due date go last
      const bd = b.dueAt ?? Infinity;
      if (ad === bd) return 0;
      return ad < bd ? -1 : 1; // soonest due first
    };

    return list.sort((a, b) => {
      if (sort === 'az') {
        return a.title.localeCompare(b.title, undefined, { sensitivity: 'base' });
      }
      if (sort === 'newest') return b.createdAt - a.createdAt;

      // The other sorts keep pending tasks above done ones
      if (a.done !== b.done) return a.done ? 1 : -1;

      if (sort === 'due') {
        return byDue(a, b) || b.createdAt - a.createdAt;
      }
      if (sort === 'priority') {
        if (a.priority !== b.priority) return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
        return byDue(a, b) || b.createdAt - a.createdAt;
      }
      // smart: priority, then due date, then newest
      if (a.priority !== b.priority) return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
      return byDue(a, b) || b.createdAt - a.createdAt;
    });
  }, [tasks, filter, sort, query, now]);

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

  const confirmClear = () =>
    Alert.alert('Clear completed', `Remove ${stats.done} completed task(s)?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: clearCompleted },
    ]);

  if (isLoading) return <LoadingScreen />;

  const filters: { key: Filter; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: stats.total },
    { key: 'pending', label: 'Pending', count: stats.pending },
    { key: 'overdue', label: 'Overdue', count: overdueCount },
    { key: 'done', label: 'Done', count: stats.done },
  ];

  const emptyText = query
    ? 'No tasks match your search'
    : filter === 'done'
    ? 'No completed tasks yet'
    : filter === 'overdue'
    ? 'Nothing overdue. 🎉'
    : filter === 'pending'
    ? 'Nothing pending. Nice work!'
    : 'No tasks yet. Tap + to add your first one.';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Typography variant="title">My tasks</Typography>
          {stats.done > 0 && (
            <Pressable onPress={confirmClear} hitSlop={10}>
              <Typography style={styles.clear}>Clear done</Typography>
            </Pressable>
          )}
        </View>

        <View style={styles.search}>
          <Ionicons name="search-outline" size={18} color={colors.icon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search tasks"
            placeholderTextColor={colors.placeholder}
            value={query}
            onChangeText={setQuery}
            autoCorrect={false}
          />
          {!!query && (
            <Pressable onPress={() => setQuery('')} hitSlop={10}>
              <Ionicons name="close-circle" size={18} color={colors.icon} />
            </Pressable>
          )}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chipsScroll}
          contentContainerStyle={styles.chips}
          keyboardShouldPersistTaps="handled"
        >
          {filters.map((f) => {
            const active = filter === f.key;
            const danger = f.key === 'overdue' && f.count > 0 && !active;
            return (
              <Pressable
                key={f.key}
                onPress={() => setFilter(f.key)}
                style={[styles.chip, active && styles.chipActive, danger && styles.chipDanger]}
              >
                <Typography
                  style={[
                    styles.chipText,
                    active && { color: '#fff' },
                    danger && { color: colors.danger },
                  ]}
                >
                  {f.label} ({f.count})
                </Typography>
              </Pressable>
            );
          })}
        </ScrollView>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.sortScroll}
          contentContainerStyle={styles.chips}
          keyboardShouldPersistTaps="handled"
        >
          <Typography style={styles.sortLabel}>Sort:</Typography>
          {SORTS.map((s) => {
            const active = sort === s.key;
            return (
              <Pressable
                key={s.key}
                onPress={() => setSort(s.key)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Typography style={[styles.chipText, active && { color: '#fff' }]}>
                  {s.label}
                </Typography>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={visible}
        extraData={now}
        keyExtractor={(t) => t.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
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
            <Ionicons name="checkbox-outline" size={48} color={colors.border} />
            <Typography variant="subtitle" style={{ textAlign: 'center', marginTop: 12 }}>
              {emptyText}
            </Typography>
          </View>
        }
      />

      <Pressable
        style={({ pressed }) => [styles.fab, pressed && { opacity: 0.8 }]}
        onPress={() => router.push('/add-task')}
      >
        <Ionicons name="add" size={30} color="#fff" />
      </Pressable>
    </SafeAreaView>
  );
}