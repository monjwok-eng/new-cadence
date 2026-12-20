import type { Metadata } from 'next';
import { ChatBubblePage } from '@/components/landing/chat-bubble-page';

export const metadata: Metadata = {
  title: 'Chat Bubbles — Cadence',
  description: 'Browse floating chat bubble designs and pricing for your website.',
};

export default function ChatBubbleRoute() {
  return <ChatBubblePage />;
}
