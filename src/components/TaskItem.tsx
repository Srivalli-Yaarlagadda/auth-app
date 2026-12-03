import { useTheme } from '@/context/ThemeContext';
import { Priority, Task } from '@/services/taskService';
import { makeStyles } from '@/theme/makeStyles';
import { formatDue, timeAgo } from '@/utils/time';
import { Ionicons } from '@expo/vector-icons';
import { memo } from 'react';
import { Pressable, View } from 'react-native';
import { Typography } from './Typography';

export const PRIORITY: Record<Priority, { label: string; color: string; bg: string }> = {
  high: { label: 'High', color: '#DC2626', bg: '#DC262622' },
  medium: { label: 'Medium', color: '#D97706', bg: '#D9770622' },
  low: { label: 'Low', color: '#16A34A', bg: '#16A34A22' },
};

type Props = {
  task: Task;
  now: number;
  onToggle: (id: string) => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
};

const useStyles = makeStyles((c) => ({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: c.surface,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: c.border,
  },
  title: { fontSize: 16, fontWeight: '600' },
  titleDone: { textDecorationLine: 'line-through', color: c.textMuted },
  due: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  badgeText: { fontSize: 12, fontWeight: '700' },
}));

function TaskItemBase({ task, now, onToggle, onEdit, onDelete }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const p = PRIORITY[task.priority];
  const overdue = !task.done && !!task.dueAt && task.dueAt < now;

  return (
    <View style={[styles.card, task.done && { opacity: 0.65 }]}>
      <Pressable onPress={() => onToggle(task.id)} hitSlop={10}>
        <Ionicons
          name={task.done ? 'checkmark-circle' : 'ellipse-outline'}
          size={28}
          color={task.done ? colors.success : colors.icon}
        />
      </Pressable>

      <Pressable style={{ flex: 1 }} onPress={() => onEdit(task.id)}>
        <Typography style={[styles.title, task.done && styles.titleDone]} numberOfLines={2}>
          {task.title}
        </Typography>
        {!!task.description && (
          <Typography variant="caption" numberOfLines={2} style={{ marginTop: 2 }}>
            {task.description}
          </Typography>
        )}

        {!!task.dueAt && (
          <View style={styles.due}>
            <Ionicons
              name={overdue ? 'alarm' : 'calendar-outline'}
              size={14}
              color={overdue ? colors.danger : colors.textMuted}
            />
            <Typography
              variant="caption"
              style={overdue ? { color: colors.danger, fontWeight: '600' } : undefined}
            >
              {overdue ? 'Overdue · ' : 'Due '}
              {formatDue(task.dueAt)}
            </Typography>
          </View>
        )}

        <View style={styles.meta}>
          <View style={[styles.badge, { backgroundColor: p.bg }]}>
            <Typography style={[styles.badgeText, { color: p.color }]}>{p.label}</Typography>
          </View>
          <Typography variant="caption">{timeAgo(task.createdAt, now)}</Typography>
        </View>
      </Pressable>

      <Pressable onPress={() => onDelete(task.id)} hitSlop={10}>
        <Ionicons name="trash-outline" size={20} color={colors.danger} />
      </Pressable>
    </View>
  );
}

export const TaskItem = memo(TaskItemBase);