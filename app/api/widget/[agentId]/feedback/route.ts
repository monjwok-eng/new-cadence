import { NextRequest, NextResponse } from 'next/server';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { fetchPublicWidgetConfig } from '@/lib/rag-server';
import { FeedbackVoteValue } from '@/lib/types';
import {
  extractHostname,
  isDomainAllowed,
  widgetCorsHeaders,
  widgetOptionsResponse,
} from '@/lib/widget-domain';

export async function OPTIONS() {
  return widgetOptionsResponse();
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ agentId: string }> }
) {
  try {
    const { agentId } = await context.params;
    const body = await req.json();

    const sessionId =
      typeof body?.sessionId === 'string' &&
      /^[a-zA-Z0-9_-]{16,90}$/.test(body.sessionId.trim())
        ? body.sessionId.trim()
        : '';
    const turnKeyRaw =
      typeof body?.turnKey === 'string'
        ? body.turnKey.trim().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64)
        : '';
    const vote: FeedbackVoteValue =
      body?.vote === 'up' || body?.vote === 'down' || body?.vote === 'cleared'
        ? body.vote
        : 'down';
    const userQuestion =
      typeof body?.userQuestion === 'string' ? body.userQuestion.trim().slice(0, 2000) : '';
    const assistantReply =
      typeof body?.assistantReply === 'string'
        ? body.assistantReply.trim().slice(0, 4000)
        : '';
    const reason =
      typeof body?.reason === 'string' ? body.reason.trim().slice(0, 1000) : '';
    const hostParam = typeof body?.host === 'string' ? body.host : '';

    if (!agentId || !/^[a-zA-Z0-9_-]{1,128}$/.test(agentId)) {
      return NextResponse.json(
        { error: 'Invalid chatbot ID.' },
        { status: 400, headers: widgetCorsHeaders() }
      );
    }

    if (!sessionId || !turnKeyRaw) {
      return NextResponse.json(
        { error: 'Missing valid sessionId or turnKey.' },
        { status: 400, headers: widgetCorsHeaders() }
      );
    }

    if (!userQuestion || !assistantReply) {
      return NextResponse.json(
        { error: 'Missing question or assistant reply context.' },
        { status: 400, headers: widgetCorsHeaders() }
      );
    }

    const widget = await fetchPublicWidgetConfig(agentId);
    if (!widget) {
      return NextResponse.json(
        { success: true, saved: false, code: 'widget_not_synced' },
        { headers: widgetCorsHeaders() }
      );
    }

    const originHeader = req.headers.get('origin') || req.headers.get('referer');
    const appHost = req.headers.get('host');
    if (!isDomainAllowed(widget.allowedDomains, hostParam, originHeader, appHost)) {
      return NextResponse.json(
        { error: 'Origin domain not permitted for this chatbot.' },
        { status: 403, headers: widgetCorsHeaders() }
      );
    }

    const cleanHost = (
      extractHostname(hostParam) ||
      extractHostname(originHeader) ||
      'website'
    ).slice(0, 253);

    const feedbackId = `fb_${sessionId}_${turnKeyRaw}`.slice(0, 128);
    const ref = doc(db, 'public_widget_feedback', feedbackId);

    try {
      const existingSnap = await getDoc(ref);
      if (!existingSnap.exists()) {
        await setDoc(ref, {
          id: feedbackId,
          sessionId,
          workspaceId: widget.workspaceId,
          workspaceOwnerId: widget.workspaceOwnerId,
          agentId: widget.id,
          agentName: widget.name.slice(0, 120) || 'AI Chatbot',
          hostDomain: cleanHost,
          turnKey: turnKeyRaw,
          vote,
          userQuestion,
          assistantReply,
          ...(reason ? { reason } : {}),
          status: 'open',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const existingData = existingSnap.data();
        if (existingData?.status === 'open') {
          await updateDoc(ref, {
            vote,
            ...(reason ? { reason } : {}),
            updatedAt: serverTimestamp(),
          });
        }
      }

      return NextResponse.json(
        {
          success: true,
          saved: true,
          feedbackId,
          vote,
        },
        { headers: widgetCorsHeaders() }
      );
    } catch (fsErr) {
      const code = (fsErr as { code?: string })?.code;
      if (code === 'permission-denied') {
        return NextResponse.json(
          {
            success: true,
            saved: false,
            code: 'rules_pending_deploy',
            feedbackId,
            vote,
          },
          { headers: widgetCorsHeaders() }
        );
      }
      throw fsErr;
    }
  } catch (err) {
    console.error('Widget feedback API error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to save feedback.' },
      { status: 500, headers: widgetCorsHeaders() }
    );
  }
}
