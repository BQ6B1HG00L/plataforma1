const express = require('express');
const path = require('path');

const sgMail = require('@sendgrid/mail');
const { google } = require('googleapis');
const Twilio = require('twilio');

const app = express();
const PORT = process.env.PORT || 8080;

app.use(express.json());
app.use(express.static(path.join(__dirname, '..')));

// Configure SendGrid if key present
if (process.env.SENDGRID_API_KEY) {
  try {
    sgMail.setApiKey(process.env.SENDGRID_API_KEY);
  } catch (e) {
    console.warn('No se pudo configurar SendGrid:', e && e.toString());
  }
}

// Helper: parse GOOGLE_SA_KEY from raw JSON or base64
function parseGoogleKey() {
  const raw = process.env.GOOGLE_SA_KEY;
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch (e) {
    try {
      const decoded = Buffer.from(raw, 'base64').toString();
      return JSON.parse(decoded);
    } catch (err) {
      console.error('Error parsing GOOGLE_SA_KEY:', err.message);
      return null;
    }
  }
}

// Send email via SendGrid
async function sendEmail({ job, name, email, phone, message }) {
  const dest = process.env.CONTACT_EMAIL;
  const from = process.env.SENDGRID_FROM || dest;
  if (!process.env.SENDGRID_API_KEY || !dest) return { ok: false, reason: 'SendGrid no configurado (SENDGRID_API_KEY o CONTACT_EMAIL faltante)' };
  try {
    const subject = `Nueva postulación: ${job ? (job.title || '') : ''} — ${name}`;
    const html = `
      <p><strong>Trabajo:</strong> ${job ? (job.title || '') : ''}</p>
      <p><strong>Empresa:</strong> ${job ? (job.company || '') : ''}</p>
      <p><strong>Nombre:</strong> ${name}</p>
      <p><strong>Email:</strong> ${email}</p>
      <p><strong>WhatsApp:</strong> ${phone || '-'}</p>
      <p><strong>Mensaje:</strong><br/>${message || '-'}</p>
      <pre>${JSON.stringify(job || {}, null, 2)}</pre>
    `;
    await sgMail.send({ to: dest, from, subject, html });
    return { ok: true };
  } catch (err) {
    console.error('SendGrid error:', err && err.toString());
    return { ok: false, reason: err.toString() };
  }
}

// Append to Google Sheet
async function appendSheet({ jobId, job, name, email, phone, message }) {
  const rawKey = process.env.GOOGLE_SA_KEY;
  const sheetId = process.env.SHEET_ID;
  if (!rawKey || !sheetId) return { ok: false, reason: 'Google Sheets no configurado (GOOGLE_SA_KEY o SHEET_ID faltante)' };
  try {
    const key = parseGoogleKey();
    if (!key) throw new Error('GOOGLE_SA_KEY inválido');
    const jwtClient = new google.auth.JWT(key.client_email, null, key.private_key, ['https://www.googleapis.com/auth/spreadsheets']);
    await jwtClient.authorize();
    const sheets = google.sheets({ version: 'v4', auth: jwtClient });
    const values = [[new Date().toISOString(), jobId || '', job ? (job.title || '') : '', name || '', email || '', phone || '', message || '']];
    await sheets.spreadsheets.values.append({ spreadsheetId: sheetId, range: 'Sheet1!A:G', valueInputOption: 'RAW', requestBody: { values } });
    return { ok: true };
  } catch (err) {
    console.error('Google Sheets error:', err && err.toString());
    return { ok: false, reason: err.toString() };
  }
}

// Send WhatsApp via Twilio
async function sendWhatsApp({ job, name, email, phone, message }) {
  const sid = process.env.TWILIO_SID;
  const token = process.env.TWILIO_TOKEN;
  const from = process.env.TWILIO_WHATSAPP_FROM;
  const to = process.env.DESTINO_WHATSAPP;
  if (!sid || !token || !from || !to) return { ok: false, reason: 'Twilio no configurado (TWILIO_SID/TWILIO_TOKEN/TWILIO_WHATSAPP_FROM/DESTINO_WHATSAPP faltante)' };
  try {
    const client = Twilio(sid, token);
    const body = `Nueva postulación: ${job ? (job.title || '') : ''} \nNombre: ${name} \nEmail: ${email} \nWhatsApp: ${phone || '-'} \nMensaje: ${message || '-'}`;
    await client.messages.create({ from, to, body });
    return { ok: true };
  } catch (err) {
    console.error('Twilio error:', err && err.toString());
    return { ok: false, reason: err.toString() };
  }
}

// Forward to webhook
async function forwardWebhook(payload) {
  const url = process.env.WEBHOOK_URL;
  if (!url) return { ok: false, reason: 'Webhook no configurado (WEBHOOK_URL faltante)' };
  try {
    // Node 18+ has global fetch
    const resp = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const text = await resp.text();
    return { ok: resp.ok, status: resp.status, body: text };
  } catch (err) {
    console.error('Webhook error:', err && err.toString());
    return { ok: false, reason: err.toString() };
  }
}

app.post('/apply', async (req, res) => {
  try {
    const { jobId, name, email, phone, message, job } = req.body || {};
    if (!jobId || !name || !email) return res.status(400).json({ ok: false, error: 'Faltan campos requeridos: jobId, name, email' });

    const payload = { jobId, name, email, phone: phone || '', message: message || '', job: job || {} };

    const results = {};

    // SendGrid
    results.sendgrid = await sendEmail({ job: payload.job, name: payload.name, email: payload.email, phone: payload.phone, message: payload.message });

    // Google Sheets
    results.sheets = await appendSheet({ jobId: payload.jobId, job: payload.job, name: payload.name, email: payload.email, phone: payload.phone, message: payload.message });

    // Twilio
    results.twilio = await sendWhatsApp({ job: payload.job, name: payload.name, email: payload.email, phone: payload.phone, message: payload.message });

    // Webhook
    results.webhook = await forwardWebhook(payload);

    console.log('Apply payload:', payload, 'results:', results);

    return res.json({ ok: true, results });
  } catch (err) {
    console.error('Apply error:', err && err.toString());
    return res.status(500).json({ ok: false, error: err.toString() });
  }
});

app.get('/_health', (req, res) => res.json({ ok: true }));

// Fallback for SPA
app.get('*', (req, res) => res.sendFile(path.join(__dirname, '..', 'index.html')));

app.listen(PORT, () => console.log(`Server iniciado en puerto ${PORT}`));
