const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DEFAULT_APP_ORIGIN =
  process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, '') ||
  process.env.APP_URL?.replace(/\/$/, '') ||
  'https://new-cadence-abvmp85aw-monjwok-engs-projects.vercel.app';

export interface SendResendEmailResult {
  sent: boolean;
  id?: string;
  error?: string;
}

export function isValidEmailAddress(email: unknown): email is string {
  return (
    typeof email === 'string' &&
    email.trim().length >= 3 &&
    email.trim().length <= 200 &&
    EMAIL_RE.test(email.trim())
  );
}

export function filterValidEmails(emails?: unknown[]): string[] {
  if (!Array.isArray(emails)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of emails) {
    if (isValidEmailAddress(item)) {
      const normalized = item.trim().toLowerCase();
      if (!seen.has(normalized)) {
        seen.add(normalized);
        out.push(normalized);
        if (out.length >= 20) break;
      }
    }
  }
  return out;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeHeaderText(value: string, maxLen: number): string {
  return value.replace(/[\r\n<>]/g, ' ').trim().slice(0, maxLen);
}

export async function sendResendEmail(params: {
  to: string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
}): Promise<SendResendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return { sent: false, error: 'RESEND_API_KEY is not configured.' };
  }

  const recipients = filterValidEmails(params.to);
  if (recipients.length === 0) {
    return { sent: false, error: 'No valid email recipients provided.' };
  }

  const fromAddress =
    process.env.RESEND_FROM_EMAIL?.trim() || 'Cadence <onboarding@resend.dev>';

  const payload: Record<string, unknown> = {
    from: fromAddress,
    to: recipients,
    subject: sanitizeHeaderText(params.subject, 200) || 'Notification from Cadence',
    html: params.html,
    text: params.text,
  };

  if (isValidEmailAddress(params.replyTo)) {
    payload.reply_to = params.replyTo.trim();
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const data = (await res.json().catch(() => ({}))) as {
      id?: string;
      message?: string;
      name?: string;
    };

    if (!res.ok) {
      return {
        sent: false,
        error: data.message || data.name || `Resend error (${res.status})`,
      };
    }

    return { sent: true, id: data.id };
  } catch (err) {
    return {
      sent: false,
      error: err instanceof Error ? err.message : 'Unable to reach Resend API.',
    };
  }
}

