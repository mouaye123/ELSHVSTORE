-- Grants required for Supabase roles (run after 001-005)

grant usage on schema public to anon, authenticated;

-- Public read access (RLS still applies)
grant select on table public.categories to anon, authenticated;
grant select on table public.products to anon, authenticated;
grant select on table public.variants to anon, authenticated;
grant select on table public.product_images to anon, authenticated;
grant select on table public.settings to anon, authenticated;

-- Authenticated users (admins are filtered by RLS)
grant select, insert, update, delete on table public.categories to authenticated;
grant select, insert, update, delete on table public.products to authenticated;
grant select, insert, update, delete on table public.variants to authenticated;
grant select, insert, update, delete on table public.product_images to authenticated;
grant select, insert, update, delete on table public.orders to authenticated;
grant select, insert, update, delete on table public.order_items to authenticated;
grant select, insert, update, delete on table public.settings to authenticated;
grant select, insert, update, delete on table public.admins to authenticated;
