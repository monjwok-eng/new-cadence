import { NextRequest, NextResponse } from 'next/server';
import firebaseConfig from '@/firebase-applet-config.json';
import { isValidEmailAddress, sendWorkspaceInviteEmail } from '@/lib/email-server';

function isSameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return true;
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
  if (!host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const authHeader = req.headers.get('authorization');
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: token }),
      }
    );

    if (!lookupRes.ok) {
      return NextResponse.json({ error: 'Invalid session token' }, { status: 401 });
    }

    const lookupData = (await lookupRes.json()) as {
      users?: Array<{ localId?: string; email?: string; displayName?: string }>;
    };
    const caller = lookupData.users?.[0];
    if (!caller?.localId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const recipientEmail =
      typeof body?.recipientEmail === 'string' ? body.recipientEmail.trim() : '';
    const workspaceName =
      typeof body?.workspaceName === 'string' ? body.workspaceName.trim().slice(0, 120) : '';
    const role = body?.role === 'admin' ? 'admin' : 'member';
    const inviterName =
      (typeof body?.inviterName === 'string' ? body.inviterName.trim().slice(0, 120) : '') ||
      caller.displayName ||
      caller.email ||
      'A teammate';

    if (!isValidEmailAddress(recipientEmail) || !workspaceName) {
      return NextResponse.json(
        { error: 'Valid recipient email and workspace name are required.' },
        { status: 400 }
      );
    }

    const result = await sendWorkspaceInviteEmail({
      to: recipientEmail,
      workspaceName,
      inviterName,
      role,
      replyTo: caller.email,
    });

    return NextResponse.json({
      success: true,
      emailSent: result.sent,
      ...(result.error ? { notice: result.error } : {}),
    });
  } catch (err) {
    console.error('Workspace invite email error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to send invite email.' },
      { status: 500 }
    );
  }
}
