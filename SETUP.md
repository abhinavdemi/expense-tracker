# Expense Tracker — Setup Guide

## Prerequisites
- Node.js 18+
- pnpm 10+
- Supabase account
- Anthropic API key
- (Optional) Resend account for email notifications

---

## 1. Clone & Install

```bash
git clone <repo>
cd expense-tracker
pnpm install
```

---

## 2. Supabase Setup

1. Create a new project at https://supabase.com
2. Go to **SQL Editor** and run the migration files in order:
   - `apps/web/supabase/migrations/001_initial_schema.sql`
   - `apps/web/supabase/migrations/002_seed_categories.sql`
3. Go to **Authentication > Providers > Google** and enable Google OAuth
   - Add `https://your-project.supabase.co/auth/v1/callback` as redirect URL in Google Console
4. Create the demo user:
   - Go to **Authentication > Users > Invite user**
   - Email: `demo@expensetracker.dev`
   - Then set password via Dashboard or API call
5. Create a **Storage bucket** named `receipts` (public)

---

## 3. Web App Environment

Copy and fill in `apps/web/.env.example` → `apps/web/.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
ANTHROPIC_API_KEY=...
RESEND_API_KEY=...         # optional
VAPID_PRIVATE_KEY=...      # optional (push notifications)
NEXT_PUBLIC_VAPID_PUBLIC_KEY=...
```

Generate VAPID keys: `npx web-push generate-vapid-keys`

---

## 4. Run Locally

```bash
# Web app
pnpm --filter @expense-tracker/web dev
# Open http://localhost:3000

# Mobile app
pnpm --filter @expense-tracker/mobile start
# Then press 'a' for Android emulator
```

---

## 5. Deploy to Vercel

1. Push to GitHub
2. Import repo in Vercel
3. Set **Root Directory** to `apps/web`
4. Add all env vars from `.env.local`
5. Deploy!

Or use Vercel CLI:
```bash
cd apps/web
vercel --prod
```

---

## 6. Android App (Expo EAS)

```bash
cd apps/mobile
npm install -g @expo/eas-cli
eas login
eas build:configure
eas build --platform android
```

---

## Features Summary

| Feature | Status |
|---|---|
| Google OAuth | ✅ |
| Demo account (demo@expensetracker.dev) | ✅ |
| Add/edit/delete expenses | ✅ |
| AI auto-categorization (rule-based + Claude) | ✅ |
| Receipt upload + OCR (Claude Vision) | ✅ |
| Custom categories | ✅ |
| Custom tags | ✅ |
| Recurring expenses + auto-generation | ✅ |
| Multi-currency + live exchange rates | ✅ |
| Per-category + overall monthly budgets | ✅ |
| Budget alert notifications | ✅ |
| Dashboard with summary cards | ✅ |
| Pie chart (spending by category) | ✅ |
| Line chart (monthly trends) | ✅ |
| Budget vs actual progress bars | ✅ |
| Recurring expenses calendar | ✅ |
| CSV export | ✅ |
| Excel (.xlsx) export | ✅ |
| PDF export | ✅ |
| In-app notifications | ✅ |
| Email alerts (via Resend) | 🔧 configure RESEND_API_KEY |
| Push notifications (PWA) | 🔧 configure VAPID keys |
| PWA (installable on Android) | ✅ |
| React Native (Expo) app | ✅ |
| Vercel deployment ready | ✅ |
