import { Avatar } from '@/components/Avatar';
import { DonutChart } from '@/components/DonutChart';
import { PRIORITY } from '@/components/TaskItem';
import { Typography } from '@/components/Typography';
import { WeekChart } from '@/components/WeekChart';
import { useAuth } from '@/context/AuthContext';
import { useTasks } from '@/context/TaskContext';
import { useTheme } from '@/context/ThemeContext';
import { useAvatar } from '@/hooks/useAvatar';
import { useNow } from '@/hooks/useNow';
import { getOffice, Place } from '@/services/locationService';
import { ActivityType, Priority } from '@/services/taskService';
import { makeStyles } from '@/theme/makeStyles';
import { formatDayLong } from '@/utils/calendar';
import { ChartMode, priorityCounts, statusCounts, weekBars } from '@/utils/dashboardStats';
import { formatDue, timeAgo } from '@/utils/time';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, View, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type IconName = keyof typeof Ionicons.glyphMap;
type Tone = 'primary' | 'success' | 'warning' | 'danger';

const ACTIVITY_STYLE: Record<ActivityType, { icon: IconName; tone: Tone }> = {
  add: { icon: 'add-circle-outline', tone: 'primary' },
  done: { icon: 'checkmark-done-outline', tone: 'success' },
  undo: { icon: 'refresh-outline', tone: 'warning' },
  edit: { icon: 'create-outline', tone: 'primary' },
  delete: { icon: 'trash-outline', tone: 'danger' },
};

const PRIORITIES: Priority[] = ['high', 'medium', 'low'];

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

// Soft shadow, visible mainly in light mode
const SHADOW: ViewStyle = {
  shadowColor: '#000',
  shadowOpacity: 0.06,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 3 },
  elevation: 2,
};

const useStyles = makeStyles((c) => ({
  safe: { flex: 1, backgroundColor: c.background },

  // ----- hero -----
  hero: { borderRadius: 24, padding: 20, marginBottom: 18, overflow: 'hidden' },
  heroCircleA: {
    position: 'absolute',
    top: -50,
    right: -40,
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
  heroCircleB: {
    position: 'absolute',
    bottom: -60,
    left: -30,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255,255,255,0.07)',
  },
  heroTop: { flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
  heroDate: { color: 'rgba(255,255,255,0.75)', fontSize: 13, fontWeight: '600' },
  heroGreeting: { color: 'rgba(255,255,255,0.9)', fontSize: 16, marginTop: 6 },
  heroName: { color: '#fff', fontSize: 26, fontWeight: '800' },
  avatarRing: { padding: 3, borderRadius: 32, backgroundColor: 'rgba(255,255,255,0.35)' },
  heroMsg: { color: '#fff', fontSize: 14, fontWeight: '600', marginBottom: 10 },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroTrack: { flex: 1, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.28)', overflow: 'hidden' },
  heroFill: { height: 8, borderRadius: 4, backgroundColor: '#fff' },
  heroPercent: { color: '#fff', fontWeight: '800', fontSize: 15 },

  // ----- stat cards -----
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  statCard: {
    ...SHADOW,
    flex: 1,
    backgroundColor: c.surface,
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 2,
    borderWidth: 1,
    borderColor: c.border,
  },
  statIcon: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  statValue: { fontSize: 26, fontWeight: '800' },

  // ----- banners -----
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 12,
  },
  nextCard: {
    ...SHADOW,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: c.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.border,
    padding: 14,
    marginBottom: 16,
  },
  nextBar: { width: 5, alignSelf: 'stretch', borderRadius: 3 },
  nextLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 1, color: c.primary },
  nextTitle: { fontSize: 16, fontWeight: '700', marginTop: 2 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeText: { fontSize: 12, fontWeight: '700' },

  // ----- chart cards -----
  card: {
    ...SHADOW,
    backgroundColor: c.surface,
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: c.border,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  cardTitle: { fontSize: 17, fontWeight: '800' },
  chip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: c.primarySoft },
  chipText: { fontSize: 12, fontWeight: '700', color: c.primary },
  donutRow: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  legend: { flex: 1, gap: 14 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendLabel: { flex: 1 },
  legendValue: { fontWeight: '800' },
  legendPct: { width: 38, textAlign: 'right' },

  seg: {
    flexDirection: 'row',
    backgroundColor: c.surfaceAlt,
    borderRadius: 12,
    padding: 3,
    marginBottom: 16,
  },
  segBtn: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 10 },
  segBtnActive: { backgroundColor: c.primary },
  segText: { fontSize: 13, fontWeight: '700', color: c.textMuted },
  chartLegend: { flexDirection: 'row', justifyContent: 'center', gap: 18, marginTop: 14 },
  chartLegendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  insight: { marginTop: 10, textAlign: 'center' },

  priorityRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14 },
  priorityDot: { width: 10, height: 10, borderRadius: 5 },
  priorityLabel: { width: 62, fontWeight: '600' },
  priorityTrack: { flex: 1, height: 12, borderRadius: 6, backgroundColor: c.surfaceAlt, overflow: 'hidden' },
  priorityFill: { height: 12, borderRadius: 6 },
  priorityCount: { width: 26, textAlign: 'right', fontWeight: '800' },

  // ----- office card -----
  commuteCard: {
    ...SHADOW,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: c.surface,
    borderRadius: 18,
    padding: 14,
    marginBottom: 26,
    borderWidth: 1,
    borderColor: c.border,
  },
  commuteIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' },

  // ----- actions + activity -----
  sectionTitle: { fontSize: 17, fontWeight: '800', marginBottom: 14 },
  actionsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 28 },
  action: { alignItems: 'center', gap: 8, width: 76 },
  actionIcon: { width: 60, height: 60, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: c.surface,
    borderRadius: 16,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: c.border,
  },
  itemIcon: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
}));

