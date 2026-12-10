import { NextRequest, NextResponse } from 'next/server';
import firebaseConfig from '@/firebase-applet-config.json';
import {
  deleteCalendlyAgentRecord,
  saveCalendlyAgentRecord,
} from '@/lib/calendly-agent-store';

async function verifyFirebaseBearer(req: NextRequest): Promise<string | null> {
  const authHeader = req.headers.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) return null;

  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(
        firebaseConfig.apiKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: token }),
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      users?: Array<{ localId?: string }>;
    };
    return data.users?.[0]?.localId || null;
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  const uid = await verifyFirebaseBearer(req);
  if (!uid) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const agentId = typeof body.agentId === 'string' ? body.agentId.trim() : '';
    const sealedToken =
      typeof body.sealedToken === 'string' ? body.sealedToken.trim() : '';
    const eventTypeUri =
      typeof body.eventTypeUri === 'string' ? body.eventTypeUri.trim() : '';
    const eventTypeName =
      typeof body.eventTypeName === 'string' ? body.eventTypeName.trim() : '';
    const eventTypeDuration =
      typeof body.eventTypeDuration === 'number' &&
      Number.isFinite(body.eventTypeDuration) &&
      body.eventTypeDuration > 0
        ? Math.round(body.eventTypeDuration)
        : 30;
    const schedulingUrl =
      typeof body.schedulingUrl === 'string' ? body.schedulingUrl.trim() : '';

    if (!agentId || (!sealedToken && !schedulingUrl)) {
      return NextResponse.json(
        { error: 'Missing required agent Calendly fields.' },
        { status: 400 }
      );
    }

    saveCalendlyAgentRecord({
      agentId,
      ...(sealedToken ? { sealedToken } : {}),
      ...(eventTypeUri ? { eventTypeUri } : {}),
      ...(eventTypeName ? { eventTypeName } : {}),
      eventTypeDuration,
      ...(schedulingUrl ? { schedulingUrl } : {}),
    });

    return NextResponse.json({ ok: true, agentId });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to register Calendly session.' },
      { status: 400 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const uid = await verifyFirebaseBearer(req);
  if (!uid) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const agentId = typeof body.agentId === 'string' ? body.agentId.trim() : '';
    if (!agentId) {
      return NextResponse.json({ error: 'Missing agentId.' }, { status: 400 });
    }
    deleteCalendlyAgentRecord(agentId);
    return NextResponse.json({ ok: true, agentId });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to clear Calendly session.' },
      { status: 400 }
    );
  }
}
