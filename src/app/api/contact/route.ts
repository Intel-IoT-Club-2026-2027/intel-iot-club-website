import { NextResponse } from "next/server";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DEFAULT_RECIPIENT = "inteliotclub@amrita.edu";

interface ContactPayload {
  name?: unknown;
  email?: unknown;
  topic?: unknown;
  message?: unknown;
}

interface FieldErrors {
  name?: string;
  email?: string;
  topic?: string;
  message?: string;
}

function validateContactPayload(body: ContactPayload): {
  valid: boolean;
  data?: { name: string; email: string; topic: string; message: string };
  fieldErrors?: FieldErrors;
} {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const topic = typeof body.topic === "string" ? body.topic.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";

  const fieldErrors: FieldErrors = {};

  if (!name) {
    fieldErrors.name = "Full name is required.";
  } else if (name.length < 2) {
    fieldErrors.name = "Full name must be at least 2 characters.";
  } else if (name.length > 120) {
    fieldErrors.name = "Full name must be 120 characters or fewer.";
  }

  if (!email) {
    fieldErrors.email = "College email address is required.";
  } else if (email.length > 254 || !EMAIL_REGEX.test(email)) {
    fieldErrors.email = "Please enter a valid email address.";
  }

  if (!topic || topic.length > 100) {
    fieldErrors.topic = "Please select a valid topic.";
  }

  if (!message) {
    fieldErrors.message = "Message is required.";
  } else if (message.length < 10) {
    fieldErrors.message = "Message must be at least 10 characters.";
  } else if (message.length > 4000) {
    fieldErrors.message = "Message must be 4000 characters or fewer.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { valid: false, fieldErrors };
  }

  return { valid: true, data: { name, email, topic, message } };
}

/** Validates contact form submissions and dispatches via configured email/webhook or returns a mailto draft. */
export async function POST(request: Request) {
  let rawBody: ContactPayload;
  try {
    rawBody = (await request.json()) as ContactPayload;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request payload." },
      { status: 400 },
    );
  }

  const result = validateContactPayload(rawBody ?? {});
  if (!result.valid || !result.data) {
    return NextResponse.json(
      {
        ok: false,
        error: "Please fix the highlighted fields and try again.",
        fieldErrors: result.fieldErrors,
      },
      { status: 400 },
    );
  }

  const { name, email, topic, message } = result.data;
  const recipient = process.env.CONTACT_TO_EMAIL?.trim() || DEFAULT_RECIPIENT;
  const subject = `[Intel IoT Club] ${topic} — ${name}`;
  const formattedMessage = `Name: ${name}\nEmail: ${email}\nTopic: ${topic}\n\nMessage:\n${message}`;
  const mailtoUrl = `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(formattedMessage)}`;

  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  if (resendApiKey) {
    try {
      const fromAddress = process.env.CONTACT_FROM_EMAIL?.trim() || "Intel IoT Club <onboarding@resend.dev>";
      const emailResponse = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [recipient],
          reply_to: email,
          subject,
          text: formattedMessage,
        }),
      });
      if (emailResponse.ok) {
        return NextResponse.json({
          ok: true,
          delivered: true,
          mode: "email",
          recipient,
          mailtoUrl,
          formattedMessage,
        });
      }
    } catch {
      // Fall through cleanly to webhook/mailto fallback.
    }
  }

  const webhookUrl = process.env.CONTACT_WEBHOOK_URL?.trim();
  if (webhookUrl) {
    try {
      const webhookResponse = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          topic,
          message,
          recipient,
          submittedAt: new Date().toISOString(),
        }),
      });
      if (webhookResponse.ok) {
        return NextResponse.json({
          ok: true,
          delivered: true,
          mode: "webhook",
          recipient,
          mailtoUrl,
          formattedMessage,
        });
      }
    } catch {
      // Fall through cleanly to mailto fallback.
    }
  }

  return NextResponse.json({
    ok: true,
    delivered: false,
    mode: "mailto",
    recipient,
    mailtoUrl,
    formattedMessage,
  });
}
