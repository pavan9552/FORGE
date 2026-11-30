import { ChatInterface } from '@/components/chat/ChatInterface';

export default function ChatPage() {
  // Full-height chat: viewport minus the shell's vertical padding (and the
  // mobile bottom navigation, which the shell already pads for).
  return (
    <div className="flex h-[calc(100dvh-var(--shell-chrome,7rem))] min-h-[420px] flex-col md:h-[calc(100dvh-4rem)]">
      <ChatInterface />
    </div>
  );
}
