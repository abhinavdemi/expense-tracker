-- Demo/test user setup (run after creating the auth user via Supabase dashboard or API)
-- Auth user must be created first with email: demo@expensetracker.dev, password: Demo@1234!
-- This script seeds sample data for the demo account.
-- Replace DEMO_USER_ID with the actual UUID after creating the auth user.

-- Demo user profile is auto-created by handle_new_user() trigger.
-- The seeding below should be run after the auth user exists.

-- To create demo user via Supabase Admin API (run once during setup):
-- POST /auth/v1/admin/users
-- { "email": "demo@expensetracker.dev", "password": "Demo@1234!", "email_confirm": true,
--   "user_metadata": { "full_name": "Demo User", "avatar_url": null } }

-- Sample expenses, tags, and budgets for demo will be inserted via the app's
-- /api/seed-demo route (protected, only for demo user).
