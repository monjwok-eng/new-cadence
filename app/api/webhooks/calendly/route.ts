import { NextRequest, NextResponse } from 'next/server';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { fetchPublicWidgetConfig } from '@/lib/rag-server';
import {
  getCalendlyCredentials,
  verifyCalendlyWebhookSignature,
} from '@/lib/calendly-oauth';

function sanitizePlain(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.replace(/[<>]/g, '').trim().slice(0, maxLen);
}

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const { webhookSigningKey } = getCalendlyCredentials();
    const sigHeader = req.headers.get('calendly-webhook-signature');

    if (webhookSigningKey) {
      const isValid = verifyCalendlyWebhookSignature(
        rawBody,
        sigHeader,
        webhookSigningKey
      );
      if (!isValid) {
        return NextResponse.json(
          { error: 'Invalid Calendly webhook signature.' },
          { status: 401 }
        );
      }
    }

    const eventBody = JSON.parse(rawBody || '{}') as {
      event?: string;
      payload?: {
        name?: string;
        email?: string;
        text_reminder_number?: string;
        cancel_url?: string;
        reschedule_url?: string;
        scheduled_event?: {
          name?: string;
          start_time?: string;
          end_time?: string;
        };
      };
    };

    const eventType = sanitizePlain(eventBody?.event, 80);
    const inviteeName = sanitizePlain(eventBody?.payload?.name, 120);
    const inviteeEmail = sanitizePlain(eventBody?.payload?.email, 200);
    const inviteePhone = sanitizePlain(
      eventBody?.payload?.text_reminder_number,
      40
    );
    const meetingName = sanitizePlain(
      eventBody?.payload?.scheduled_event?.name,
      120
    );
    const startTime = sanitizePlain(
      eventBody?.payload?.scheduled_event?.start_time,
      80
    );

    const agentId = sanitizePlain(
      req.nextUrl.searchParams.get('agentId'),
      128
    );

    if (
      eventType === 'invitee.created' &&
      agentId &&
      /^[a-zA-Z0-9_-]{1,128}$/.test(agentId) &&
      inviteeEmail &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inviteeEmail)
    ) {
      const widget = await fetchPublicWidgetConfig(agentId);
      if (widget && widget.status === 'Active' && widget.leadCaptureEnabled) {
        const leadId = `cal_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        const now = serverTimestamp();
        const summaryParts = [
          meetingName ? `Calendly booking: ${meetingName}` : 'Calendly booking confirmed',
          startTime ? `Scheduled for ${startTime}` : '',
        ].filter(Boolean);

        const payload: Record<string, unknown> = {
          id: leadId,
          workspaceId: widget.workspaceId,
          workspaceOwnerId: widget.workspaceOwnerId,
          agentId: widget.id,
          agentName: sanitizePlain(widget.name, 120) || 'Voice Chatbot',
          visitorName: inviteeName || 'Calendly Invitee',
          visitorEmail: inviteeEmail,
          inquirySummary: summaryParts.join(' — ').slice(0, 2000),
          status: 'Qualified',
          starred: false,
          archived: false,
          createdAt: now,
          updatedAt: now,
        };
        if (inviteePhone) {
          payload.visitorPhone = inviteePhone;
        }

        // public_widget_leads rule requires status == 'New' on unauthenticated create
        payload.status = 'New';

        await setDoc(doc(db, 'public_widget_leads', leadId), payload);
      }
    }

    return NextResponse.json({ received: true, event: eventType || 'unknown' });
  } catch (err) {
    console.error('Calendly webhook error:', err);
    return NextResponse.json(
      { error: 'Unable to process Calendly webhook.' },
      { status: 400 }
    );
  }
}
