-- Server-side order creation and admin status transition

create or replace function public.create_order(
  p_customer_name text,
  p_phone text,
  p_commune text,
  p_address text,
  p_items jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text := btrim(coalesce(p_customer_name, ''));
  v_phone text := btrim(coalesce(p_phone, ''));
  v_commune text := btrim(coalesce(p_commune, ''));
  v_address text := btrim(coalesce(p_address, ''));
  v_order_id uuid;
  v_order_number text;
  v_total integer := 0;
  v_delivery_fee integer := 0;
  v_item jsonb;
  v_variant_id uuid;
  v_qty integer;
  v_variant record;
  v_unit_price integer;
  v_line_total integer;
  v_image_url text;
  v_variant_label text;
  v_items_count integer := 0;
begin
  if v_name = '' or char_length(v_name) > 120 then
    raise exception 'Nom invalide.';
  end if;

  if v_phone = '' or char_length(v_phone) > 30 or v_phone !~ '^[0-9+()[:space:]-]{8,30}$' then
    raise exception 'Téléphone invalide.';
  end if;

  if v_commune = '' or char_length(v_commune) > 120 then
    raise exception 'Commune invalide.';
  end if;

  if v_address = '' or char_length(v_address) > 300 then
    raise exception 'Adresse invalide.';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Le panier est vide.';
  end if;

  if jsonb_array_length(p_items) > 50 then
    raise exception 'Trop d''articles.';
  end if;

  select coalesce(s.delivery_fee, 0) into v_delivery_fee
  from public.settings s
  where s.id = 1;

  v_order_number := 'ELSHV-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  insert into public.orders (
    order_number, customer_name, phone, commune, address, total, status
  ) values (
    v_order_number, v_name, v_phone, v_commune, v_address, 0, 'nouvelle'
  )
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    if jsonb_typeof(v_item->'variant_id') <> 'string' then
      raise exception 'Article invalide.';
    end if;

    v_variant_id := (v_item->>'variant_id')::uuid;
    v_qty := coalesce((v_item->>'quantity')::integer, 0);

    if v_qty <= 0 or v_qty > 99 then
      raise exception 'Quantité invalide.';
    end if;

    select
      v.id,
      v.product_id,
      v.size,
      v.color,
      v.stock,
      p.name as product_name,
      p.price,
      p.promo_price,
      p.is_active
    into v_variant
    from public.variants v
    join public.products p on p.id = v.product_id
    where v.id = v_variant_id
    for update of v;

    if not found then
      raise exception 'Produit indisponible.';
    end if;

    if v_variant.is_active is not true then
      raise exception 'Produit indisponible.';
    end if;

    if v_variant.stock < v_qty then
      raise exception 'Stock insuffisant pour %.', v_variant.product_name;
    end if;

    v_unit_price := coalesce(v_variant.promo_price, v_variant.price);
    v_line_total := v_unit_price * v_qty;
    v_total := v_total + v_line_total;

    select pi.image_url into v_image_url
    from public.product_images pi
    where pi.product_id = v_variant.product_id
    order by pi.sort_order asc, pi.created_at asc
    limit 1;

    v_variant_label := trim(
      case when v_variant.size is not null and v_variant.size <> '' then 'Taille: ' || v_variant.size else '' end ||
      case when v_variant.color is not null and v_variant.color <> '' then
        case when v_variant.size is not null and v_variant.size <> '' then ' / ' else '' end || 'Couleur: ' || v_variant.color
      else '' end
    );

    insert into public.order_items (
      order_id, variant_id, product_id, product_name, variant_label, unit_price, quantity, line_total, image_url
    ) values (
      v_order_id,
      v_variant.id,
      v_variant.product_id,
      v_variant.product_name,
      v_variant_label,
      v_unit_price,
      v_qty,
      v_line_total,
      coalesce(v_image_url, '')
    );

    v_items_count := v_items_count + 1;
  end loop;

  v_total := v_total + coalesce(v_delivery_fee, 0);

  update public.orders
  set total = v_total
  where id = v_order_id;

  return jsonb_build_object(
    'order_id', v_order_id,
    'order_number', v_order_number,
    'total', v_total,
    'delivery_fee', coalesce(v_delivery_fee, 0),
    'items_count', v_items_count
  );
