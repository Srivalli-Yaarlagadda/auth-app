import type { ChatMessage, MessageStatus } from '@/services/chatTypes';
import { makeStyles } from '@/theme/makeStyles';
import { Ionicons } from '@expo/vector-icons';
import { memo } from 'react';
import { Pressable, View } from 'react-native';
import { Typography } from './Typography';

const WHITE_SOFT = 'rgba(255,255,255,0.75)';

const useStyles = makeStyles((c) => ({
  row: { flexDirection: 'row', marginBottom: 6, paddingHorizontal: 12 },
  rowUser: { justifyContent: 'flex-end' },
  rowAgent: { justifyContent: 'flex-start' },
  bubble: {
    maxWidth: '82%',
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 6,
    borderRadius: 18,
  },
  bubbleUser: { backgroundColor: c.primary, borderBottomRightRadius: 5 },
  bubbleAgent: {
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
    borderBottomLeftRadius: 5,
  },
  textUser: { color: '#fff', fontSize: 15.5, lineHeight: 21 },
  textAgent: { fontSize: 15.5, lineHeight: 21 },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: 2,
  },
  time: { fontSize: 11 },
  timeUser: { fontSize: 11, color: WHITE_SOFT },
  retry: { fontSize: 12, color: c.danger, textAlign: 'right', marginRight: 14, marginBottom: 6 },
}));

function Ticks({ status }: { status?: MessageStatus }) {
  switch (status) {
    case 'sending':
      return <Ionicons name="time-outline" size={13} color={WHITE_SOFT} />;
    case 'sent':
      return <Ionicons name="checkmark" size={14} color={WHITE_SOFT} />;
    case 'delivered':
      return <Ionicons name="checkmark-done" size={15} color={WHITE_SOFT} />;
    case 'read':
      return <Ionicons name="checkmark-done" size={15} color="#7DD3FC" />;
    case 'failed':
      return <Ionicons name="alert-circle" size={15} color="#FCA5A5" />;
    default:
      return null;
  }
}

const formatTime = (ts: number) =>
  new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

type Props = { message: ChatMessage; onRetry: (id: string) => void };

function MessageBubbleBase({ message, onRetry }: Props) {
  const styles = useStyles();
  const isUser = message.from === 'user';
  const failed = message.status === 'failed';

  return (
    <View>
      <View style={[styles.row, isUser ? styles.rowUser : styles.rowAgent]}>
        <Pressable
          disabled={!failed}
          onPress={() => onRetry(message.id)}
          style={[styles.bubble, isUser ? styles.bubbleUser : styles.bubbleAgent]}
        >
          <Typography selectable style={isUser ? styles.textUser : styles.textAgent}>
            {message.text}
          </Typography>
          <View style={styles.meta}>
            <Typography variant="caption" style={isUser ? styles.timeUser : styles.time}>
              {formatTime(message.createdAt)}
            </Typography>
            {isUser && <Ticks status={message.status} />}
          </View>
        </Pressable>
      </View>
      {failed && <Typography style={styles.retry}>Not sent · tap to retry</Typography>}
    </View>
  );
}

export const MessageBubble = memo(MessageBubbleBase);