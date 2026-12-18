import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { isValidEmailAddress, sendResendEmail } from '@/lib/email-server';

const COOKIE_NAME = 'cadence_verify_code';
const CODE_TTL_MS = 10 * 60 * 1000; // 10 minutes

function getSecret(): string {
  return (
    process.env.AUTH_SESSION_SECRET ||
    process.env.FIREBASE_PRIVATE_KEY ||
    process.env.RESEND_API_KEY ||
    'cadence-verify-code-fallback-secret'
  );
}

function signPayload(payloadB64: string): string {
  return createHmac('sha256', getSecret()).update(payloadB64).digest('base64url');
}

function hashCode(email: string, code: string): string {
  return createHmac('sha256', getSecret())
    .update(`${email.trim().toLowerCase()}:${code.trim()}`)
    .digest('hex');
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      action?: string;
      email?: string;
      code?: string;
    };

    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!isValidEmailAddress(email)) {
      return NextResponse.json({ error: 'Valid email is required.' }, { status: 400 });
    }

    if (body.action === 'send') {
      const code = String(randomInt(100000, 999999));
      const exp = Date.now() + CODE_TTL_MS;
      const payload = {
        email,
        codeHash: hashCode(email, code),
        exp,
      };
      const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
      const sig = signPayload(payloadB64);

      const emailResult = await sendResendEmail({
        to: [email],
        subject: `${code} is your Cadence verification code`,
        html: `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; color: #171717;">
            <h2 style="margin: 0 0 12px; font-size: 20px; font-weight: 600;">Verify your email</h2>
            <p style="margin: 0 0 20px; font-size: 14px; color: #525252; line-height: 1.5;">
              Enter this 6-digit verification code in Cadence to continue to your workspace:
            </p>
            <div style="background: #f5f5f5; border: 1px solid #e5e5e5; border-radius: 10px; padding: 16px; text-align: center; font-size: 28px; font-weight: 700; letter-spacing: 6px; font-family: monospace; color: #171717;">
              ${code}
            </div>
            <p style="margin: 20px 0 0; font-size: 12px; color: #737373;">
              This code expires in 10 minutes. If you didn't request this, you can safely ignore this email.
            </p>
          </div>
        `,
        text: `Your Cadence verification code is: ${code}\n\nThis code expires in 10 minutes.`,
      });

      if (!emailResult.sent) {
        return NextResponse.json(
          { error: emailResult.error || 'Unable to send verification code email.' },
          { status: 500 }
        );
      }

      const res = NextResponse.json({ sent: true });
      res.cookies.set(COOKIE_NAME, `${payloadB64}.${sig}`, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: Math.floor(CODE_TTL_MS / 1000),
      });
      return res;
    }

    if (body.action === 'verify') {
      const code = typeof body.code === 'string' ? body.code.replace(/\D/g, '') : '';
      if (code.length !== 6) {
        return NextResponse.json({ error: 'Enter the 6-digit verification code.' }, { status: 400 });
      }

      const cookieVal = req.cookies.get(COOKIE_NAME)?.value || '';
      const [payloadB64, sig] = cookieVal.split('.');
      if (!payloadB64 || !sig) {
        return NextResponse.json(
          { error: 'Verification code expired or not found. Please resend a new code.' },
          { status: 400 }
        );
      }

      const expectedSig = signPayload(payloadB64);
      const sigBuf = Buffer.from(sig);
      const expectedBuf = Buffer.from(expectedSig);
      if (sigBuf.length !== expectedBuf.length || !timingSafeEqual(sigBuf, expectedBuf)) {
        return NextResponse.json({ error: 'Invalid verification session.' }, { status: 400 });
      }

      const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
        email?: string;
        codeHash?: string;
        exp?: number;
      };

      if (!parsed.exp || Date.now() > parsed.exp) {
        return NextResponse.json(
          { error: 'Verification code expired. Please request a new code.' },
          { status: 400 }
        );
      }

      if (parsed.email !== email) {
        return NextResponse.json({ error: 'Email mismatch.' }, { status: 400 });
      }

      const actualHash = hashCode(email, code);
      const hashBuf = Buffer.from(actualHash, 'hex');
      const expectedHashBuf = Buffer.from(parsed.codeHash || '', 'hex');
      if (hashBuf.length !== expectedHashBuf.length || !timingSafeEqual(hashBuf, expectedHashBuf)) {
        return NextResponse.json({ error: 'Incorrect verification code.' }, { status: 400 });
      }

      const res = NextResponse.json({ verified: true });
      res.cookies.delete(COOKIE_NAME);
      return res;
    }

    return NextResponse.json({ error: 'Invalid action.' }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Verification request failed.' },
      { status: 500 }
    );
  }
}
