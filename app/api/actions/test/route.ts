import { NextRequest, NextResponse } from 'next/server';
import firebaseConfig from '@/firebase-applet-config.json';
import { executeActionApiCall } from '@/lib/action-runner';
import { ActionHeaderEntry } from '@/lib/types';

async function verifyAuthenticatedDashboardUser(req: NextRequest): Promise<boolean> {
  const authHeader = req.headers.get('authorization');
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) return false;
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: token }),
      }
    );
    if (!res.ok) return false;
    const data = (await res.json()) as { users?: Array<{ localId?: string }> };
    return Boolean(data.users?.[0]?.localId);
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  const authorized = await verifyAuthenticatedDashboardUser(req);
  if (!authorized) {
    return NextResponse.json(
      { error: 'Authentication required to test action endpoints.' },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const apiUrl = typeof body?.apiUrl === 'string' ? body.apiUrl.trim() : '';
    const apiMethod = body?.apiMethod === 'POST' ? 'POST' : 'GET';
    const apiHeaders: ActionHeaderEntry[] = Array.isArray(body?.apiHeaders)
      ? body.apiHeaders
      : [];
    const inputArgs =
      body?.inputArgs && typeof body.inputArgs === 'object' && !Array.isArray(body.inputArgs)
        ? (body.inputArgs as Record<string, unknown>)
        : {};

    if (!apiUrl) {
      return NextResponse.json({ error: 'API URL is required.' }, { status: 400 });
    }

    const result = await executeActionApiCall({
      apiUrl,
      apiMethod,
      apiHeaders,
      inputArgs,
    });

    return NextResponse.json(result, { status: result.ok ? 200 : 400 });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        status: 400,
        data: {},
        error: err instanceof Error ? err.message : 'Unable to execute API test.',
      },
      { status: 400 }
    );
  }
}
