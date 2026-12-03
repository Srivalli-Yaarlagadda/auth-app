import { newMessageId } from './chatStorage';
import { AGENT, ChatEvent, ChatMessage, ChatTransport } from './chatTypes';

type Timer = ReturnType<typeof setTimeout>;

const FALLBACKS: string[][] = [
  ['Thanks for letting me know. Could you share a few more details so I can help properly?'],
  ["Got it, I'm checking this for you. Which screen were you on when it happened?"],
  ['Understood. Does this happen every time, or only sometimes?'],
];

// Simple keyword-based replies. A real agent would be a person or a bot on the server.
function replyFor(text: string, firstName: string, turn: number): string[] {
  const t = text.toLowerCase().trim();
  const has = (...words: string[]) => words.some((w) => t.includes(w));

  if (/^(hi|hello|hey|good (morning|afternoon|evening))\b/.test(t)) {
    return [`Hi ${firstName}! 👋 How can I help you today?`];
  }
  if (has('thank')) return ["You're welcome! 😊 Is there anything else I can help you with?"];
  if (has('bye', "that's all", 'that is all',"get lost")) return ['Happy to help! Have a great day 👋'];
  if (has('password', 'login', 'log in', 'sign in', 'forgot')) {
    return [
      'You can change your password from Profile → Change password.',
      "If you can't log in, use “Forgot password?” on the login screen to start a reset.",
    ];
  }
  if (has('notification', 'reminder', 'alert', 'pop')) {
    return [
      'Open Profile → Notifications to turn reminders on and choose a time.',
      "If nothing appears, check that notifications are allowed for the app in your phone's settings.",
    ];
  }
  if (has('map', 'location', 'office', 'route', 'navigation', 'gps')) {
    return [
      'Set your office from Dashboard → Go to office, then allow location access.',
      'Make sure GPS is on, then tap Refresh on the map to get a fresh route.',
    ];
  }
  if (has('lock', 'biometric', 'fingerprint', 'face id', 'security')) {
    return ['App lock and biometrics are in your Security settings. You can pick a 30-second or 1-minute lock delay there.'];
  }
  if (has('task', 'due', 'calendar')) {
    return ['Tasks with a due date show up in the Calendar tab. Tap a day to see them, and use + to add a new one.'];
  }
  if (has('resume', 'cv')) {
    return ["Happy to help with the resume builder. Tell me which step you're stuck on."];
  }
  if (has('human', 'agent', 'person', 'someone')) {
    return ["You're chatting with the support team right now. Tell me what's going on and I'll help."];
  }
  if (has('bug', 'crash', 'error', 'not working', "doesn't work", 'issue', 'problem', 'broken')) {
    return [
      'Sorry about that! Could you tell me what you were doing when it happened?',
      'The exact error text or what you saw on screen helps a lot.',
    ];
  }
  return FALLBACKS[turn % FALLBACKS.length];
}

export function createMockSupportTransport(userName: string): ChatTransport {
  const firstName = userName.trim().split(' ')[0] || 'there';

  let emit: (event: ChatEvent) => void = () => {};
  let connected = false;
  let online = true;
  let busy = false; // the agent is currently handling a conversation turn
  let autoReplied = false; // one auto-reply per offline period
  let turn = 0;
  let queue: ChatMessage[] = []; // messages waiting for the agent
  const timers = new Set<Timer>();

  const later = (ms: number, fn: () => void) => {
    const id = setTimeout(() => {
      timers.delete(id);
      if (connected) fn();
    }, ms);
    timers.add(id);
  };

  const agentSays = (text: string) =>
    emit({
      type: 'message',
      message: { id: newMessageId(), from: 'agent', text, createdAt: Date.now() },
    });

  // Shows typing, then sends each line one after another
  const speak = (lines: string[], done: () => void) => {
    if (lines.length === 0) {
      done();
      return;
    }
    if (!online) {
      emit({ type: 'typing', typing: false });
      done();
      return;
    }
    const [line, ...rest] = lines;
    emit({ type: 'typing', typing: true });
    later(Math.min(4200, Math.max(1100, 700 + line.length * 24)), () => {
      emit({ type: 'typing', typing: false });
      if (online) agentSays(line);
      later(450, () => speak(rest, done));
    });
  };

  const giveBack = (batch: ChatMessage[]) => {
    queue = [...batch, ...queue];
    busy = false;
  };

  // delivered -> read -> typing -> reply
  const processQueue = () => {
    if (!connected || !online || busy || queue.length === 0) return;
    busy = true;
    const batch = queue;
    queue = [];

    later(600, () => {
      if (!online) {
        giveBack(batch);
        return;
      }
      batch.forEach((m) => emit({ type: 'status', id: m.id, status: 'delivered' }));

      later(900, () => {
        if (!online) {
          giveBack(batch);
          return;
        }
        batch.forEach((m) => emit({ type: 'status', id: m.id, status: 'read' }));

        later(500, () => {
          const last = batch[batch.length - 1];
          speak(replyFor(last.text, firstName, turn++), () => {
            busy = false;
            processQueue(); // more messages may have arrived meanwhile
          });
        });
      });
    });
  };

  return {
    connect(onEvent, info) {
      emit = onEvent;
      connected = true;
      queue = info.pending.filter((m) => m.from === 'user');

      later(700, () => {
        emit({ type: 'presence', online });
        if (info.isNewConversation && online) {
          later(600, () =>
            speak(
              [`Hi ${firstName}! 👋 I'm ${AGENT.name} from the support team.`, 'How can I help you today?'],
              () => {}
            )
          );
        }
        processQueue();
      });
    },

    disconnect() {
      connected = false;
      busy = false;
      timers.forEach((id) => clearTimeout(id));
      timers.clear();
    },

    async send(message) {
      await new Promise<void>((resolve) => setTimeout(resolve, 250)); // network latency
      if (!connected) throw new Error('Not connected');

      queue.push(message);

      if (!online && !autoReplied) {
        autoReplied = true;
        later(900, () =>
          agentSays("We're offline right now. Your message is saved and we'll reply as soon as we're back. 🙏")
        );
      }
      processQueue();
    },

    // A real transport would send these to the server. The simulated agent ignores them.
    setTyping() {},
    markRead() {},

    // Demo control: simulate the agent going offline or coming back
    setAgentOnline(next) {
      if (next === online) return;
      online = next;
      emit({ type: 'presence', online });
      if (!online) {
        emit({ type: 'typing', typing: false });
      } else {
        autoReplied = false;
        processQueue();
      }
    },
  };
}