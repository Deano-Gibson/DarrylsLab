import nodemailer from 'nodemailer';
import { readFile } from 'node:fs/promises';
import { db } from '../platform.js';

const documentSet = 'coaching-2026-12-06-original-style';

export async function enquiryAttachments(version) {
  if (version === undefined) return [];
  const documentSets = {
    'coaching-2026-11-27': { price: '2026-11-27', terms: '2026-11-27' },
    'coaching-2026-12-03': { price: '2026-12-03', terms: '2026-11-27' },
    'coaching-2026-12-06': { price: '2026-12-03', terms: '2026-12-06' },
    'coaching-2026-12-06-original-style': {
      price: '2026-12-03',
      terms: '2026-12-06-original-style',
    },
  };
  if (!Object.hasOwn(documentSets, version)) throw new Error('Unknown coaching documents');
  const { price, terms } = documentSets[version];
  return Promise.all(
    [
      [
        'DL-Coaching-Price-List.pdf',
        new URL(`../documents/dl-coaching-price-list-${price}.pdf`, import.meta.url),
      ],
      [
        'DL-Coaching-Terms-and-Conditions.pdf',
        new URL(`../documents/dl-coaching-terms-${terms}.pdf`, import.meta.url),
      ],
    ].map(async ([filename, path]) => ({
      filename,
      content: await readFile(path),
      contentType: 'application/pdf',
    })),
  );
}