end;
$$;

revoke all on function public.create_order(text, text, text, text, jsonb) from public;
grant execute on function public.create_order(text, text, text, text, jsonb) to anon, authenticated;

create or replace function public.admin_update_order_status(
  p_order_id uuid,
  p_new_status text
)
returns public.orders
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders;
  v_item record;
begin
  if not public.is_admin() then
    raise exception 'Accès refusé.';
  end if;

  if p_new_status not in ('nouvelle', 'confirmee', 'en_livraison', 'livree', 'annulee') then
    raise exception 'Statut invalide.';
  end if;

  select * into v_order
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'Commande introuvable.';
  end if;

  if v_order.status = p_new_status then
    return v_order;
  end if;

  if v_order.status = 'livree' and p_new_status <> 'livree' then
    raise exception 'Transition non autorisée.';
  end if;

  if v_order.status = 'annulee' and p_new_status <> 'annulee' then
    raise exception 'Transition non autorisée.';
  end if;

  -- Stock decrement on confirmation (once)
  if p_new_status = 'confirmee' and v_order.status = 'nouvelle' then
    for v_item in
      select oi.variant_id, oi.quantity
      from public.order_items oi
      where oi.order_id = v_order.id
    loop
      if v_item.variant_id is not null then
        update public.variants
        set stock = stock - v_item.quantity
        where id = v_item.variant_id
          and stock >= v_item.quantity;

        if not found then
          raise exception 'Stock insuffisant pour confirmer la commande.';
        end if;
      end if;
    end loop;

    update public.orders
    set status = p_new_status,
        stock_adjusted = true
    where id = v_order.id
    returning * into v_order;

    return v_order;
  end if;

  -- Stock return on cancellation after confirmation (once)
  if p_new_status = 'annulee' and v_order.status in ('confirmee', 'en_livraison') then
    if v_order.stock_adjusted = true then
      for v_item in
        select oi.variant_id, oi.quantity
        from public.order_items oi
        where oi.order_id = v_order.id
      loop
        if v_item.variant_id is not null then
          update public.variants
          set stock = stock + v_item.quantity
          where id = v_item.variant_id;
        end if;
      end loop;
    end if;

    update public.orders
    set status = p_new_status,
        stock_adjusted = false
    where id = v_order.id
    returning * into v_order;

    return v_order;
  end if;

  -- Cancel from nouvelle: no stock change
  if p_new_status = 'annulee' and v_order.status = 'nouvelle' then
    update public.orders
    set status = p_new_status,
        stock_adjusted = false
    where id = v_order.id
    returning * into v_order;
    return v_order;
  end if;

  -- Allowed forward transitions without stock side effects
  if (v_order.status = 'confirmee' and p_new_status = 'en_livraison')
     or (v_order.status = 'en_livraison' and p_new_status = 'livree')
     or (v_order.status = 'nouvelle' and p_new_status = 'en_livraison') then
    -- nouvelle -> en_livraison is not allowed because it skips confirmation/stock decrement
    if v_order.status = 'nouvelle' and p_new_status = 'en_livraison' then
      raise exception 'Veuillez confirmer la commande avant la livraison.';
    end if;

    update public.orders
    set status = p_new_status
    where id = v_order.id
    returning * into v_order;
    return v_order;
  end if;

  -- Explicitly block skipping confirmation
  if v_order.status = 'nouvelle' and p_new_status in ('en_livraison', 'livree') then
    raise exception 'Veuillez confirmer la commande avant cette étape.';
  end if;

  if v_order.status = 'confirmee' and p_new_status = 'nouvelle' then
    raise exception 'Transition non autorisée.';
  end if;

  raise exception 'Transition de statut non autorisée.';
end;
$$;

revoke all on function public.admin_update_order_status(uuid, text) from public;
grant execute on function public.admin_update_order_status(uuid, text) to authenticated;
