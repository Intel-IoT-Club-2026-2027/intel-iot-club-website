"use client";

import React, { useState, useRef } from "react";
import { Button } from "@/src/components/Button";

interface FormData {
  name: string;
  email: string;
  topic: string;
  message: string;
}

interface FormErrors {
  name?: string;
  email?: string;
  topic?: string;
  message?: string;
}

const TOPIC_OPTIONS = [
  "General",
  "Membership Query",
  "Project Collaboration",
  "Press / Media",
] as const;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface ContactFormProps {
  className?: string;
}

export function ContactForm({ className = "" }: ContactFormProps) {
  const [formData, setFormData] = useState<FormData>({
    name: "",
    email: "",
    topic: "General",
    message: "",
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submittedData, setSubmittedData] = useState<FormData | null>(null);

  const nameInputRef = useRef<HTMLInputElement>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const topicSelectRef = useRef<HTMLSelectElement>(null);
  const messageTextareaRef = useRef<HTMLTextAreaElement>(null);

  function validate(data: FormData): FormErrors {
    const errs: FormErrors = {};

    if (!data.name.trim()) {
      errs.name = "Full name is required.";
    } else if (data.name.trim().length < 2) {
      errs.name = "Full name must be at least 2 characters.";
    }

    if (!data.email.trim()) {
      errs.email = "College email address is required.";
    } else if (!EMAIL_REGEX.test(data.email.trim())) {
      errs.email = "Please enter a valid email address.";
    }

    if (!data.topic.trim()) {
      errs.topic = "Please select a topic.";
    }

    if (!data.message.trim()) {
      errs.message = "Message is required.";
    } else if (data.message.trim().length < 10) {
      errs.message = "Message must be at least 10 characters.";
    }

    return errs;
  }

  function handleChange(
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name as keyof FormErrors];
        return next;
      });
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const validationErrors = validate(formData);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);

      if (validationErrors.name) {
        nameInputRef.current?.focus();
      } else if (validationErrors.email) {
        emailInputRef.current?.focus();
      } else if (validationErrors.topic) {
        topicSelectRef.current?.focus();
      } else if (validationErrors.message) {
        messageTextareaRef.current?.focus();
      }
      return;
    }

    setIsSubmitting(true);
    setErrors({});

    try {
      // Simulate client-side transmission delay
      await new Promise((resolve) => setTimeout(resolve, 600));
      setSubmittedData({ ...formData });
      setIsSubmitted(true);
      setFormData({
        name: "",
        email: "",
        topic: "General",
        message: "",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleReset() {
    setIsSubmitted(false);
    setSubmittedData(null);
    setErrors({});
  }

  if (isSubmitted && submittedData) {
    return (
      <div
        role="status"
        aria-live="polite"
        className={`border border-border bg-surface rounded-[var(--radius-panel)] p-6 sm:p-8 space-y-4 ${className}`}
      >
        <h2 className="text-base font-medium text-ink">
          Message sent successfully
        </h2>
        <p className="text-sm text-muted leading-relaxed">
          Thank you, <span className="text-ink font-medium">{submittedData.name}</span>.
          Your inquiry regarding <span className="text-ink font-medium">{submittedData.topic}</span> has
          been received. A club lead will follow up at{" "}
          <span className="text-ink font-medium">{submittedData.email}</span>.
        </p>
        <div className="pt-2">
          <Button type="button" variant="ghost" onClick={handleReset}>
            Send another message
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className={`space-y-6 ${className}`}
      aria-label="Contact form"
    >
      {/* Full Name */}
      <div>
        <label
          htmlFor="contact-name"
          className="block text-xs uppercase tracking-wide text-muted mb-2 font-medium"
        >
          Full Name <span className="text-accent" aria-hidden="true">*</span>
        </label>
        <input
          ref={nameInputRef}
          id="contact-name"
          name="name"
          type="text"
          required
          autoComplete="name"
          disabled={isSubmitting}
          value={formData.name}
          onChange={handleChange}
          placeholder="e.g. Aditi Sharma"
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? "contact-name-error" : undefined}
          className={[
            "w-full px-3.5 py-2.5 text-sm font-body",
            "bg-surface text-ink placeholder:text-muted",
            errors.name ? "border border-accent" : "border border-border",
            "rounded-[var(--radius-control)]",
            "transition-colors duration-[var(--dur-fast)]",
            "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
            "disabled:opacity-50 disabled:cursor-not-allowed",
          ].join(" ")}
        />
        {errors.name && (
          <p
            id="contact-name-error"
            role="alert"
            className="text-xs text-accent mt-1.5"
          >
            {errors.name}
          </p>
        )}
      </div>

      {/* College Email Address */}
      <div>
        <label
          htmlFor="contact-email"
          className="block text-xs uppercase tracking-wide text-muted mb-2 font-medium"
        >
          College Email Address <span className="text-accent" aria-hidden="true">*</span>
        </label>
        <input
          ref={emailInputRef}
          id="contact-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          disabled={isSubmitting}
          value={formData.email}
          onChange={handleChange}
          placeholder="e.g. student@cb.students.amrita.edu"
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? "contact-email-error" : undefined}
          className={[
            "w-full px-3.5 py-2.5 text-sm font-body",
            "bg-surface text-ink placeholder:text-muted",
            errors.email ? "border border-accent" : "border border-border",
            "rounded-[var(--radius-control)]",
            "transition-colors duration-[var(--dur-fast)]",
            "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
            "disabled:opacity-50 disabled:cursor-not-allowed",
          ].join(" ")}
        />
        {errors.email && (
          <p
            id="contact-email-error"
            role="alert"
            className="text-xs text-accent mt-1.5"
          >
            {errors.email}
          </p>
        )}
      </div>

      {/* Subject / Topic */}
      <div>
        <label
          htmlFor="contact-topic"
          className="block text-xs uppercase tracking-wide text-muted mb-2 font-medium"
        >
          Subject / Topic <span className="text-accent" aria-hidden="true">*</span>
        </label>
        <div className="relative">
          <select
            ref={topicSelectRef}
            id="contact-topic"
            name="topic"
            required
            disabled={isSubmitting}
            value={formData.topic}
            onChange={handleChange}
            aria-invalid={Boolean(errors.topic)}
            aria-describedby={errors.topic ? "contact-topic-error" : undefined}
            className={[
              "w-full px-3.5 py-2.5 text-sm font-body appearance-none",
              "bg-surface text-ink",
              errors.topic ? "border border-accent" : "border border-border",
              "rounded-[var(--radius-control)]",
              "transition-colors duration-[var(--dur-fast)]",
              "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
              "disabled:opacity-50 disabled:cursor-not-allowed",
            ].join(" ")}
          >
            {TOPIC_OPTIONS.map((opt) => (
              <option key={opt} value={opt} className="bg-surface text-ink">
                {opt}
              </option>
            ))}
          </select>
          <div
            className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3.5 text-muted"
            aria-hidden="true"
          >
            <svg
              className="w-4 h-4"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
            >
              <path
                d="M7 8l3 3 3-3"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>
        {errors.topic && (
          <p
            id="contact-topic-error"
            role="alert"
            className="text-xs text-accent mt-1.5"
          >
            {errors.topic}
          </p>
        )}
      </div>

      {/* Message */}
      <div>
        <label
          htmlFor="contact-message"
          className="block text-xs uppercase tracking-wide text-muted mb-2 font-medium"
        >
          Message <span className="text-accent" aria-hidden="true">*</span>
        </label>
        <textarea
          ref={messageTextareaRef}
          id="contact-message"
          name="message"
          required
          rows={5}
          disabled={isSubmitting}
          value={formData.message}
          onChange={handleChange}
          placeholder="Write your message here..."
          aria-invalid={Boolean(errors.message)}
          aria-describedby={errors.message ? "contact-message-error" : undefined}
          className={[
            "w-full px-3.5 py-2.5 text-sm font-body min-h-[140px] resize-y",
            "bg-surface text-ink placeholder:text-muted",
            errors.message ? "border border-accent" : "border border-border",
            "rounded-[var(--radius-control)]",
            "transition-colors duration-[var(--dur-fast)]",
            "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
            "disabled:opacity-50 disabled:cursor-not-allowed",
          ].join(" ")}
        />
        {errors.message && (
          <p
            id="contact-message-error"
            role="alert"
            className="text-xs text-accent mt-1.5"
          >
            {errors.message}
          </p>
        )}
      </div>

      {/* Submit Button */}
      <div>
        <Button
          type="submit"
          variant="primary"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Sending..." : "Send message"}
        </Button>
      </div>
    </form>
  );
}
