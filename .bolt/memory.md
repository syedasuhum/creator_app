# Project memory

## Product intent & audience

- Creator booking platform ("Creators.app"): a single creator's public profile where fans book calls — no fan accounts or fan registration.
- Two experiences: public visitor flow (landing → profile → availability → duration → booking form → confirmation) and creator dashboard (behind auth).
- Booking form fields: Full Name, Email, Phone Number, Date, Available Time, Call Duration, optional Booking Purpose.
- Post-login profile setup step ("Complete your profile") now gates entry to the dashboard for both email and mobile login.

## Brand personality & voice

- Minimal, modern, premium; black-and-white theme maintained throughout.

## Visual design & UX direction

- Framework: Vite + React with Tailwind, lucide-react icons, `@/` path alias.
- Auth is a centered white card popup: soft blurred backdrop, rounded corners, subtle shadow, checkerboard circular avatar placeholder, compact email/mobile method switch aligned right, disabled-style Continue button until input valid, full-width stacked Google and Apple buttons, Sign In / Sign Up toggle below the form.
- Auth sign-in paths diverge after Continue: mobile → six separate OTP boxes (auto-advance, paste-all, Verify, Resend with 30s countdown); email → password screen showing the email summary with an Edit button, password input with eye visibility toggle, Forgot password link, and black Log In button.
- Sign-up continues through verification before collecting the creator's name and password.
- Profile setup (post-login, both methods): First Name, Last Name, Username with profile URL preview, circular image upload; then crop screen with drag repositioning, zoom slider, circular crop guide, Cancel and Save Photo.
- Profile images shown in circular preview; crop modal with zoom and repositioning.
- Dashboard: fixed sidebar with exactly Dashboard, My Profile, Availability, Bookings, Calendar, Pricing, Earnings, Settings, Logout.

## Decisions, constraints & rationale

- Only one role: creator is the sole dashboard user; visitors stay anonymous.
- Passwords stored hashed; never store or display actual credentials/tokens in memory or code comments.
- Google/Apple sign-in buttons are UI placeholders only.
- Demo mode accepts any OTP — no real OTP delivery claimed until email/SMS backend is implemented; email OTP path was replaced with password-based sign-in per user direction.
- Auth popup was rebuilt from a reference screenshot, replacing a broken (syntax-error) tab block; build/type check verified passing.
- Profile setup flow restored after a missing-file import error; both login methods route through it before the dashboard.
- Profile image upload: JPG/JPEG/PNG/WEBP, 5 MB max with visible error, preview + crop before save; profile info and cropped image saved for the creator.
- Data (availability, bookings, pricing, earnings, settings, profile) persists via Supabase; slot visibility excludes booked times, blocked dates, buffer windows, and past hours.
- Availability controls: weekly days, multiple time slots, blocked dates, call durations, buffer time, timezone.
- Booking lifecycle: creator can accept/reject, reschedule, cancel, mark completed.

## Open questions & assumptions

- Assumed single creator (no multi-tenant support yet).
- Real OTP delivery, Google/Apple OAuth, forgot-password email flow, and payment processing for earnings are not yet integrated.
- Timezone handling relies on creator-configured timezone; visitor timezone conversion not confirmed.
- Whether sign-up email path should also use password-first (vs verification) needs confirmation if user revisits.
- Whether profile setup is skippable or mandatory on every login (vs only first-time) not yet specified.