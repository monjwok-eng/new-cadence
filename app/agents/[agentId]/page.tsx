import React, { Suspense } from 'react';
import { ChatbotWorkspaceView } from '@/components/agents/chatbot-workspace-view';
import { AgentWorkspacePageSkeleton } from '@/components/agents/agent-dashboard-skeleton';

export default async function AgentWorkspacePage({
  params,
}: {
  params: Promise<{ agentId: string }>;
}) {
  const { agentId } = await params;

  return (
    <Suspense fallback={<AgentWorkspacePageSkeleton />}>
      <ChatbotWorkspaceView agentId={agentId} />
    </Suspense>
  );
}
