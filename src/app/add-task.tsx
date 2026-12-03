import { AppButton } from '@/components/AppButton';
import { AppInput } from '@/components/AppInput';
import { DueDatePicker } from '@/components/DueDatePicker';
import { PRIORITY } from '@/components/TaskItem';
import { Typography } from '@/components/Typography';
import { useAuth } from '@/context/AuthContext';
import { useTasks } from '@/context/TaskContext';
import { useForm } from '@/hooks/useForm';
import { requestPermission } from '@/services/notificationService';
import { Priority } from '@/services/taskService';
import { makeStyles } from '@/theme/makeStyles';
import { validateTask } from '@/utils/validators';
import { Redirect, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';

const PRIORITIES: Priority[] = ['low', 'medium', 'high'];

const useStyles = makeStyles((c) => ({
  container: { padding: 24, backgroundColor: c.surface, flexGrow: 1 },
  multiline: {
    flex: 1,
    minHeight: 90,
    paddingVertical: 12,
    fontSize: 16,
    color: c.text,
  },
  label: { marginBottom: 8, fontWeight: '600' },
  chips: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  chip: { flex: 1, paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  chipText: { fontWeight: '700' },
}));

export default function AddTaskScreen() {
  const { user } = useAuth();
  const { tasks, addTask, updateTask } = useTasks();
  const router = useRouter();
  const styles = useStyles();
  const { id } = useLocalSearchParams<{ id?: string }>();

  const editing = id ? tasks.find((t) => t.id === id) : undefined;

  const [dueAt, setDueAt] = useState<number | null>(editing?.dueAt ?? null);

  const { values, errors, setValue, submit } = useForm(
    {
      title: editing?.title ?? '',
      description: editing?.description ?? '',
      priority: editing?.priority ?? 'medium',
    },
    validateTask
  );

  if (!user) return <Redirect href="/login" />;

  const onSave = () =>
    submit(async (v) => {
      // A reminder needs notification permission; ask once if we don't have it yet
      if (dueAt && dueAt > Date.now()) {
        const granted = await requestPermission();
        if (!granted) {
          Alert.alert(
            'Reminder is off',
            'The task was saved, but notifications are not allowed, so you will not be reminded. You can allow them in your device settings.'
          );
        }
      }

      const input = {
        title: v.title,
        description: v.description,
        priority: v.priority as Priority,
        dueAt,
      };
      if (editing) updateTask(editing.id, input);
      else addTask(input);
      router.back();
    });

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: editing ? 'Edit task' : 'New task' }} />

      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <AppInput
          label="Title"
          placeholder="What needs to be done?"
          autoCapitalize="sentences"
          value={values.title}
          onChangeText={setValue('title')}
          error={errors.title}
        />

        <AppInput
          label="Description (optional)"
          placeholder="Add some details"
          autoCapitalize="sentences"
          multiline
          textAlignVertical="top"
          style={styles.multiline}
          value={values.description}
          onChangeText={setValue('description')}
          error={errors.description}
        />

        <DueDatePicker value={dueAt} onChange={setDueAt} />

        <Typography variant="caption" style={styles.label}>Priority</Typography>
        <View style={styles.chips}>
          {PRIORITIES.map((p) => {
            const active = values.priority === p;
            const c = PRIORITY[p];
            return (
              <Pressable
                key={p}
                onPress={() => setValue('priority')(p)}
                style={[styles.chip, { backgroundColor: active ? c.color : c.bg }]}
              >
                <Typography style={[styles.chipText, { color: active ? '#fff' : c.color }]}>
                  {c.label}
                </Typography>
              </Pressable>
            );
          })}
        </View>

        <AppButton title={editing ? 'Save changes' : 'Add task'} onPress={onSave} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}