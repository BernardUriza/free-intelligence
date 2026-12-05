import { ChatMessage, ChatStreamingState } from "./message.js";
/**
 * ChatHook — the conversation contract the fi-glass shell consumes.
 *
 * This is the dependency-inversion spine of the chat shell: ChatWidget never
 * imports a concrete conversation hook, it consumes this interface. aurity
 * implements it with `useFIConversation`; og118 implements its own against its
 * backend. A fat contract (state + actions + streaming) → it earns a place in
 * core (unlike navigation, which is a plain callback prop).
 *
 * Generic over:
 * - `TMessage` — the message type (aurity passes its FIMessage; default ChatMessage).
 * - `TNode`    — the UI-slot node type (aurity passes React's ReactNode). Kept
 *   generic so core stays framework-agnostic (no React import).
 */
export interface ChatHook<TMessage = ChatMessage, TNode = unknown> {
  messages: TMessage[];
  loading: boolean;
  isTyping: boolean;
  loadingInitial?: boolean;
  hasMoreMessages?: boolean;
  loadingOlder?: boolean;
  streamingMessage?: string;
  streaming?: ChatStreamingState;
  sendMessage: (message: string, metadata?: object) => Promise<void>;
  sendMessageStream?: (message: string, metadata?: object) => Promise<void>;
  loadOlderMessages?: () => Promise<void>;
  clearConversation?: () => void;
  getIntroduction?: () => void;
  startConversation?: () => Promise<void>;
  sendQuickReply?: (reply: string) => Promise<void>;
  conversationState?: {
    quickReplies?: string[];
    actions?: Array<{
      type: string;
      data: unknown;
    }>;
    metadata?: Record<string, unknown>;
  };
  customEmptyState?: TNode;
  customQuickReplies?: TNode;
}