function confirmationHtml(name) {
  const safeName = String(name || 'there').replace(
    /[&<>"']/g,
    (character) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character],
  );
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Your coaching enquiry | DL Coaching</title></head>
<body style="margin:0;padding:0;background-color:#f5f7fa;color:#1c2636;font-family:Arial,Helvetica,sans-serif;">
  <div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;">Your enquiry is received. Your price list and terms are attached, and Darryl will be in touch.</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f5f7fa;">
    <tr><td align="center" style="padding:24px 12px;">
      <!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0"><tr><td><![endif]-->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background-color:#ffffff;border:1px solid #e2e7ee;">
        <tr><td style="padding:26px 28px;background-color:#0b1220;border-top:5px solid #0b6fd6;">
          <a href="https://www.darrylslab.com/" style="color:#ffffff;text-decoration:none;font-size:23px;font-weight:bold;letter-spacing:1px;">DL COACHING</a>
          <p style="margin:8px 0 0;color:#cbd3dd;font-size:12px;line-height:18px;letter-spacing:1px;">PERSONAL TRAINING &amp; COACHING</p>
        </td></tr>
        <tr><td style="padding:30px 28px 24px;">
          <h1 style="margin:0 0 22px;color:#0b1220;font-size:28px;line-height:35px;">Thank you for your enquiry.</h1>
          <p style="margin:0 0 16px;font-size:16px;line-height:25px;">Hi ${safeName},</p>
          <p style="margin:0 0 24px;font-size:16px;line-height:25px;">Thanks for getting in touch with DL Coaching. I look forward to hearing more about your goals and helping you take the next step.</p>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#e7f1fc;border-left:4px solid #0b6fd6;">
            <tr><td style="padding:18px 20px;">
              <p style="margin:0 0 6px;color:#0b1220;font-size:17px;line-height:24px;font-weight:bold;">Your first training session is free</p>
              <p style="margin:0;color:#1c2636;font-size:15px;line-height:23px;">45 minutes to experience the coaching, with no obligation to purchase a package afterwards.</p>
            </td></tr>
          </table>
          <h2 style="margin:26px 0 10px;color:#0b1220;font-size:18px;line-height:25px;">Your documents</h2>
          <p style="margin:0 0 10px;font-size:15px;line-height:24px;">I’ve attached two PDFs for you to review:</p>
          <ul style="margin:0 0 22px;padding-left:22px;font-size:15px;line-height:25px;">
            <li><strong>Personal training price list</strong> — current packages and offers.</li>
            <li><strong>Terms &amp; conditions</strong> — booking, payment and cancellation details.</li>
          </ul>
          <h2 style="margin:0 0 10px;color:#0b1220;font-size:18px;line-height:25px;">What happens next</h2>
          <p style="margin:0 0 14px;font-size:15px;line-height:24px;">I’ll contact you to discuss your goals and arrange your free first session. We’ll confirm the applicable package validity and monthly offer conditions before you commit.</p>
          <p style="margin:0 0 22px;color:#5a6577;font-size:14px;line-height:22px;">Your enquiry has been received. No session has been booked and no payment has been taken.</p>
          <p style="margin:0 0 18px;font-size:15px;line-height:24px;">Have a question or something to add? Simply reply to this email.</p>
          <p style="margin:0 0 24px;"><a href="mailto:darryllabuschagne14@gmail.com" style="display:inline-block;background-color:#0b6fd6;color:#ffffff;text-decoration:none;font-size:15px;font-weight:bold;line-height:22px;padding:13px 20px;border-radius:4px;">Contact Darryl</a></p>
          <p style="margin:0;font-size:15px;line-height:24px;">Best wishes,<br><strong>Darryl Labuschagne</strong><br><span style="color:#5a6577;">Personal Trainer · DL Coaching</span></p>
        </td></tr>
        <tr><td style="padding:22px 28px;background-color:#f8fafc;border-top:1px solid #e2e7ee;">
          <p style="margin:0 0 10px;color:#0b1220;font-size:14px;line-height:21px;font-weight:bold;">Build the body. Build the confidence.</p>
          <p style="margin:0 0 6px;font-size:13px;line-height:21px;"><a href="https://www.darrylslab.com/" style="color:#0b6fd6;text-decoration:underline;">darrylslab.com</a><br><a href="mailto:darryllabuschagne14@gmail.com" style="color:#0b6fd6;text-decoration:underline;">darryllabuschagne14@gmail.com</a></p>
          <p style="margin:12px 0 0;color:#5a6577;font-size:12px;line-height:19px;">You received this email because you submitted a personal training enquiry to DL Coaching.</p>
        </td></tr>
      </table>
      <!--[if mso]></td></tr></table><![endif]-->
    </td></tr>
  </table>
</body>
</html>`;
}

export function enquiryMessages(data, coach) {
  return {
    customer: {
      to: data.email,
      replyTo: coach,
      subject: 'Thanks for your enquiry — DL Coaching',
      documentSet,
      text: 'Thank you for your enquiry.\n\nThanks for getting in touch with DL Coaching. I look forward to hearing more about your goals and helping you take the next step.\n\nYOUR FIRST SESSION\nYour first training session is free and lasts 45 minutes, with no obligation to purchase a package afterwards.\n\nYOUR DOCUMENTS\nAttached: personal training price list and matching terms and conditions, covering current packages, booking, payment and cancellations.\n\nWHAT HAPPENS NEXT\nI’ll contact you to discuss your goals and arrange your free first session. We’ll confirm the applicable package validity and monthly offer conditions before you commit.\n\nYour enquiry has been received. No session has been booked and no payment has been taken.\n\nHave a question or something to add? Simply reply to this email.\n\nBest wishes,\nDarryl Labuschagne\nPersonal Trainer | DL Coaching\n\nBuild the body. Build the confidence.\nhttps://www.darrylslab.com/\ndarryllabuschagne14@gmail.com\n\nYou received this email because you submitted a personal training enquiry to DL Coaching.',
      html: confirmationHtml(data.name),
    },
    coach: {
      to: coach,
      replyTo: data.email,
      subject: 'New in-person coaching enquiry — DL Coaching',
      text: `A new enquiry has been saved. Reply to this email to contact the customer and arrange a call.\n\nName: ${data.name}\nEmail: ${data.email}\nPhone: ${data.phone || 'Not supplied'}\n\nTraining goals:\n${data.goals}\n\nMain goal: ${data.mainGoal}\nTraining experience: ${data.experience}\nHealth screening: ${data.screening}\nHeard about me: ${data.referral || 'Not supplied'}\n\nMessage:\n${data.message || 'Not supplied'}\n\nThey confirmed their information is accurate, acknowledged booking terms, and consented to storing their answers and being contacted. No booking or portal access has been granted.`,
    },
  };
}

export function gmailTransport() {
  const user = process.env.GMAIL_USER || process.env.GOOGLE_OWNER_EMAIL;
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, '');
  if (!user || !pass) return null;
  return nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: { user, pass },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
    disableFileAccess: true,
    disableUrlAccess: true,
  });
}

export async function deliverEnquiryEmails(
  enquiryId,
  { sql = db(), transport = gmailTransport() } = {},
) {
  if (!transport) return false;
  const rows = await sql`update public.enquiry_emails set state='sending', attempted_at=now()
    where enquiry_id=${enquiryId}::uuid and state in ('pending','failed') returning id,payload`;
  for (const row of rows) {
    let sendAttempted = false;
    try {
      // Older queued messages have no document version and keep their original content.
      const { documentSet: version, ...message } = row.payload;
      const attachments = await enquiryAttachments(version);
      sendAttempted = true;
      const result = await transport.sendMail({
        ...message,
        attachments,
        from: {
          name: 'Darryl | DL Coaching',
          address: process.env.GMAIL_USER || process.env.GOOGLE_OWNER_EMAIL,
        },
        messageId: `<${row.id}@dl-coaching.enquiries>`,
      });
      if (!result.accepted?.length) throw new Error('Email not accepted');
      await sql`update public.enquiry_emails set state='sent',sent_at=now() where id=${row.id}::uuid`;
    } catch (error) {
      // SMTP has no idempotency key. Ambiguous sends need operator review, not blind retries.
      const state =
        !sendAttempted || ['EAUTH', 'ECONNECTION', 'EDNS'].includes(error.code)
          ? 'failed'
          : 'uncertain';
      await sql`update public.enquiry_emails set state=${state} where id=${row.id}::uuid`;
      console.error('Enquiry email requires attention', row.id, state);
    }
  }
  const pending = await sql`select count(*)::int as count from public.enquiry_emails
    where enquiry_id=${enquiryId}::uuid and state <> 'sent'`;
  return pending[0].count === 0;
}
