import type { Metadata } from 'next';
import { ChatBubblePage } from '@/components/landing/chat-bubble-page';

export const metadata: Metadata = {
  title: 'Chat Bubbles — JWOKTA',
  description: 'Browse floating chat bubble designs for your chatbots.',
};

export default function DashboardChatBubblesPage() {
  return <ChatBubblePage embedded />;
}