export default function Dashboard() {
  const { user } = useAuth();
  const { avatar } = useAvatar();
  const { tasks, stats, activity, clearCompleted } = useTasks();
  const router = useRouter();
  const now = useNow();
  const styles = useStyles();
  const { colors, isDark } = useTheme();
  const [office, setOffice] = useState<Place | null>(null);
  const [chartMode, setChartMode] = useState<ChartMode>('due');

  // Refresh the saved office whenever the Dashboard is shown
  useFocusEffect(
    useCallback(() => {
      if (!user) return;
      getOffice(user.id).then(setOffice);
    }, [user?.id])
  );

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const gradient = (isDark ? ['#3730A3', '#6D28D9'] : ['#4F46E5', '#7C3AED']) as [string, string];

  const statCards = [
    { id: '1', label: 'Tasks', value: stats.total, icon: 'list-outline' as IconName, color: colors.primary },
    { id: '2', label: 'Done', value: stats.done, icon: 'checkmark-circle-outline' as IconName, color: colors.success },
    { id: '3', label: 'Pending', value: stats.pending, icon: 'time-outline' as IconName, color: colors.warning },
  ];

  // ----- chart + insight data -----
  const status = useMemo(() => statusCounts(tasks, now), [tasks, now]);
  const bars = useMemo(() => weekBars(tasks, now, chartMode), [tasks, now, chartMode]);
  const priority = useMemo(() => priorityCounts(tasks), [tasks]);
  const maxPriority = Math.max(priority.high, priority.medium, priority.low, 1);
  const pendingTotal = priority.high + priority.medium + priority.low;

  const nextTask = useMemo(() => {
    const upcoming = tasks.filter((t) => !t.done && t.dueAt != null && t.dueAt >= now);
    upcoming.sort((a, b) => (a.dueAt as number) - (b.dueAt as number));
    return upcoming[0] ?? null;
  }, [tasks, now]);

  const busiest = useMemo(() => {
    const best = bars.reduce((a, b) => (b.total > a.total ? b : a), bars[0]);
    return best.total > 0 ? best : null;
  }, [bars]);

  const insight = busiest
    ? chartMode === 'due'
      ? `Busiest day: ${busiest.name} ${busiest.date} · ${plural(busiest.total, 'task')} due`
      : `Most active day: ${busiest.name} ${busiest.date} · ${plural(busiest.total, 'task')} added`
    : chartMode === 'due'
    ? 'Nothing due in the next 7 days.'
    : 'No tasks added in the last 7 days.';

  const heroMessage =
    status.total === 0
      ? 'Add a task to get started'
      : status.overdue > 0
      ? `${status.overdue} overdue · ${status.pending} upcoming`
      : status.pending === 0
      ? 'All caught up 🎉'
      : `${plural(status.pending, 'task')} to go`;

  const recent = useMemo(() => activity.slice(0, 5), [activity]);

  const confirmClear = () => {
    if (stats.done === 0) {
      Alert.alert('Nothing to clear', 'You have no completed tasks.');
      return;
    }
    Alert.alert('Clear completed', `Remove ${stats.done} completed task(s)?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: clearCompleted },
    ]);
  };

  const actions: { id: string; label: string; icon: IconName; tone: Tone; onPress: () => void }[] = [
    { id: 'a', label: 'New task', icon: 'add-circle-outline', tone: 'primary', onPress: () => router.push('/add-task') },
    { id: 'b', label: 'All tasks', icon: 'list-outline', tone: 'success', onPress: () => router.navigate('/tasks') },
    { id: 'c', label: 'Clear done', icon: 'trash-outline', tone: 'danger', onPress: confirmClear },
    { id: 'd', label: 'Reminders', icon: 'notifications-outline', tone: 'warning', onPress: () => router.push('/notifications') },
  ];

  const donutSegments = [
    { label: 'Done', value: status.done, color: colors.success },
    { label: 'Upcoming', value: status.pending, color: colors.warning },
    { label: 'Overdue', value: status.overdue, color: colors.danger },
  ];

  const Header = (
    <View>
      {/* Hero */}
      <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <View style={styles.heroCircleA} />
        <View style={styles.heroCircleB} />

        <View style={styles.heroTop}>
          <View style={{ flex: 1 }}>
            <Typography style={styles.heroDate}>{formatDayLong(now)}</Typography>
            <Typography style={styles.heroGreeting}>{greeting},</Typography>
            <Typography style={styles.heroName} numberOfLines={1}>{user?.name}</Typography>
          </View>
          <View style={styles.avatarRing}>
            <Avatar name={user?.name} uri={avatar} size={52} />
          </View>
        </View>

        <Typography style={styles.heroMsg}>{heroMessage}</Typography>
        <View style={styles.heroRow}>
          <View style={styles.heroTrack}>
            <View style={[styles.heroFill, { width: `${status.percent}%` }]} />
          </View>
          <Typography style={styles.heroPercent}>{status.percent}%</Typography>
        </View>
      </LinearGradient>

      {/* Stat cards */}
      <View style={styles.statsRow}>
        {statCards.map((s) => (
          <Pressable
            key={s.id}
            style={({ pressed }) => [styles.statCard, pressed && { opacity: 0.7 }]}
            onPress={() => router.navigate('/tasks')}
          >
            <View style={[styles.statIcon, { backgroundColor: s.color + '22' }]}>
              <Ionicons name={s.icon} size={22} color={s.color} />
            </View>
            <Typography style={styles.statValue}>{s.value}</Typography>
            <Typography variant="caption">{s.label}</Typography>
          </Pressable>
        ))}
      </View>

      {/* Overdue alert */}
      {status.overdue > 0 && (
        <Pressable
          style={({ pressed }) => [
            styles.banner,
            { backgroundColor: colors.danger + '14', borderColor: colors.danger + '55' },
            pressed && { opacity: 0.7 },
          ]}
          onPress={() => router.navigate('/tasks')}
        >
          <Ionicons name="alarm" size={22} color={colors.danger} />
          <View style={{ flex: 1 }}>
            <Typography style={{ fontWeight: '700', color: colors.danger }}>
              {plural(status.overdue, 'overdue task')}
            </Typography>
            <Typography variant="caption">Tap to review and catch up</Typography>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.danger} />
        </Pressable>
      )}

      {/* Up next */}
      {nextTask && (
        <Pressable
          style={({ pressed }) => [styles.nextCard, pressed && { opacity: 0.7 }]}
          onPress={() => router.push({ pathname: '/add-task', params: { id: nextTask.id } })}
        >
          <View style={[styles.nextBar, { backgroundColor: PRIORITY[nextTask.priority].color }]} />
          <View style={{ flex: 1 }}>
            <Typography style={styles.nextLabel}>UP NEXT</Typography>
            <Typography style={styles.nextTitle} numberOfLines={1}>{nextTask.title}</Typography>
            <Typography variant="caption">Due {formatDue(nextTask.dueAt as number)}</Typography>
          </View>
          <View style={[styles.badge, { backgroundColor: PRIORITY[nextTask.priority].bg }]}>
            <Typography style={[styles.badgeText, { color: PRIORITY[nextTask.priority].color }]}>
              {PRIORITY[nextTask.priority].label}
            </Typography>
          </View>
        </Pressable>
      )}

      {/* Chart 1: status donut */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Typography style={styles.cardTitle}>Task overview</Typography>
          {status.total > 0 && (
            <View style={styles.chip}>
              <Typography style={styles.chipText}>{plural(status.total, 'task')}</Typography>
            </View>
          )}
        </View>

        {status.total === 0 ? (
          <Typography variant="caption">Add your first task to see your progress chart.</Typography>
        ) : (
          <View style={styles.donutRow}>
            <DonutChart
              segments={donutSegments}
              centerValue={`${status.percent}%`}
              centerLabel="completed"
            />
            <View style={styles.legend}>
              {donutSegments.map((s) => (
                <View key={s.label} style={styles.legendRow}>
                  <View style={[styles.legendDot, { backgroundColor: s.color }]} />
                  <Typography style={styles.legendLabel}>{s.label}</Typography>
                  <Typography style={styles.legendValue}>{s.value}</Typography>
                  <Typography variant="caption" style={styles.legendPct}>
                    {Math.round((s.value / status.total) * 100)}%
                  </Typography>
                </View>
              ))}
            </View>
          </View>
        )}
      </View>

      {/* Chart 2: workload by day */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Typography style={styles.cardTitle}>Workload</Typography>
        </View>

        <View style={styles.seg}>
          {(
            [
              { key: 'due', label: 'Next 7 days' },
              { key: 'added', label: 'Last 7 days' },
            ] as { key: ChartMode; label: string }[]
          ).map((m) => {
            const active = chartMode === m.key;
            return (
              <Pressable
                key={m.key}
                onPress={() => setChartMode(m.key)}
                style={[styles.segBtn, active && styles.segBtnActive]}
              >
                <Typography style={[styles.segText, active && { color: '#fff' }]}>{m.label}</Typography>
              </Pressable>
            );
          })}
        </View>

        <WeekChart bars={bars} replayKey={chartMode} />

        <View style={styles.chartLegend}>
          <View style={styles.chartLegendItem}>
            <View style={[styles.legendDot, { backgroundColor: colors.primary }]} />
            <Typography variant="caption">Pending</Typography>
          </View>
          <View style={styles.chartLegendItem}>
            <View style={[styles.legendDot, { backgroundColor: colors.success }]} />
            <Typography variant="caption">Done</Typography>
          </View>
        </View>

        <Typography variant="caption" style={styles.insight}>{insight}</Typography>
        {chartMode === 'due' && status.overdue > 0 && (
          <Typography variant="caption" style={[styles.insight, { color: colors.danger, marginTop: 4 }]}>
            {status.overdue === 1
              ? '1 overdue task is not included here.'
              : `${status.overdue} overdue tasks are not included here.`}
          </Typography>
        )}
      </View>

      {/* Chart 3: pending by priority */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Typography style={styles.cardTitle}>Pending by priority</Typography>
          {pendingTotal > 0 && (
            <View style={styles.chip}>
              <Typography style={styles.chipText}>{pendingTotal} pending</Typography>
            </View>
          )}
        </View>

        {pendingTotal === 0 ? (
          <Typography variant="caption">No pending tasks. Nice work!</Typography>
        ) : (
          PRIORITIES.map((p) => (
            <View key={p} style={styles.priorityRow}>
              <View style={[styles.priorityDot, { backgroundColor: PRIORITY[p].color }]} />
              <Typography style={styles.priorityLabel}>{PRIORITY[p].label}</Typography>
              <View style={styles.priorityTrack}>
                <View
                  style={[
                    styles.priorityFill,
                    {
                      width: `${(priority[p] / maxPriority) * 100}%`,
                      backgroundColor: PRIORITY[p].color,
                    },
                  ]}
                />
              </View>
              <Typography style={styles.priorityCount}>{priority[p]}</Typography>
            </View>
          ))
        )}
      </View>
      {/* Live support */}
      <Pressable
        style={({ pressed }) => [styles.commuteCard, { marginBottom: 12 }, pressed && { opacity: 0.7 }]}
        onPress={() => router.push('/support-chat')}
      >
        <View style={styles.commuteIcon}>
          <Ionicons name="chatbubbles" size={22} color="#fff" />
        </View>
        <View style={{ flex: 1 }}>
          <Typography style={{ fontWeight: '700' }}>Live support</Typography>
          <Typography variant="caption" numberOfLines={1}>Chat with our team</Typography>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.icon} />
      </Pressable>

      {/* Go to office */}
      <Pressable
        style={({ pressed }) => [styles.commuteCard, pressed && { opacity: 0.7 }]}
        onPress={() => router.push('/commute')}
      >
        <View style={styles.commuteIcon}>
          <Ionicons name="navigate" size={22} color="#fff" />
        </View>
        <View style={{ flex: 1 }}>
          <Typography style={{ fontWeight: '700' }}>Go to office</Typography>
          <Typography variant="caption" numberOfLines={1}>
            {office ? `${office.name} · ${office.address}` : 'Set your office location'}
          </Typography>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.icon} />
      </Pressable>

      {/* Quick actions */}
      <Typography style={styles.sectionTitle}>Quick actions</Typography>
      <View style={styles.actionsRow}>
        {actions.map((a) => {
          const tint = colors[a.tone];
          return (
            <Pressable
              key={a.id}
              onPress={a.onPress}
              style={({ pressed }) => [styles.action, pressed && { opacity: 0.6 }]}
            >
              <View style={[styles.actionIcon, { backgroundColor: tint + '22' }]}>
                <Ionicons name={a.icon} size={26} color={tint} />
              </View>
              <Typography variant="caption" style={{ fontWeight: '600' }}>{a.label}</Typography>
            </Pressable>
          );
        })}
      </View>

      <Typography style={styles.sectionTitle}>Recent activity</Typography>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <FlatList
        data={recent}
        extraData={now}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ padding: 20, paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={Header}
        ListEmptyComponent={
          <Typography variant="caption" style={{ textAlign: 'center', marginTop: 8 }}>
            No activity yet. Add a task to see it here.
          </Typography>
        }
        renderItem={({ item }) => {
          const a = ACTIVITY_STYLE[item.type];
          const tint = colors[a.tone];
          return (
            <View style={styles.item}>
              <View style={[styles.itemIcon, { backgroundColor: tint + '22' }]}>
                <Ionicons name={a.icon} size={20} color={tint} />
              </View>
              <View style={{ flex: 1 }}>
                <Typography numberOfLines={2}>{item.text}</Typography>
                <Typography variant="caption">{timeAgo(item.time, now)}</Typography>
              </View>
            </View>
          );
        }}
      />
    </SafeAreaView>
  );
}