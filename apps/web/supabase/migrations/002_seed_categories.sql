-- Seed default categories (user_id = null means system-wide defaults)
insert into public.categories (id, user_id, name, slug, icon, color, is_default) values
  ('10000000-0000-0000-0000-000000000001', null, 'Food & Dining',   'food_dining',   '🍔', '#F97316', true),
  ('10000000-0000-0000-0000-000000000002', null, 'Transport',       'transport',     '🚗', '#3B82F6', true),
  ('10000000-0000-0000-0000-000000000003', null, 'Shopping',        'shopping',      '🛍️', '#EC4899', true),
  ('10000000-0000-0000-0000-000000000004', null, 'Entertainment',   'entertainment', '🎬', '#8B5CF6', true),
  ('10000000-0000-0000-0000-000000000005', null, 'Health',          'health',        '🏥', '#10B981', true),
  ('10000000-0000-0000-0000-000000000006', null, 'Utilities',       'utilities',     '⚡', '#F59E0B', true),
  ('10000000-0000-0000-0000-000000000007', null, 'Housing',         'housing',       '🏠', '#6366F1', true),
  ('10000000-0000-0000-0000-000000000008', null, 'Travel',          'travel',        '✈️', '#14B8A6', true),
  ('10000000-0000-0000-0000-000000000009', null, 'Education',       'education',     '📚', '#84CC16', true),
  ('10000000-0000-0000-0000-000000000010', null, 'Income',          'income',        '💰', '#22C55E', true),
  ('10000000-0000-0000-0000-000000000011', null, 'Others',          'others',        '📦', '#94A3B8', true)
on conflict (id) do nothing;
