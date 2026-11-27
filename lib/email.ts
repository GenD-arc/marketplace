import nodemailer from "nodemailer";

export function emailConfigured() {
  return Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
}

const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

// Emails the seller from your Gmail. Replies go straight to the buyer.
export async function emailSeller(opts: {
  to: string;
  buyerEmail: string;
  message: string;
  listingTitle: string;
  listingPrice: string;
  listingUrl: string;
}) {
  const user = process.env.GMAIL_USER!;
  const pass = process.env.GMAIL_APP_PASSWORD!.replace(/\s+/g, "");
  const transport = nodemailer.createTransport({ service: "gmail", auth: { user, pass } });

  const subject = `New message about “${opts.listingTitle}”`;
  const text = [
    `Someone is interested in your Marketplace listing: ${opts.listingTitle} (${opts.listingPrice}).`,
    "",
    `From: ${opts.buyerEmail}`,
    "",
    opts.message,
    "",
    `Reply to this email to answer them. View your listing: ${opts.listingUrl}`,
  ].join("\n");
  const html = `
  <div style="font-family:Helvetica,Arial,sans-serif;font-size:15px;color:#050505;max-width:520px">
    <p>Someone is interested in your Marketplace listing <a href="${escape(opts.listingUrl)}" style="color:#1877f2;font-weight:600;text-decoration:none">${escape(opts.listingTitle)}</a> (${escape(opts.listingPrice)}).</p>
    <div style="background:#f0f2f5;border-radius:18px;padding:10px 14px;margin:16px 0;white-space:pre-wrap">${escape(opts.message)}</div>
    <p style="color:#65676b;font-size:13px">From ${escape(opts.buyerEmail)}. Reply to this email to answer them.</p>
  </div>`;

  await transport.sendMail({
    from: { name: "Marketplace", address: user },
    to: opts.to,
    replyTo: opts.buyerEmail,
    subject,
    text,
    html,
  });
}
