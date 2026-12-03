import { ChatHeader } from '@/components/ChatHeader';
import { LoadingScreen } from '@/components/LoadingScreen';
import { MessageBubble } from '@/components/MessageBubble';
import { TypingBubble } from '@/components/TypingBubble';
import { Typography } from '@/components/Typography';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useChat } from '@/hooks/useChat';
import type { ChatMessage } from '@/services/chatTypes';
import { makeStyles } from '@/theme/makeStyles';
import { dayKey, formatDayLong } from '@/utils/calendar';
import { Ionicons } from '@expo/vector-icons';
import { Redirect, Stack } from 'expo-router';
import { ComponentRef, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    Alert,
    FlatList,
    Keyboard,
    KeyboardAvoidingView,
    ListRenderItemInfo,
    Pressable,
    ScrollView,
    TextInput,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const SUGGESTIONS = [
  'Reset my password',
  'Notifications not working',
  'Map is not loading',
  'Report a bug',
];

type SeparatorRow = { kind: 'sep'; key: string; label: string };
type MessageRow = { kind: 'msg'; key: string; message: ChatMessage };
type Row = SeparatorRow | MessageRow;

function dayLabel(ts: number): string {
  const key = dayKey(ts);
  if (key === dayKey(Date.now())) return 'Today';
  if (key === dayKey(Date.now() - 86400000)) return 'Yesterday';
  return formatDayLong(ts);
}

const useStyles = makeStyles((c) => ({
  screen: { flex: 1, backgroundColor: c.background },
  list: { paddingVertical: 12 },
  sepWrap: { alignItems: 'center', marginVertical: 12 },
  sep: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: c.surfaceAlt,
  },
  sepText: { fontSize: 12, fontWeight: '600' },
  emptyState: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  suggestions: { paddingHorizontal: 12, paddingBottom: 8, gap: 8 },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: c.primarySoft,
  },
  chipText: { color: c.primary, fontWeight: '600', fontSize: 13 },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingHorizontal: 12,
    paddingTop: 10,
    backgroundColor: c.surface,
    borderTopWidth: 1,
    borderTopColor: c.border,
  },
  input: {
    flex: 1,
    maxHeight: 120,
    minHeight: 44,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingTop: 11,
    paddingBottom: 11,
    fontSize: 16,
    color: c.text,
    backgroundColor: c.inputBg,
    borderWidth: 1,
    borderColor: c.inputBorder,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: c.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendDisabled: { opacity: 0.4 },
  menuBtn: { paddingHorizontal: 6, paddingVertical: 4 },
}));

export default function SupportChatScreen() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const {
    messages,
    loaded,
    agentOnline,
    agentTyping,
    presenceKnown,
    send,
    retry,
    notifyTyping,
    toggleAgentOnline,
    clear,
  } = useChat();

  const [text, setText] = useState('');
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  // Where the chat area starts on screen (just under the header).
  // The keyboard-avoiding view needs this to lift the input bar the right amount.
const wrapRef = useRef<ComponentRef<typeof View>>(null);
  const [topOffset, setTopOffset] = useState(0);

  const measureTop = useCallback(() => {
    wrapRef.current?.measureInWindow((_x, y) => {
      if (Number.isFinite(y)) setTopOffset(Math.round(y));
    });
  }, []);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardOpen(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  // Newest first for the inverted list, with a date separator above each new day
  const rows = useMemo<Row[]>(() => {
    const out: Row[] = [];
    let lastKey = '';
    for (const m of messages) {
      const k = dayKey(m.createdAt);
      if (k !== lastKey) {
        out.push({ kind: 'sep', key: `sep-${k}`, label: dayLabel(m.createdAt) });
        lastKey = k;
      }
      out.push({ kind: 'msg', key: m.id, message: m });
    }
    return out.reverse();
  }, [messages]);

  const renderRow = useCallback(
    ({ item }: ListRenderItemInfo<Row>) => {
      if (item.kind === 'sep') {
        return (
          <View style={styles.sepWrap}>
            <View style={styles.sep}>
              <Typography variant="caption" style={styles.sepText}>
                {item.label}
              </Typography>
            </View>
          </View>
        );
      }
      return <MessageBubble message={item.message} onRetry={retry} />;
    },
    [styles, retry]
  );

  const keyForRow = useCallback((row: Row) => row.key, []);

  if (!user) return <Redirect href="/login" />;
  if (!loaded) return <LoadingScreen />;

  const hasSentAnything = messages.some((m) => m.from === 'user');
  const canSend = text.trim().length > 0;

  const onChangeText = (value: string) => {
    setText(value);
    if (value.length > 0) notifyTyping();
  };

  const onSend = () => {
    if (!canSend) return;
    send(text);
    setText('');
  };

  const confirmClear = () =>
    Alert.alert('Clear conversation?', 'This removes all messages from this device.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: clear },
    ]);

  const openMenu = () =>
    Alert.alert('Chat options', undefined, [
      {
        text: agentOnline ? 'Simulate agent going offline' : 'Simulate agent coming online',
        onPress: toggleAgentOnline,
      },
      { text: 'Clear conversation', style: 'destructive', onPress: confirmClear },
      { text: 'Cancel', style: 'cancel' },
    ]);

  return (
    <View ref={wrapRef} style={styles.screen} onLayout={measureTop} collapsable={false}>
      <Stack.Screen
        options={{
          headerTitle: () => (
            <ChatHeader online={agentOnline} typing={agentTyping} connecting={!presenceKnown} />
          ),
          headerRight: () => (
            <Pressable style={styles.menuBtn} onPress={openMenu} hitSlop={8}>
              <Ionicons name="ellipsis-vertical" size={22} color={colors.text} />
            </Pressable>
          ),
        }}
      />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior="padding"
        keyboardVerticalOffset={topOffset}
      >
        <View style={{ flex: 1 }}>
          <FlatList<Row>
            data={rows}
            inverted
            keyExtractor={keyForRow}
            renderItem={renderRow}
            contentContainerStyle={styles.list}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            ListHeaderComponent={agentTyping ? <TypingBubble /> : undefined}
          />

          {messages.length === 0 && !agentTyping && (
            <View style={styles.emptyState} pointerEvents="none">
              <Ionicons name="chatbubbles-outline" size={46} color={colors.border} />
              <Typography variant="subtitle" style={{ textAlign: 'center', marginTop: 10 }}>
                Connecting you to support…
              </Typography>
            </View>
          )}
        </View>

        {!hasSentAnything && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ flexGrow: 0 }}
            contentContainerStyle={styles.suggestions}
            keyboardShouldPersistTaps="handled"
          >
            {SUGGESTIONS.map((s) => (
              <Pressable key={s} style={styles.chip} onPress={() => send(s)}>
                <Typography style={styles.chipText}>{s}</Typography>
              </Pressable>
            ))}
          </ScrollView>
        )}

        <View style={[styles.inputBar, { paddingBottom: keyboardOpen ? 10 : insets.bottom + 10 }]}>
          <TextInput
            style={styles.input}
            value={text}
            onChangeText={onChangeText}
            placeholder="Type a message"
            placeholderTextColor={colors.placeholder}
            multiline
            maxLength={1000}
          />
          <Pressable
            style={[styles.sendBtn, !canSend && styles.sendDisabled]}
            onPress={onSend}
            disabled={!canSend}
          > 
            <Ionicons name="send" size={18} color="#fff" />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}