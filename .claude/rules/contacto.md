---
paths:
  - "lib/contact.ts"
  - "app/api/contact/**"
  - "components/about/**"
---

# Contact form and API (spec 03)

- `POST /api/contact` JSON `{ name, email, msg }` → `200 { ok: true }` / `400 { error: "bad_request" | "empty" | "email" | "too_long" }` / `429 { error: "rate_limited" }` / `500 { error: "unavailable" }`. Max 60 / 254 / 2000 chars. `lib/contact.ts` is imported only by the route (the client imports types only).
- Resend: `from: "onboarding@resend.dev"`, `to: CONTACT_TO_EMAIL`, `replyTo` = visitor, escaped `html`. Resend's `rate_limit_exceeded` → `rate_limited`; any other error, exception or missing variable → `unavailable`. Log with `console.error` without the key or the message content. No honeypot, rate limit or CAPTCHA (decided in spec 03).
- Resend's free plan without a verified domain only delivers to the account owner's email, so `CONTACT_TO_EMAIL` must be that address; otherwise `500 unavailable` (cause in the server log). Missing variables fail at request time; the build does not need them.
- The result is a plain-language card, NOT the reference's "VAULT-OS // TERMINAL" (replaced because it read as developer jargon). Tones: green ✓ success ("ENVIAR OTRO MENSAJE" empties the form), yellow ! for data the visitor fixes (`empty`, `email`, `too_long` → "CORREGIR DATOS"), red ✕ for failed sends (`rate_limited`, `unavailable`, client `network` / `unexpected` → "REINTENTAR"); both keep the fields. Texts and codes live in `ERRORS` and must match the table in spec 03.
- The client uses a 15 s `AbortSignal.timeout`. The form sets `text-[14px]` because the reference body is 14 px.
