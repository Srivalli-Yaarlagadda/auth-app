import { useAuth } from '@/context/AuthContext';
import { clearMessages, loadMessages, newMessageId, saveMessages } from '@/services/chatStorage';
import type { ChatMessage, ChatTransport, MessageStatus } from '@/services/chatTypes';
import { createMockSupportTransport } from '@/services/mockSupportTransport';
import { useCallback, useEffect, useRef, useState } from 'react';

const RANK: Record<Exclude<MessageStatus, 'failed'>, number> = {
  sending: 0,
  sent: 1,
  delivered: 2,
  read: 3,
};

// Statuses only move forward: sending -> sent -> delivered -> read
function applyStatus(list: ChatMessage[], id: string, status: MessageStatus): ChatMessage[] {
  return list.map((m) => {
    if (m.id !== id || m.from !== 'user') return m;
    const current = m.status ?? 'sending';
    if (status === 'failed') return current === 'sending' ? { ...m, status } : m;
    if (current === 'failed') return { ...m, status };
    return RANK[status] > RANK[current] ? { ...m, status } : m;
  });
}

export function useChat() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const userName = user?.name ?? '';

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [ownerId, setOwnerId] = useState<string | null>(null); // whose messages are loaded
  const [agentOnline, setAgentOnline] = useState(false);
  const [agentTyping, setAgentTyping] = useState(false);
  const [presenceKnown, setPresenceKnown] = useState(false);

  const transport = useRef<ChatTransport | null>(null);
  const messagesRef = useRef<ChatMessage[]>([]);
  messagesRef.current = messages;

  const loaded = userId != null && ownerId === userId;

  // 1. Load the saved conversation for this user
  useEffect(() => {
    setOwnerId(null);
    setMessages([]);
    setAgentOnline(false);
    setAgentTyping(false);
    setPresenceKnown(false);
    if (!userId) return;

    let cancelled = false;
    loadMessages(userId).then((saved) => {
      if (cancelled) return;
      setMessages(saved);
      setOwnerId(userId);
    });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  // 2. Connect once the conversation is loaded
  useEffect(() => {
    if (!loaded) return;

    const t = createMockSupportTransport(userName);
    transport.current = t;
    let active = true;

    const saved = messagesRef.current;
    // Messages from an earlier session that the other side never received
    const pending = saved.filter(
      (m) => m.from === 'user' && (m.status === 'sending' || m.status === 'sent')
    );

    t.connect(
      (event) => {
        if (!active) return;
        switch (event.type) {
          case 'presence':
            setPresenceKnown(true);
            setAgentOnline(event.online);
            if (!event.online) setAgentTyping(false);
            break;
          case 'typing':
            setAgentTyping(event.typing);
            break;
          case 'message':
            setMessages((prev) =>
              prev.some((m) => m.id === event.message.id) ? prev : [...prev, event.message]
            );
            if (event.message.from === 'agent') t.markRead(event.message.id);
            break;
          case 'status':
            setMessages((prev) => applyStatus(prev, event.id, event.status));
            break;
        }
      },
      { isNewConversation: saved.length === 0, pending }
    );

    // Anything stuck on "sending" from last time has now been handed to the transport
    if (pending.length > 0) {
      setMessages((prev) =>
        prev.map((m) => (m.from === 'user' && m.status === 'sending' ? { ...m, status: 'sent' } : m))
      );
    }

    return () => {
      active = false;
      t.disconnect();
      transport.current = null;
    };
  }, [loaded, userName]);

  // 3. Save after every change
  useEffect(() => {
    if (!loaded || !userId) return;
    saveMessages(userId, messages);
  }, [messages, loaded, userId]);

  // ----- typing (sent to the transport, throttled) -----
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typingSent = useRef(false);

  const stopTyping = useCallback(() => {
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = null;
    if (typingSent.current) {
      typingSent.current = false;
      transport.current?.setTyping(false);
    }
  }, []);

  const notifyTyping = useCallback(() => {
    if (!typingSent.current) {
      typingSent.current = true;
      transport.current?.setTyping(true);
    }
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(stopTyping, 2000);
  }, [stopTyping]);

  useEffect(() => stopTyping, [stopTyping]);

  // ----- sending -----
  const deliver = useCallback(async (message: ChatMessage) => {
    try {
      if (!transport.current) throw new Error('Not connected');
      await transport.current.send(message);
      setMessages((prev) => applyStatus(prev, message.id, 'sent'));
    } catch {
      setMessages((prev) => applyStatus(prev, message.id, 'failed'));
    }
  }, []);

  const send = useCallback(
    (text: string) => {
      const clean = text.trim();
      if (!clean) return;
      stopTyping();
      const message: ChatMessage = {
        id: newMessageId(),
        from: 'user',
        text: clean,
        createdAt: Date.now(),
        status: 'sending',
      };
      setMessages((prev) => [...prev, message]);
      deliver(message);
    },
    [deliver, stopTyping]
  );

  const retry = useCallback(
    (id: string) => {
      const message = messagesRef.current.find((m) => m.id === id);
      if (!message) return;
      setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, status: 'sending' } : m)));
      deliver(message);
    },
    [deliver]
  );

  // ----- demo + housekeeping -----
  const toggleAgentOnline = useCallback(() => {
    transport.current?.setAgentOnline?.(!agentOnline);
  }, [agentOnline]);

  const clear = useCallback(async () => {
    if (!userId) return;
    await clearMessages(userId);
    setMessages([]);
  }, [userId]);

  return {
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
  };
}