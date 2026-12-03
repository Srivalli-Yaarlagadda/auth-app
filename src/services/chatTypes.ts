export type Sender = 'user' | 'agent';
export type MessageStatus = 'sending' | 'sent' | 'delivered' | 'read' | 'failed';

export type ChatMessage = {
  id: string;
  from: Sender;
  text: string;
  createdAt: number;
  status?: MessageStatus; // only used for the user's own messages
};

// Everything the other side (the server or agent) can tell the app
export type ChatEvent =
  | { type: 'presence'; online: boolean }
  | { type: 'typing'; typing: boolean }
  | { type: 'message'; message: ChatMessage }
  | { type: 'status'; id: string; status: MessageStatus };

export type ConnectInfo = {
  isNewConversation: boolean;
  pending: ChatMessage[]; // user messages the other side has not received yet
};

// A real transport (Socket.io, Firebase, Supabase...) implements this same interface.
export interface ChatTransport {
  connect(onEvent: (event: ChatEvent) => void, info: ConnectInfo): void;
  disconnect(): void;
  send(message: ChatMessage): Promise<void>; // resolves when the server has accepted it
  setTyping(typing: boolean): void; // tell the other side that the user is typing
  markRead(messageId: string): void; // tell the other side that a message was seen
  setAgentOnline?(online: boolean): void; // demo only
}

export const AGENT = { name: 'AI Agent', role: 'Support' };