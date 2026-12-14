"use client";

import { useState } from "react";
import { MdSend, MdCheckCircle, MdErrorOutline } from "react-icons/md";

type StatusState = "idle" | "submitting" | "success" | "error";

interface FormDataState {
  name: string;
  email: string;
  subject: string;
  message: string;
}

interface FormErrors {
  name?: string;
  email?: string;
  subject?: string;
  message?: string;
}

export default function ContactForm() {
  const [formData, setFormData] = useState<FormDataState>({
    name: "",
    email: "",
    subject: "",
    message: "",
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [status, setStatus] = useState<StatusState>("idle");
  const [submitError, setSubmitError] = useState("");

  const validate = (): boolean => {
    const tempErrors: FormErrors = {};
    if (!formData.name.trim()) tempErrors.name = "Name is required";

    if (!formData.email.trim()) {
      tempErrors.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      tempErrors.email = "Email is invalid";
    }

    if (!formData.subject.trim()) tempErrors.subject = "Subject is required";
    if (!formData.message.trim()) {
      tempErrors.message = "Message is required";
    } else if (formData.message.trim().length < 10) {
      tempErrors.message = "Message must be at least 10 characters long";
    }

    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError("");

    if (!validate()) return;

    setStatus("submitting");

    try {
      const accessKey = process.env.NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY;
      if (!accessKey) {
        setStatus("error");
        setSubmitError("Contact form is temporarily unavailable. Please try again later or email us directly.");
        return;
      }

      const formPayload = new FormData(e.currentTarget);
      formPayload.append("access_key", accessKey);

      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        body: formPayload,
      });

      const data = await response.json();

      if (data.success) {
        setStatus("success");
        setFormData({ name: "", email: "", subject: "", message: "" });
      } else {
        setStatus("error");
        setSubmitError(data.message || "Something went wrong. Please try again later.");
      }
    } catch (err) {
      setStatus("error");
      setSubmitError("Something went wrong. Please try again later.");
    }
  };

  if (status === "success") {
    return (
      <div className="flex flex-col items-center justify-center text-center py-10 space-y-6 animate-[fadeIn_0.5s_ease_forwards]">
        <div className="text-primary animate-[scaleIn_0.5s_cubic-bezier(0.16,1,0.3,1)_forwards]">
          <MdCheckCircle className="text-7xl" />
        </div>
        <div className="space-y-2 max-w-md">
          <h3 className="font-sans text-2xl font-bold text-on-surface">Message Sent!</h3>
          <p className="text-on-surface-variant text-base leading-relaxed">
            Thank you for reaching out. We have received your message and will get back to you within 24 hours.
          </p>
        </div>
        <button
          onClick={() => setStatus("idle")}
          className="mt-4 px-6 py-2.5 bg-primary text-on-primary font-bold rounded-xl hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer shadow-md font-sans text-sm"
        >
          Send Another Message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {status === "error" && submitError && (
        <div className="flex items-center gap-3 p-4 bg-error-container/20 border border-error-container/30 text-error rounded-xl animate-[fadeIn_0.3s_ease]">
          <MdErrorOutline className="text-xl flex-none" />
          <p className="text-sm font-medium">{submitError}</p>
        </div>
      )}

      <div className="space-y-2">
        <label htmlFor="contact-name" className="block text-sm font-medium text-on-surface font-sans">
          Full Name
        </label>
        <input
          id="contact-name"
          name="name"
          type="text"
          value={formData.name}
          onChange={handleChange}
          placeholder="John Doe"
          className={`w-full px-4 py-3 bg-surface-container border ${errors.name ? "border-error" : "border-outline-variant/30"
            } rounded-xl text-on-surface font-sans text-sm placeholder:text-on-surface-variant/40 focus:outline-none focus:ring-2 ${errors.name ? "focus:ring-error/20" : "focus:ring-primary/20"
            } focus:border-primary transition-all`}
        />
        {errors.name && <p className="text-xs text-error font-sans font-medium">{errors.name}</p>}
      </div>

      <div className="space-y-2">
        <label htmlFor="contact-email" className="block text-sm font-medium text-on-surface font-sans">
          Email Address
        </label>
        <input
          id="contact-email"
          name="email"
          type="email"
          value={formData.email}
          onChange={handleChange}
          placeholder="name@example.com"
          className={`w-full px-4 py-3 bg-surface-container border ${errors.email ? "border-error" : "border-outline-variant/30"
            } rounded-xl text-on-surface font-sans text-sm placeholder:text-on-surface-variant/40 focus:outline-none focus:ring-2 ${errors.email ? "focus:ring-error/20" : "focus:ring-primary/20"
            } focus:border-primary transition-all`}
        />
        {errors.email && <p className="text-xs text-error font-sans font-medium">{errors.email}</p>}
      </div>

      <div className="space-y-2">
        <label htmlFor="contact-subject" className="block text-sm font-medium text-on-surface font-sans">
          Subject
        </label>
        <input
          id="contact-subject"
          name="subject"
          type="text"
          value={formData.subject}
          onChange={handleChange}
          placeholder="How can we help you?"
          className={`w-full px-4 py-3 bg-surface-container border ${errors.subject ? "border-error" : "border-outline-variant/30"
            } rounded-xl text-on-surface font-sans text-sm placeholder:text-on-surface-variant/40 focus:outline-none focus:ring-2 ${errors.subject ? "focus:ring-error/20" : "focus:ring-primary/20"
            } focus:border-primary transition-all`}
        />
        {errors.subject && <p className="text-xs text-error font-sans font-medium">{errors.subject}</p>}
      </div>

      <div className="space-y-2">
        <label htmlFor="contact-message" className="block text-sm font-semibold text-on-surface font-sans">
          Your Message
        </label>
        <div
          className={`w-full bg-surface-container border ${errors.message ? "border-error focus-within:ring-2 focus-within:ring-error/20" : "border-outline-variant/30 focus-within:ring-2 focus-within:ring-primary/20 focus-within:border-primary"
            } rounded-xl transition-all p-1`}
        >
          <textarea
            id="contact-message"
            name="message"
            value={formData.message}
            onChange={handleChange}
            placeholder="Please tell us details about your request, question, or suggestions..."
            className="w-full pl-3 pr-2 py-2 bg-transparent border-0 text-on-surface font-sans text-sm placeholder:text-on-surface-variant/40 focus:outline-none focus:ring-0 resize-y custom-scrollbar h-[125px] min-h-[48px] max-h-[320px]"
          />
        </div>
        {errors.message && <p className="text-xs text-error font-sans font-medium">{errors.message}</p>}
      </div>

      <button
        type="submit"
        disabled={status === "submitting"}
        className="w-full flex items-center justify-center gap-2 bg-primary-container text-on-primary-container [html.light_&]:text-white hover:brightness-110 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed transition-all py-3.5 px-6 rounded-xl font-bold font-sans text-sm cursor-pointer shadow-lg"
      >
        {status === "submitting" ? (
          <>
            <svg className="animate-spin h-5 w-5 text-on-primary-container [html.light_&]:text-white" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            Sending...
          </>
        ) : (
          <>
            <MdSend className="text-lg" />
            Send Message
          </>
        )}
      </button>
    </form>
  );
}
