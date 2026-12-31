-- RLS and policies

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.variants enable row level security;
alter table public.product_images enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.settings enable row level security;
alter table public.admins enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admins a
    where a.user_id = auth.uid()
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- Categories
drop policy if exists "Public read categories" on public.categories;
create policy "Public read categories"
on public.categories for select
to anon, authenticated
using (true);

drop policy if exists "Admin manage categories" on public.categories;
create policy "Admin manage categories"
on public.categories for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- Products
drop policy if exists "Public read active products" on public.products;
create policy "Public read active products"
on public.products for select
to anon, authenticated
using (is_active = true);

drop policy if exists "Admin manage products" on public.products;
create policy "Admin manage products"
on public.products for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- Variants
drop policy if exists "Public read variants of active products" on public.variants;
create policy "Public read variants of active products"
on public.variants for select
to anon, authenticated
using (
  exists (
    select 1 from public.products p
    where p.id = variants.product_id
      and p.is_active = true
  )
);

drop policy if exists "Admin manage variants" on public.variants;
create policy "Admin manage variants"
on public.variants for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- Product images
drop policy if exists "Public read images of active products" on public.product_images;
create policy "Public read images of active products"
on public.product_images for select
to anon, authenticated
using (
  exists (
    select 1 from public.products p
    where p.id = product_images.product_id
      and p.is_active = true
  )
);

drop policy if exists "Admin manage product images" on public.product_images;
create policy "Admin manage product images"
on public.product_images for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- Settings (public read, admin write)
drop policy if exists "Public read settings" on public.settings;
create policy "Public read settings"
on public.settings for select
to anon, authenticated
using (true);

drop policy if exists "Admin manage settings" on public.settings;
create policy "Admin manage settings"
on public.settings for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- Orders: no public read, admin only
drop policy if exists "Admin read orders" on public.orders;
create policy "Admin read orders"
on public.orders for select
to authenticated
using (public.is_admin());

drop policy if exists "Admin manage orders" on public.orders;
create policy "Admin manage orders"
on public.orders for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- Order items: no public read, admin only
drop policy if exists "Admin read order items" on public.order_items;
create policy "Admin read order items"
on public.order_items for select
to authenticated
using (public.is_admin());

drop policy if exists "Admin manage order items" on public.order_items;
create policy "Admin manage order items"
on public.order_items for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- Admins: admin only
drop policy if exists "Admin read admins" on public.admins;
create policy "Admin read admins"
on public.admins for select
to authenticated
using (public.is_admin());

drop policy if exists "Admin manage admins" on public.admins;
create policy "Admin manage admins"
on public.admins for all
to authenticated
using (public.is_admin())
with check (public.is_admin());
