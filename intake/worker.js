// Intake Worker for alexjkal.com/start.html
// Receives the project form, emails Alexander the details, and sends the
// sender a confirmation. Email goes through Resend (https://resend.com).
//
// Settings (Cloudflare dashboard > this Worker > Settings > Variables and Secrets):
//   RESEND_API_KEY  secret  Resend API key with sending access
//   NOTIFY_TO       secret  Where new leads are sent (your inbox)
//   FROM            text    e.g. Alexander Kal <hello@alexjkal.com>  (must be on a domain verified in Resend)
//   REPLY_TO        text    e.g. hello@alexjkal.com  (where the sender's replies go)

const ALLOWED_ORIGINS = ['https://alexjkal.com', 'https://www.alexjkal.com'];
const LOOKING = {
  project: 'Help with a security project or engagement',
  brand: 'A brand partnership, sponsorship, or media request',
  advice: 'Career advice, mentoring, or a quick question',
  other: 'Something else',
};
const YOUTUBE = 'https://www.youtube.com/@kaltechnology';

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const cors = {
      'Access-Control-Allow-Origin': ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Vary': 'Origin',
    };
    const reply = (status, body) =>
      new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'POST') return reply(405, { error: 'Use POST.' });
    if (!ALLOWED_ORIGINS.includes(origin)) return reply(403, { error: 'Not allowed.' });

    let data;
    try {
      data = await request.json();
    } catch {
      return reply(400, { error: 'Send JSON.' });
    }

    // Bots fill the hidden field; people never see it. Pretend it worked.
    if (data.company_site) return reply(200, { ok: true });

    const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
    const lead = {
      name: text(data.name, 100),
      email: text(data.email, 200),
      link: text(data.link, 300),
      looking: LOOKING[data.looking] ? data.looking : '',
      role: text(data.role, 60),
      size: text(data.size, 30),
      needs: Array.isArray(data.needs) ? data.needs.map((n) => text(n, 60)).filter(Boolean).slice(0, 8) : [],
      why: text(data.why, 3000),
      timeline: text(data.timeline, 30),
      budget: text(data.budget, 30),
      decision: text(data.decision, 30),
      question: text(data.question, 3000),
      details: text(data.details, 3000),
      brand: text(data.brand, 120),
      partnership: Array.isArray(data.partnership) ? data.partnership.map((n) => text(n, 60)).filter(Boolean).slice(0, 8) : [],
      pitch: text(data.pitch, 3000),
      brandTimeline: text(data.brand_timeline, 30),
      brandBudget: text(data.brand_budget, 30),
    };

    if (!lead.name || !lead.link || !lead.looking) return reply(400, { error: 'Missing required fields.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email)) return reply(400, { error: 'Invalid email.' });

    const send = (payload) =>
      fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

    // 1. The lead, to you. Hitting reply goes straight to them.
    const notify = await send({
      from: env.FROM,
      to: [env.NOTIFY_TO],
      reply_to: lead.email,
      subject: `New ${lead.looking} inquiry: ${lead.name}${lead.brand ? ` (${lead.brand})` : lead.size ? ` (${lead.size})` : ''}`,
      html: leadEmail(lead),
    });
    if (!notify.ok) {
      console.log('Resend notify failed', notify.status, await notify.text());
      return reply(502, { error: 'Could not send right now.' });
    }

    // 2. Confirmation to the sender. A failure here doesn't fail the submission.
    const confirm = await send({
      from: env.FROM,
      to: [lead.email],
      reply_to: env.REPLY_TO,
      subject: 'Thanks for reaching out',
      html: confirmEmail(lead),
    });
    if (!confirm.ok) console.log('Resend confirm failed', confirm.status, await confirm.text());

    return reply(200, { ok: true });
  },
};

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

function wrap(inner) {
  return `<div style="font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.6;color:#0E1726;max-width:560px">${inner}</div>`;
}

function leadEmail(l) {
  const rows = [
    ['Name', l.name],
    ['Email', l.email],
    ['Link', l.link],
    ['Looking for', LOOKING[l.looking]],
    ['Role', l.role],
    ['Company size', l.size],
    ['Needs', l.needs.join(', ')],
    ['Timeline', l.timeline],
    ['Budget', l.budget],
    ['Decision maker', l.decision],
    ['Brand', l.brand],
    ['Partnership', l.partnership.join(', ')],
    ['Timeline', l.brandTimeline],
    ['Budget', l.brandBudget],
  ].filter(([, v]) => v);
  const table = rows
    .map(([k, v]) => `<tr><td style="padding:4px 16px 4px 0;color:#5B6576;vertical-align:top">${k}</td><td style="padding:4px 0">${esc(v)}</td></tr>`)
    .join('');
  const long = [
    ['What’s driving this now', l.why],
    ['The pitch', l.pitch],
    ['Question', l.question],
    ['Details', l.details],
  ]
    .filter(([, v]) => v)
    .map(([k, v]) => `<p style="margin:20px 0 4px;font-weight:700">${k}</p><p style="margin:0;white-space:pre-wrap">${esc(v)}</p>`)
    .join('');
  return wrap(`<table style="border-collapse:collapse">${table}</table>${long}<p style="margin-top:24px;color:#5B6576;font-size:13px">Reply to this email to answer ${esc(l.name)} directly.</p>`);
}

function confirmEmail(l) {
  // Only a plain first name goes to the sender, so the form can't be used to mail arbitrary text.
  const first = (l.name.split(/\s+/)[0].match(/^[\p{L}'’-]{1,30}$/u) || [''])[0];
  const hi = first ? `Hi ${esc(first)},` : 'Hi there,';
  const body =
    l.looking === 'advice'
      ? `<p>Thanks for reaching out. I don’t take one-off advice calls, but I share most of what I know for free on <a href="${YOUTUBE}" style="color:#B86E24">my YouTube channel</a>. If your note needs a reply, I’ll get back to you.</p>`
      : l.looking === 'brand'
      ? `<p>Thanks for thinking of me. I only partner with brands I’d stand behind, and I read every request. If it’s a fit, you’ll hear from me within 2 business days.</p>`
      : `<p>Thanks for telling me about your project. I read every one, and if it’s a fit, you’ll hear from me within 2 business days to set up a time to talk.</p>`;
  return wrap(
    `<p>${hi}</p>${body}<p>Alexander Kal<br><a href="https://alexjkal.com" style="color:#B86E24">alexjkal.com</a></p>`
  );
}
