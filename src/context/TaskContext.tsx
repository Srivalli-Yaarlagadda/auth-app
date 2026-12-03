import { useAuth } from '@/context/AuthContext';
import { syncTaskReminders } from '@/services/notificationService';
import {
    Activity,
    ActivityType,
    loadTaskData,
    saveTaskData,
    Task,
    TaskInput,
} from '@/services/taskService';
import {
    createContext,
    ReactNode,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useReducer,
} from 'react';

const MAX_ACTIVITY = 20;

type State = {
  tasks: Task[];
  activity: Activity[];
  isLoading: boolean;
  ownerId: string | null; // which user these tasks belong to
};

type Action =
  | { type: 'RESET' }
  | { type: 'LOAD'; ownerId: string; tasks: Task[]; activity: Activity[] }
  | { type: 'ADD'; at: number; task: Task }
  | { type: 'UPDATE'; at: number; id: string; changes: TaskInput }
  | { type: 'TOGGLE'; at: number; id: string }
  | { type: 'DELETE'; at: number; id: string }
  | { type: 'CLEAR_DONE'; at: number };

const initialState: State = { tasks: [], activity: [], isLoading: true, ownerId: null };

function log(list: Activity[], type: ActivityType, text: string, at: number): Activity[] {
  return [{ id: `${at}-${list.length}`, type, text, time: at }, ...list].slice(0, MAX_ACTIVITY);
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'RESET':
      return initialState;

    case 'LOAD':
      return {
        tasks: action.tasks,
        activity: action.activity,
        isLoading: false,
        ownerId: action.ownerId,
      };

    case 'ADD':
      return {
        ...state,
        tasks: [action.task, ...state.tasks],
        activity: log(state.activity, 'add', `Added "${action.task.title}"`, action.at),
      };

    case 'UPDATE':
      return {
        ...state,
        tasks: state.tasks.map((t) => (t.id === action.id ? { ...t, ...action.changes } : t)),
        activity: log(state.activity, 'edit', `Edited "${action.changes.title}"`, action.at),
      };

    case 'TOGGLE': {
      const target = state.tasks.find((t) => t.id === action.id);
      if (!target) return state;
      const done = !target.done;
      return {
        ...state,
        tasks: state.tasks.map((t) => (t.id === action.id ? { ...t, done } : t)),
        activity: log(
          state.activity,
          done ? 'done' : 'undo',
          done ? `Completed "${target.title}"` : `Reopened "${target.title}"`,
          action.at
        ),
      };
    }

    case 'DELETE': {
      const target = state.tasks.find((t) => t.id === action.id);
      if (!target) return state;
      return {
        ...state,
        tasks: state.tasks.filter((t) => t.id !== action.id),
        activity: log(state.activity, 'delete', `Deleted "${target.title}"`, action.at),
      };
    }

    case 'CLEAR_DONE': {
      const count = state.tasks.filter((t) => t.done).length;
      if (count === 0) return state;
      return {
        ...state,
        tasks: state.tasks.filter((t) => !t.done),
        activity: log(
          state.activity,
          'delete',
          `Cleared ${count} completed task${count > 1 ? 's' : ''}`,
          action.at
        ),
      };
    }

    default:
      return state;
  }
}

type Stats = { total: number; done: number; pending: number; percent: number };

type TaskContextType = {
  tasks: Task[];
  activity: Activity[];
  isLoading: boolean;
  stats: Stats;
  addTask: (input: TaskInput) => void;
  updateTask: (id: string, input: TaskInput) => void;
  toggleTask: (id: string) => void;
  deleteTask: (id: string) => void;
  clearCompleted: () => void;
};

const TaskContext = createContext<TaskContextType | null>(null);

export function TaskProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [state, dispatch] = useReducer(reducer, initialState);

  // Load this user's tasks whenever the logged-in user changes
  useEffect(() => {
    dispatch({ type: 'RESET' });
    if (!user) return;

    let cancelled = false;
    loadTaskData(user.id).then((data) => {
      if (!cancelled) dispatch({ type: 'LOAD', ownerId: user.id, ...data });
    });
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  // Save after every change (only when the data belongs to the current user)
  useEffect(() => {
    if (state.isLoading || !user || state.ownerId !== user.id) return;
    saveTaskData(user.id, { tasks: state.tasks, activity: state.activity });
  }, [state.tasks, state.activity, state.isLoading, state.ownerId, user?.id]);

  // Keep scheduled due-date reminders in sync with the tasks.
  // This also restores reminders after logging back in.
  useEffect(() => {
    if (state.isLoading || !user || state.ownerId !== user.id) return;
    syncTaskReminders(state.tasks);
  }, [state.tasks, state.isLoading, state.ownerId, user?.id]);

  const addTask = useCallback((input: TaskInput) => {
    const at = Date.now();
    dispatch({
      type: 'ADD',
      at,
      task: {
        id: String(at),
        title: input.title.trim(),
        description: input.description.trim(),
        priority: input.priority,
        done: false,
        createdAt: at,
        dueAt: input.dueAt ?? null,
      },
    });
  }, []);

  const updateTask = useCallback((id: string, input: TaskInput) => {
    dispatch({
      type: 'UPDATE',
      at: Date.now(),
      id,
      changes: {
        title: input.title.trim(),
        description: input.description.trim(),
        priority: input.priority,
        dueAt: input.dueAt ?? null,
      },
    });
  }, []);

  const toggleTask = useCallback((id: string) => {
    dispatch({ type: 'TOGGLE', at: Date.now(), id });
  }, []);

  const deleteTask = useCallback((id: string) => {
    dispatch({ type: 'DELETE', at: Date.now(), id });
  }, []);

  const clearCompleted = useCallback(() => {
    dispatch({ type: 'CLEAR_DONE', at: Date.now() });
  }, []);

  const stats = useMemo<Stats>(() => {
    const total = state.tasks.length;
    const done = state.tasks.filter((t) => t.done).length;
    return {
      total,
      done,
      pending: total - done,
      percent: total === 0 ? 0 : Math.round((done / total) * 100),
    };
  }, [state.tasks]);

  const value = useMemo(
    () => ({
      tasks: state.tasks,
      activity: state.activity,
      isLoading: state.isLoading,
      stats,
      addTask,
      updateTask,
      toggleTask,
      deleteTask,
      clearCompleted,
    }),
    [state.tasks, state.activity, state.isLoading, stats, addTask, updateTask, toggleTask, deleteTask, clearCompleted]
  );

  return <TaskContext.Provider value={value}>{children}</TaskContext.Provider>;
}

export function useTasks() {
  const ctx = useContext(TaskContext);
  if (!ctx) throw new Error('useTasks must be used inside <TaskProvider>');
  return ctx;
}