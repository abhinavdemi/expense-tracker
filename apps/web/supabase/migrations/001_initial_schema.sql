-- Enable required extensions
create extension if not exists "uuid-ossp";
create extension if not exists "pg_trgm"; -- for text search

-- ─── Users ───────────────────────────────────────────────────────────────────
create table public.users (
  id uuid references auth.users(id) on delete cascade primary key,
  email text not null unique,
  full_name text,
  avatar_url text,
  base_currency text not null default 'USD',
  monthly_budget numeric(12,2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.users enable row level security;
create policy "users: own row" on public.users
  using (auth.uid() = id);
create policy "users: insert own row" on public.users
  for insert with check (auth.uid() = id);
create policy "users: update own row" on public.users
  for update using (auth.uid() = id);

-- ─── Categories ──────────────────────────────────────────────────────────────
create table public.categories (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references public.users(id) on delete cascade,  -- null = system default
  name text not null,
  slug text not null,
  icon text not null default '💰',
  color text not null default '#6366F1',
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

-- Enforce slug uniqueness per user and for system defaults separately
-- (user_id can be NULL for system defaults; NULLs aren't equal in standard unique constraints)
create unique index categories_user_slug on public.categories(user_id, slug) where user_id is not null;
create unique index categories_default_slug on public.categories(slug) where user_id is null;

alter table public.categories enable row level security;
create policy "categories: read own + defaults" on public.categories
  for select using (user_id = auth.uid() or user_id is null);
create policy "categories: insert own" on public.categories
  for insert with check (user_id = auth.uid());
create policy "categories: update own" on public.categories
  for update using (user_id = auth.uid());
create policy "categories: delete own" on public.categories
  for delete using (user_id = auth.uid());

-- ─── Tags ─────────────────────────────────────────────────────────────────────
create table public.tags (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.users(id) on delete cascade,
  name text not null,
  color text not null default '#64748B',
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

alter table public.tags enable row level security;
create policy "tags: own" on public.tags using (user_id = auth.uid());
create policy "tags: insert own" on public.tags for insert with check (user_id = auth.uid());
create policy "tags: update own" on public.tags for update using (user_id = auth.uid());
create policy "tags: delete own" on public.tags for delete using (user_id = auth.uid());

-- ─── Recurring Templates ─────────────────────────────────────────────────────
create table public.recurring_templates (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.users(id) on delete cascade,
  title text not null,
  description text,
  amount numeric(12,2) not null,
  currency text not null default 'USD',
  category_id uuid not null references public.categories(id),
  recurring_config jsonb not null,
  next_due_date date not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.recurring_templates enable row level security;
create policy "recurring_templates: own" on public.recurring_templates
  using (user_id = auth.uid());
create policy "recurring_templates: insert own" on public.recurring_templates
  for insert with check (user_id = auth.uid());
create policy "recurring_templates: update own" on public.recurring_templates
  for update using (user_id = auth.uid());
create policy "recurring_templates: delete own" on public.recurring_templates
  for delete using (user_id = auth.uid());

-- ─── Expenses ─────────────────────────────────────────────────────────────────
create table public.expenses (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.users(id) on delete cascade,
  title text not null,
  description text,
  amount numeric(12,2) not null,             -- in base currency
  original_amount numeric(12,2) not null,    -- in original currency
  original_currency text not null default 'USD',
  exchange_rate numeric(16,8) not null default 1,
  category_id uuid not null references public.categories(id),
  receipt_url text,
  receipt_ocr_data jsonb,
  is_recurring boolean not null default false,
  recurring_template_id uuid references public.recurring_templates(id) on delete set null,
  recurring_config jsonb,
  expense_date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index expenses_user_date on public.expenses(user_id, expense_date desc);
create index expenses_user_category on public.expenses(user_id, category_id);
create index expenses_search on public.expenses using gin(to_tsvector('english', title || ' ' || coalesce(description, '')));

alter table public.expenses enable row level security;
create policy "expenses: own" on public.expenses using (user_id = auth.uid());
create policy "expenses: insert own" on public.expenses for insert with check (user_id = auth.uid());
create policy "expenses: update own" on public.expenses for update using (user_id = auth.uid());
create policy "expenses: delete own" on public.expenses for delete using (user_id = auth.uid());

-- ─── Expense Tags (join table) ────────────────────────────────────────────────
create table public.expense_tags (
  expense_id uuid not null references public.expenses(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  primary key (expense_id, tag_id)
);

alter table public.expense_tags enable row level security;
create policy "expense_tags: own via expense" on public.expense_tags
  using (
    exists (
      select 1 from public.expenses e
      where e.id = expense_id and e.user_id = auth.uid()
    )
  );
create policy "expense_tags: insert own" on public.expense_tags
  for insert with check (
    exists (
      select 1 from public.expenses e
      where e.id = expense_id and e.user_id = auth.uid()
    )
  );
create policy "expense_tags: delete own" on public.expense_tags
  for delete using (
    exists (
      select 1 from public.expenses e
      where e.id = expense_id and e.user_id = auth.uid()
    )
  );

-- ─── Budgets ──────────────────────────────────────────────────────────────────
create table public.budgets (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.users(id) on delete cascade,
  category_id uuid references public.categories(id) on delete cascade, -- null = overall budget
  month text not null,  -- YYYY-MM format
  limit_amount numeric(12,2) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, category_id, month)
);

-- Partial unique index for overall budgets (category_id IS NULL).
-- Cannot use WHERE in inline UNIQUE constraints; must be a separate index.
create unique index budgets_user_month_overall on public.budgets(user_id, month)
  where category_id is null;

alter table public.budgets enable row level security;
create policy "budgets: own" on public.budgets using (user_id = auth.uid());
create policy "budgets: insert own" on public.budgets for insert with check (user_id = auth.uid());
create policy "budgets: update own" on public.budgets for update using (user_id = auth.uid());
create policy "budgets: delete own" on public.budgets for delete using (user_id = auth.uid());

-- ─── Notifications ────────────────────────────────────────────────────────────
create table public.notifications (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.users(id) on delete cascade,
  type text not null,
  title text not null,
  message text not null,
  data jsonb,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index notifications_user_unread on public.notifications(user_id, is_read, created_at desc);

alter table public.notifications enable row level security;
create policy "notifications: own" on public.notifications for select using (user_id = auth.uid());
create policy "notifications: insert own" on public.notifications for insert with check (user_id = auth.uid());
create policy "notifications: update own" on public.notifications for update using (user_id = auth.uid());
create policy "notifications: delete own" on public.notifications for delete using (user_id = auth.uid());

-- ─── Push Subscriptions ───────────────────────────────────────────────────────
create table public.push_subscriptions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

alter table public.push_subscriptions enable row level security;
create policy "push_subscriptions: own" on public.push_subscriptions using (user_id = auth.uid());
create policy "push_subscriptions: insert own" on public.push_subscriptions
  for insert with check (user_id = auth.uid());
create policy "push_subscriptions: delete own" on public.push_subscriptions
  for delete using (user_id = auth.uid());

-- ─── Updated_at triggers ──────────────────────────────────────────────────────
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger users_updated_at before update on public.users
  for each row execute function public.handle_updated_at();
create trigger expenses_updated_at before update on public.expenses
  for each row execute function public.handle_updated_at();
create trigger recurring_templates_updated_at before update on public.recurring_templates
  for each row execute function public.handle_updated_at();
create trigger budgets_updated_at before update on public.budgets
  for each row execute function public.handle_updated_at();

-- ─── Auto-create user profile on auth signup ──────────────────────────────────
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.users (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
