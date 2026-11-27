"use client";

import { useId, useState } from "react";
import { MessageCircle } from "lucide-react";
import { EMAIL_RE } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";

export function MessageSellerForm({ listingId }: { listingId: string }) {
  const ids = useId();
  const [message, setMessage] = useState("Hi, is this available?");
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<{ message?: string; email?: string }>({});
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [sent, setSent] = useState<{ emailed: boolean; to: string } | null>(null);

  async function send(ev: React.FormEvent) {
    ev.preventDefault();
    const e: typeof errors = {};
    if (!message.trim()) e.message = "Write a message to the seller.";
    if (!email.trim()) e.email = "Enter your email so the seller can reply.";
    else if (!EMAIL_RE.test(email.trim())) e.email = "Enter a valid email, like name@example.com.";
    setErrors(e);
    setFailure(null);
    if (e.message) return document.getElementById(`${ids}-message`)?.focus();
    if (e.email) return document.getElementById(`${ids}-email`)?.focus();

    setSending(true);
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listingId, buyerEmail: email.trim(), message: message.trim() }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? `The server responded with ${res.status}.`);
      setSent({ emailed: Boolean(body.emailed), to: email.trim() });
    } catch (err) {
      setFailure(
        err instanceof TypeError
          ? "Your connection dropped. Check your signal and try again."
          : err instanceof Error
            ? err.message
            : String(err)
      );
    } finally {
      setSending(false);
    }
  }

  if (sent) {
    return (
      <Notice tone="success" title="Message sent to the seller">
        {sent.emailed
          ? `The seller got it by email and can reply to ${sent.to}.`
          : `Your message was saved. The seller can reply to ${sent.to}.`}
        <button
          type="button"
          onClick={() => {
            setSent(null);
            setMessage("");
          }}
          className="mt-2 block font-semibold text-fb-link hover:underline"
        >
          Send another message
        </button>
      </Notice>
    );
  }

  return (
    <form onSubmit={send} noValidate className="rounded-lg border border-divider p-3">
      <h2 className="mb-3 flex items-center gap-2 text-[17px] font-semibold">
        <MessageCircle className="size-5 text-fb-link" aria-hidden />
        Send seller a message
      </h2>
      <div className="space-y-2">
        <Field label="Message" htmlFor={`${ids}-message`} error={errors.message}>
          <Textarea
            id={`${ids}-message`}
            value={message}
            rows={3}
            maxLength={1000}
            onChange={(e) => setMessage(e.target.value)}
            aria-invalid={Boolean(errors.message)}
            aria-describedby={errors.message ? `${ids}-message-error` : undefined}
            disabled={sending}
          />
        </Field>
        <Field label="Your email" htmlFor={`${ids}-email`} error={errors.email}>
          <Input
            id={`${ids}-email`}
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? `${ids}-email-error` : undefined}
            disabled={sending}
          />
        </Field>
        {failure ? <Notice title="Your message wasn’t sent">{failure}</Notice> : null}
        <Button type="submit" className="w-full" disabled={sending}>
          {sending ? "Sending…" : "Message Seller"}
        </Button>
      </div>
    </form>
  );
}