export async function sendLeadNotificationEmail(params: {
  to: string[];
  agentId: string;
  agentName: string;
  visitorName: string;
  visitorEmail: string;
  visitorPhone?: string;
  company?: string;
  inquirySummary?: string;
  sourcePageUrl?: string;
  replyTo?: string;
  isSupportNotice?: boolean;
}) {
  const leadsUrl = `${DEFAULT_APP_ORIGIN}/agents/${encodeURIComponent(params.agentId)}?tab=leads`;
  const heading = params.isSupportNotice ? 'Support Team Notice' : 'New Lead Captured';
  const intro = params.isSupportNotice
    ? `A visitor shared their contact details and requested follow-up via <strong>${escapeHtml(params.agentName)}</strong>.`
    : `A visitor submitted contact details via <strong>${escapeHtml(params.agentName)}</strong>.`;
  const subject = params.isSupportNotice
    ? `Support notice for ${sanitizeHeaderText(params.agentName, 80)} from ${sanitizeHeaderText(params.visitorName, 60)}`
    : `New lead captured by ${sanitizeHeaderText(params.agentName, 80)}: ${sanitizeHeaderText(params.visitorName, 60)}`;

  const rows: Array<[string, string]> = [
    ['Chatbot', params.agentName],
    ['Visitor Name', params.visitorName],
    ['Visitor Email', params.visitorEmail],
  ];
  if (params.visitorPhone) rows.push(['Phone', params.visitorPhone]);
  if (params.company) rows.push(['Company', params.company]);
  if (params.sourcePageUrl) rows.push(['Page URL', params.sourcePageUrl]);
  if (params.inquirySummary) rows.push(['Summary', params.inquirySummary]);

  const htmlRows = rows
    .map(
      ([label, val]) =>
        `<tr><td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;color:#6b7280;font-size:13px;font-weight:600;width:130px;">${escapeHtml(label)}</td><td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;color:#111827;font-size:14px;">${escapeHtml(val)}</td></tr>`
    )
    .join('');

  const html = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#ffffff;border:1px solid #e5e7eb;border-radius:12px;">
      <h2 style="margin:0 0 8px;font-size:18px;color:#111827;">${heading}</h2>
      <p style="margin:0 0 16px;font-size:14px;color:#4b5563;">${intro}</p>
      <table style="width:100%;border-collapse:collapse;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;">${htmlRows}</table>
      <div style="margin-top:20px;">
        <a href="${escapeHtml(leadsUrl)}" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:10px 18px;border-radius:8px;">View Leads in Cadence</a>
      </div>
    </div>
  `;

  const text = [
    `${heading} (${params.agentName})`,
    ...rows.map(([label, val]) => `${label}: ${val}`),
    `View leads: ${leadsUrl}`,
  ].join('\n');

  return sendResendEmail({
    to: params.to,
    subject,
    html,
    text,
    replyTo: params.replyTo,
  });
}

export async function sendEscalationNotificationEmail(params: {
  to: string[];
  agentId: string;
  agentName: string;
  sessionId: string;
  hostDomain: string;
  triggerLabel: string;
  replyTo?: string;
}) {
  const chatUrl = `${DEFAULT_APP_ORIGIN}/agents/${encodeURIComponent(params.agentId)}?tab=logs&chat=${encodeURIComponent(params.sessionId)}`;
  const subject = `Human support requested on ${sanitizeHeaderText(params.agentName, 80)}`;

  const html = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#ffffff;border:1px solid #e5e7eb;border-radius:12px;">
      <h2 style="margin:0 0 8px;font-size:18px;color:#111827;">Human Support Escalation</h2>
      <p style="margin:0 0 16px;font-size:14px;color:#4b5563;">A website visitor requested human support on <strong>${escapeHtml(params.agentName)}</strong>.</p>
      <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;padding:12px 16px;font-size:13px;color:#374151;line-height:1.6;">
        <div><strong>Trigger:</strong> ${escapeHtml(params.triggerLabel)}</div>
        <div><strong>Website:</strong> ${escapeHtml(params.hostDomain || 'Website')}</div>
      </div>
      <div style="margin-top:20px;">
        <a href="${escapeHtml(chatUrl)}" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:10px 18px;border-radius:8px;">Open Conversation</a>
      </div>
    </div>
  `;

  const text = [
    `Human Support Requested on ${params.agentName}`,
    `Trigger: ${params.triggerLabel}`,
    `Website: ${params.hostDomain || 'Website'}`,
    `Open conversation: ${chatUrl}`,
  ].join('\n');

  return sendResendEmail({
    to: params.to,
    subject,
    html,
    text,
    replyTo: params.replyTo,
  });
}

