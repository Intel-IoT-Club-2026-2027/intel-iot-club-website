"use client";

import React, { useState, useEffect } from "react";
import { AttendeeBadge } from "./AttendeeBadge";

export interface EventRegistrationModalProps {
  event: {
    id: string;
    title: string;
    category: string;
    dateTime: string;
  };
  isOpen: boolean;
  onClose: () => void;
  onRegistered: () => void;
}

interface FormData {
  fullName: string;
  rollNo: string;
  email: string;
  wing: string;
  track: string;
  dietary: string;
  agreedToTerms: boolean;
}

interface CompletedAttendee extends FormData {
  attendeeId: string;
  eventId: string;
}

export function EventRegistrationModal({
  event,
  isOpen,
  onClose,
  onRegistered,
}: EventRegistrationModalProps) {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState<FormData>({
    fullName: "",
    rollNo: "",
    email: "",
    wing: "AI & Software",
    track: "Beginner: Sensor Interfacing & Microcontrollers",
    dietary: "",
    agreedToTerms: false,
  });

  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [completedAttendee, setCompletedAttendee] = useState<CompletedAttendee | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const validateStep1 = () => {
    const newErrors: { [key: string]: string } = {};
    if (!formData.fullName.trim()) newErrors.fullName = "Full name is required.";
    if (!formData.rollNo.trim()) newErrors.rollNo = "Roll Number / ID is required.";
    if (!formData.email.trim() || !formData.email.includes("@"))
      newErrors.email = "Valid college email is required.";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (step === 1 && !validateStep1()) return;
    setStep((prev) => Math.min(prev + 1, 3));
  };

  const handlePrev = () => setStep((prev) => Math.max(prev - 1, 1));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.agreedToTerms) {
      setErrors({ terms: "You must agree to the code of conduct." });
      return;
    }

    const attendeeId = `TOT-2026-HACK-${Math.floor(1000 + Math.random() * 9000)}`;
    const attendeeData: CompletedAttendee = { ...formData, attendeeId, eventId: event.id };

    try {
      const existingRsvps = JSON.parse(localStorage.getItem("intel_iot_event_rsvps") || "{}");
      existingRsvps[event.id] = attendeeData;
      localStorage.setItem("intel_iot_event_rsvps", JSON.stringify(existingRsvps));
      window.dispatchEvent(new Event("storage"));
    } catch (err) {
      console.error("Failed to save event RSVP:", err);
    }

    setCompletedAttendee(attendeeData);
    onRegistered();
  };

  if (completedAttendee) {
    return (
      <AttendeeBadge
        eventTitle={event.title}
        category={event.category}
        dateTime={event.dateTime}
        attendee={{
          name: completedAttendee.fullName,
          rollNo: completedAttendee.rollNo,
          email: completedAttendee.email,
          wing: completedAttendee.wing,
          track: completedAttendee.track,
          attendeeId: completedAttendee.attendeeId,
        }}
        onClose={onClose}
      />
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 modal-backdrop-animate"
      onClick={onClose}
    >
      <div
        className="bg-surface border border-border rounded-[var(--radius-panel)] p-6 max-w-lg w-full relative space-y-6 font-body modal-content-animate"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div>
            <span className="text-xs font-mono text-accent uppercase tracking-wider">
              Step {step} of 3
            </span>
            <h2 id="modal-title" className="text-xl font-display text-ink font-semibold">
              Register for {event.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-muted hover:text-ink text-xs font-mono px-2 py-1 border border-border rounded-[var(--radius-control)] cursor-pointer focus-visible:outline-accent"
            aria-label="Close dialog"
          >
            ESC
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-mono text-muted mb-1">Full Name</label>
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => {
                    setFormData({ ...formData, fullName: e.target.value });
                    if (errors.fullName) setErrors({ ...errors, fullName: "" });
                  }}
                  aria-invalid={Boolean(errors.fullName)}
                  className={`w-full bg-surface border ${
                    errors.fullName ? "border-accent" : "border-border"
                  } rounded-[var(--radius-control)] px-3 py-2 text-sm text-ink focus-visible:outline-accent`}
                  placeholder="e.g. Kiruthika"
                />
                {errors.fullName && (
                  <span role="alert" className="text-xs text-accent mt-1 block">
                    {errors.fullName}
                  </span>
                )}
              </div>

              <div>
                <label className="block text-xs font-mono text-muted mb-1">Student Roll No / ID</label>
                <input
                  type="text"
                  value={formData.rollNo}
                  onChange={(e) => {
                    setFormData({ ...formData, rollNo: e.target.value });
                    if (errors.rollNo) setErrors({ ...errors, rollNo: "" });
                  }}
                  aria-invalid={Boolean(errors.rollNo)}
                  className={`w-full bg-surface border ${
                    errors.rollNo ? "border-accent" : "border-border"
                  } rounded-[var(--radius-control)] px-3 py-2 text-sm text-ink focus-visible:outline-accent`}
                  placeholder="e.g. 26BCSE101"
                />
                {errors.rollNo && (
                  <span role="alert" className="text-xs text-accent mt-1 block">
                    {errors.rollNo}
                  </span>
                )}
              </div>

              <div>
                <label className="block text-xs font-mono text-muted mb-1">College Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => {
                    setFormData({ ...formData, email: e.target.value });
                    if (errors.email) setErrors({ ...errors, email: "" });
                  }}
                  aria-invalid={Boolean(errors.email)}
                  className={`w-full bg-surface border ${
                    errors.email ? "border-accent" : "border-border"
                  } rounded-[var(--radius-control)] px-3 py-2 text-sm text-ink focus-visible:outline-accent`}
                  placeholder="e.g. name@college.edu"
                />
                {errors.email && (
                  <span role="alert" className="text-xs text-accent mt-1 block">
                    {errors.email}
                  </span>
                )}
              </div>

              <div>
                <label className="block text-xs font-mono text-muted mb-1">Technical Wing Preference</label>
                <select
                  value={formData.wing}
                  onChange={(e) => setFormData({ ...formData, wing: e.target.value })}
                  className="w-full bg-surface border border-border rounded-[var(--radius-control)] px-3 py-2 text-sm text-ink focus-visible:outline-accent"
                >
                  <option value="AI & Software">AI & Software</option>
                  <option value="Physical AI">Physical AI</option>
                  <option value="PR">PR</option>
                </select>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-mono text-muted mb-1">
                  Workshop / Hackathon Specialization
                </label>
                <select
                  value={formData.track}
                  onChange={(e) => setFormData({ ...formData, track: e.target.value })}
                  className="w-full bg-surface border border-border rounded-[var(--radius-control)] px-3 py-2 text-sm text-ink focus-visible:outline-accent"
                >
                  <option value="Beginner: Sensor Interfacing & Microcontrollers">
                    Beginner: Sensor Interfacing & Microcontrollers
                  </option>
                  <option value="Advanced: TinyML & RTOS Task Synchronization">
                    Advanced: TinyML & RTOS Task Synchronization
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-mono text-muted mb-1">Dietary Status / Notes</label>
                <input
                  type="text"
                  value={formData.dietary}
                  onChange={(e) => setFormData({ ...formData, dietary: e.target.value })}
                  className="w-full bg-surface border border-border rounded-[var(--radius-control)] px-3 py-2 text-sm text-ink focus-visible:outline-accent"
                  placeholder="e.g. Vegetarian / None"
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4 font-body">
              <div className="border border-border p-4 rounded-[var(--radius-panel)] bg-surface space-y-2 text-xs">
                <p className="font-medium text-ink">Review Your Details:</p>
                <p><strong className="text-muted">Name:</strong> {formData.fullName}</p>
                <p><strong className="text-muted">Roll No:</strong> {formData.rollNo}</p>
                <p><strong className="text-muted">Email:</strong> {formData.email}</p>
                <p><strong className="text-muted">Wing:</strong> {formData.wing}</p>
                <p><strong className="text-muted">Track:</strong> {formData.track}</p>
              </div>

              <div className="flex items-start gap-2 pt-2">
                <input
                  type="checkbox"
                  id="terms"
                  checked={formData.agreedToTerms}
                  onChange={(e) => {
                    setFormData({ ...formData, agreedToTerms: e.target.checked });
                    if (errors.terms) setErrors({ ...errors, terms: "" });
                  }}
                  className="mt-0.5 accent-accent"
                />
                <label htmlFor="terms" className="text-xs text-muted leading-relaxed cursor-pointer">
                  I agree to the club&apos;s code of conduct and safety guidelines during this technical event.
                </label>
              </div>
              {errors.terms && (
                <span role="alert" className="text-xs text-accent block">
                  {errors.terms}
                </span>
              )}
            </div>
          )}

          <div className="flex justify-between pt-4 border-t border-border">
            {step > 1 ? (
              <button
                type="button"
                onClick={handlePrev}
                className="text-xs font-mono px-4 py-2 border border-border bg-surface text-ink rounded-[var(--radius-control)] hover:text-accent hover:border-accent transition-colors cursor-pointer focus-visible:outline-accent"
              >
                Back
              </button>
            ) : (
              <div />
            )}

            {step < 3 ? (
              <button
                type="button"
                onClick={handleNext}
                className="text-xs font-mono px-4 py-2 border border-accent bg-accent text-bg font-semibold rounded-[var(--radius-control)] hover:opacity-90 transition-opacity cursor-pointer focus-visible:outline-accent"
              >
                Next Step
              </button>
            ) : (
              <button
                type="submit"
                className="text-xs font-mono px-4 py-2 border border-accent bg-accent text-bg font-semibold rounded-[var(--radius-control)] hover:opacity-90 transition-opacity cursor-pointer focus-visible:outline-accent"
              >
                Complete Registration &amp; Generate Pass
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
