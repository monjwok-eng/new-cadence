import { NextRequest, NextResponse } from 'next/server';
import { isValidEmailAddress, sendResendEmail } from '@/lib/email-server';

const ALLOWED_COMPANY_SIZES = new Set([
  '1-10',
  '11-20',
  '21-99',
  '100-500',
  '500+',
]);

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  const companySize = typeof body.companySize === 'string' ? body.companySize.trim() : '';
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  const isAgency = Boolean(body.isAgency);

  if (name.length < 2 || name.length > 120) {
    return NextResponse.json(
      { error: 'Please enter your full name.' },
      { status: 400 }
    );
  }

  if (!isValidEmailAddress(email)) {
    return NextResponse.json(
      { error: 'Please enter a valid work email address.' },
      { status: 400 }
    );
  }

  if (phone) {
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 18 || phone.length > 40) {
      return NextResponse.json(
        { error: 'Please enter a valid phone number.' },
        { status: 400 }
      );
    }
  }

  if (companySize && !ALLOWED_COMPANY_SIZES.has(companySize)) {
    return NextResponse.json(
      { error: 'Please select a valid company size.' },
      { status: 400 }
    );
  }

  if (message.length > 2000) {
    return NextResponse.json(
      { error: 'Message is too long (maximum 2,000 characters).' },
      { status: 400 }
    );
  }

  const referenceId = `DEMO-${Date.now().toString(36).toUpperCase()}`;
  const notifyTarget =
    process.env.ENTERPRISE_DEMO_EMAIL?.trim() ||
    process.env.RESEND_FROM_EMAIL?.trim() ||
    '';

  if (notifyTarget && isValidEmailAddress(notifyTarget)) {
    const rows: Array<[string, string]> = [
      ['Reference', referenceId],
      ['Full name', name],
      ['Work email', email],
      ['Phone number', phone || 'Not provided'],
      ['Company size', companySize ? `${companySize} employees` : 'Not specified'],
      ['Agency', isAgency ? 'Yes' : 'No'],
      ['Message', message || 'No additional notes provided'],
    ];

    const htmlRows = rows
      .map(
        ([label, val]) =>
          `<tr><td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;color:#6b7280;font-size:13px;font-weight:600;width:130px;">${escapeHtml(label)}</td><td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;color:#111827;font-size:14px;">${escapeHtml(val)}</td></tr>`
      )
      .join('');

    await sendResendEmail({
      to: [notifyTarget],
      subject: `Enterprise demo request from ${name} (${companySize || 'Team'})`,
      replyTo: email,
      html: `<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#ffffff;border:1px solid #e5e7eb;border-radius:12px;"><h2 style="margin:0 0 8px;font-size:18px;color:#111827;">New Enterprise Demo Request</h2><table style="width:100%;border-collapse:collapse;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;margin-top:12px;">${htmlRows}</table></div>`,
      text: rows.map(([label, val]) => `${label}: ${val}`).join('\n'),
    }).catch(() => {});
  }

  return NextResponse.json({
    success: true,
    referenceId,
    submittedAt: new Date().toISOString(),
  });
}
