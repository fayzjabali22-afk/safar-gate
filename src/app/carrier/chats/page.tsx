import ChatView from '@/components/views/chat-view';

// [SC-289] Carrier Explicit Route: /carrier/chats
// This avoids collision with the traveler's /chats route
export default function CarrierChatsPage() {
  return <ChatView />;
}
