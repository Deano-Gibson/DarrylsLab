import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import nodemailer from 'nodemailer';
import {
  enquiryMessages,
  enquiryAttachments,
  deliverEnquiryEmails,
} from '../server/services/enquiry-mail.js';

test('new confirmations contain the December price list and matching revised terms', async () => {
  const { customer, coach } = enquiryMessages({ email: 'client@example.com' }, 'coach@example.com');
  assert.equal(coach.documentSet, undefined);
  const { documentSet, ...message } = JSON.parse(JSON.stringify(customer));
  const attachments = await enquiryAttachments(documentSet);
  assert.equal(attachments.length, 2);
  assert.equal(documentSet, 'coaching-2026-12-06-original-style');
  assert.ok(customer.text.includes('45 minutes'));
  assert.ok(!customer.text.includes('60-minute'));
  const originals = ['price-list-2026-12-03', 'terms-2026-12-06-original-style'];
  for (const [index, attachment] of attachments.entries()) {
    const original = await readFile(
      new URL(`../server/documents/dl-coaching-${originals[index]}.pdf`, import.meta.url),
    );
    assert.deepEqual(attachment.content, original);
    assert.equal(attachment.content.subarray(0, 5).toString(), '%PDF-');
  }
  const transport = nodemailer.createTransport({
    streamTransport: true,
    buffer: true,
    disableFileAccess: true,
    disableUrlAccess: true,
  });
  const result = await transport.sendMail({ ...message, from: 'coach@example.com', attachments });
  const mime = result.message.toString();
  assert.equal((mime.match(/Content-Type: application\/pdf/g) || []).length, 2);
  assert.ok(mime.includes('Content-Type: text/plain'));
  assert.ok(mime.includes('Content-Type: text/html'));
  for (const attachment of attachments) {
    assert.ok(mime.includes(attachment.filename));
    assert.ok(mime.replace(/\s/g, '').includes(attachment.content.toString('base64')));
  }
});

test('customer HTML safely personalises the greeting and includes contact footer and plain text', () => {
  const { customer, coach } = enquiryMessages(
    { email: 'client@example.com', name: '<img src=x onerror="alert(1)"> & Dean' },
    'coach@example.com',
  );
  assert.ok(customer.html.includes('&lt;img src=x onerror=&quot;alert(1)&quot;&gt; &amp; Dean'));
  assert.ok(!customer.html.includes('<img src=x'));
  assert.ok(customer.html.includes('What happens next'));
  assert.ok(customer.html.includes('mailto:darryllabuschagne14@gmail.com'));
  assert.ok(customer.text.includes('https://www.darrylslab.com/'));
  assert.equal(coach.html, undefined);
  assert.ok(enquiryMessages({}, 'coach@example.com').customer.html.includes('Hi there,'));
});

test('older queued confirmations retain their original PDF versions', async () => {
  const old = await enquiryAttachments('coaching-2026-11-27');
  const december = await enquiryAttachments('coaching-2026-12-03');
  const previous = await enquiryAttachments('coaching-2026-12-06');
  const current = await enquiryAttachments('coaching-2026-12-06-original-style');
  assert.deepEqual(
    old[0].content,
    await readFile(
      new URL('../server/documents/dl-coaching-price-list-2026-11-27.pdf', import.meta.url),
    ),
  );
  assert.notDeepEqual(old[0].content, current[0].content);
  assert.deepEqual(old[1].content, december[1].content);
  assert.deepEqual(december[0].content, current[0].content);
  assert.notDeepEqual(old[1].content, current[1].content);
  assert.deepEqual(previous[0].content, current[0].content);
  assert.deepEqual(
    previous[1].content,
    await readFile(
      new URL('../server/documents/dl-coaching-terms-2026-12-06.pdf', import.meta.url),
    ),
  );
  assert.notDeepEqual(previous[1].content, current[1].content);
  await assert.rejects(enquiryAttachments('__proto__'), /Unknown coaching documents/);
  await assert.rejects(enquiryAttachments('../documents/private'), /Unknown coaching documents/);
});

function outbox(payloads) {
  const rows = payloads.map((payload, index) => ({ id: String(index), payload, state: 'pending' }));
  return {
    rows,
    sql: async (parts, ...values) => {
      const query = parts.join('?');
      if (query.includes("set state='sending'")) {
        const claimed = rows.filter((row) => ['pending', 'failed'].includes(row.state));
        claimed.forEach((row) => {
          row.state = 'sending';
        });
        return claimed;
      }
      if (query.includes("set state='sent'"))
        rows.find((row) => row.id === values[0]).state = 'sent';
      else if (query.includes('set state=?'))
        rows.find((row) => row.id === values[1]).state = values[0];
      else if (query.includes('count(*)'))
        return [{ count: rows.filter((row) => row.state !== 'sent').length }];
      return [];
    },
  };
}

test('new customer gets PDFs, coach and legacy messages stay attachment-free; sent rows are not resent', async () => {
  const messages = enquiryMessages({ email: 'client@example.com' }, 'coach@example.com');
  const legacy = { to: 'old@example.com', subject: 'Original', text: 'Original text' };
  const box = outbox([messages.customer, messages.coach, legacy]);
  const sent = [];
  const transport = {
    sendMail: async (message) => {
      sent.push(message);
      return { accepted: [message.to] };
    },
  };
  assert.equal(await deliverEnquiryEmails('enquiry', { sql: box.sql, transport }), true);
  assert.deepEqual(
    sent.map((message) => message.attachments.length),
    [2, 0, 0],
  );
  assert.equal(sent[2].text, legacy.text);
  assert.equal(sent[2].html, undefined);
  assert.equal(sent[0].html, messages.customer.html);
  assert.ok(sent.every((message) => !Object.hasOwn(message, 'documentSet')));
  assert.equal(await deliverEnquiryEmails('enquiry', { sql: box.sql, transport }), true);
  assert.equal(sent.length, 3);
});

test('missing transport leaves rows pending; unknown document versions fail before sending', async () => {
  const box = outbox([{ documentSet: 'unknown', to: 'client@example.com' }]);
  assert.equal(await deliverEnquiryEmails('enquiry', { sql: box.sql, transport: null }), false);
  assert.equal(box.rows[0].state, 'pending');
  let sends = 0;
  assert.equal(
    await deliverEnquiryEmails('enquiry', {
      sql: box.sql,
      transport: {
        sendMail: async () => {
          sends++;
        },
      },
    }),
    false,
  );
  assert.equal(sends, 0);
  assert.equal(box.rows[0].state, 'failed');
});

test('ambiguous SMTP failures remain uncertain and are not blindly retried', async () => {
  const box = outbox([{ to: 'client@example.com', text: 'Legacy' }]);
  let sends = 0;
  const transport = {
    sendMail: async () => {
      sends++;
      throw Object.assign(new Error('Timeout'), { code: 'ETIMEDOUT' });
    },
  };
  assert.equal(await deliverEnquiryEmails('enquiry', { sql: box.sql, transport }), false);
  assert.equal(box.rows[0].state, 'uncertain');
  assert.equal(await deliverEnquiryEmails('enquiry', { sql: box.sql, transport }), false);
  assert.equal(sends, 1);
});