export async function sendNewConversationNotificationEmail(params: {
  to: string[];
  agentId: string;
  agentName: string;
  sessionId: string;
  hostDomain: string;
  replyTo?: string;
}) {
  const chatUrl = `${DEFAULT_APP_ORIGIN}/agents/${encodeURIComponent(params.agentId)}?tab=logs&chat=${encodeURIComponent(params.sessionId)}`;
  const subject = `New conversation started on ${sanitizeHeaderText(params.agentName, 80)}`;

  const html = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#ffffff;border:1px solid #e5e7eb;border-radius:12px;">
      <h2 style="margin:0 0 8px;font-size:18px;color:#111827;">New Visitor Conversation</h2>
      <p style="margin:0 0 16px;font-size:14px;color:#4b5563;">A visitor started a new conversation with <strong>${escapeHtml(params.agentName)}</strong> on <strong>${escapeHtml(params.hostDomain || 'Website')}</strong>.</p>
      <div style="margin-top:20px;">
        <a href="${escapeHtml(chatUrl)}" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:10px 18px;border-radius:8px;">View Conversation</a>
      </div>
    </div>
  `;

  const text = [
    `New Visitor Conversation on ${params.agentName}`,
    `Website: ${params.hostDomain || 'Website'}`,
    `View conversation: ${chatUrl}`,
  ].join('\n');

  return sendResendEmail({
    to: params.to,
    subject,
    html,
    text,
    replyTo: params.replyTo,
  });
}

export async function sendWorkspaceInviteEmail(params: {
  to: string;
  workspaceName: string;
  inviterName: string;
  role: 'admin' | 'member';
  replyTo?: string;
}) {
  const joinUrl = `${DEFAULT_APP_ORIGIN}/signup`;
  const subject = `You're invited to join ${sanitizeHeaderText(params.workspaceName, 80)} on Cadence`;

  const html = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#ffffff;border:1px solid #e5e7eb;border-radius:12px;">
      <h2 style="margin:0 0 8px;font-size:18px;color:#111827;">Workspace Invitation</h2>
      <p style="margin:0 0 16px;font-size:14px;color:#4b5563;"><strong>${escapeHtml(params.inviterName)}</strong> invited you to join <strong>${escapeHtml(params.workspaceName)}</strong> as a <strong>${escapeHtml(params.role)}</strong>.</p>
      <div style="margin-top:20px;">
        <a href="${escapeHtml(joinUrl)}" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:10px 18px;border-radius:8px;">Accept Invitation</a>
      </div>
    </div>
  `;

  const text = [
    `${params.inviterName} invited you to join ${params.workspaceName} on Cadence as a ${params.role}.`,
    `Sign up or sign in here: ${joinUrl}`,
  ].join('\n');

  return sendResendEmail({
    to: [params.to],
    subject,
    html,
    text,
    replyTo: params.replyTo,
  });
}

export async function sendTranscriptToVisitorEmail(params: {
  to: string;
  agentName: string;
  messages: Array<{ speaker: 'user' | 'assistant' | 'system'; content: string }>;
  replyTo?: string;
}) {
  const subject = `Your conversation transcript with ${sanitizeHeaderText(params.agentName, 80)}`;

  const htmlMessages = params.messages
    .map((m) => {
      const label =
        m.speaker === 'user'
          ? 'You'
          : m.speaker === 'system'
            ? 'System'
            : params.agentName;
      const bg =
        m.speaker === 'user'
          ? '#eff6ff'
          : m.speaker === 'system'
            ? '#f9fafb'
            : '#f3f4f6';
      return `<div style="margin-bottom:10px;padding:10px 14px;border-radius:10px;background:${bg};"><div style="font-size:11px;font-weight:700;color:#4b5563;margin-bottom:4px;">${escapeHtml(label)}</div><div style="font-size:14px;color:#111827;white-space:pre-wrap;">${escapeHtml(m.content)}</div></div>`;
    })
    .join('');

  const html = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:580px;margin:0 auto;padding:24px;background:#ffffff;border:1px solid #e5e7eb;border-radius:12px;">
      <h2 style="margin:0 0 8px;font-size:18px;color:#111827;">Conversation Transcript</h2>
      <p style="margin:0 0 18px;font-size:14px;color:#4b5563;">Here is a copy of your conversation with <strong>${escapeHtml(params.agentName)}</strong>.</p>
      <div>${htmlMessages}</div>
    </div>
  `;

  const text = params.messages
    .map((m) => {
      const label =
        m.speaker === 'user'
          ? 'You'
          : m.speaker === 'system'
            ? 'System'
            : params.agentName;
      return `${label}: ${m.content}`;
    })
    .join('\n\n');

  return sendResendEmail({
    to: [params.to],
    subject,
    html,
    text,
    replyTo: params.replyTo,
  });
}
