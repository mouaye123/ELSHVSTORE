-- Seed categories, products, variants and images
-- Run after 001-004.

do $$
declare
  v_cat_homme uuid;
  v_cat_femme uuid;
  v_cat_enfants uuid;
  v_cat_accessoires uuid;
  v_cat_chaussures uuid;
  v_product_id uuid;
begin
  insert into public.categories (name, slug, icon, sort_order)
  values ('Homme', 'homme', 'fa-person', 1)
  on conflict (slug) do update set name = excluded.name, icon = excluded.icon, sort_order = excluded.sort_order
  returning id into v_cat_homme;

  insert into public.categories (name, slug, icon, sort_order)
  values ('Femme', 'femme', 'fa-person-dress', 2)
  on conflict (slug) do update set name = excluded.name, icon = excluded.icon, sort_order = excluded.sort_order
  returning id into v_cat_femme;

  insert into public.categories (name, slug, icon, sort_order)
  values ('Enfants', 'enfants', 'fa-child', 3)
  on conflict (slug) do update set name = excluded.name, icon = excluded.icon, sort_order = excluded.sort_order
  returning id into v_cat_enfants;

  insert into public.categories (name, slug, icon, sort_order)
  values ('Accessoires', 'accessoires', 'fa-glasses', 4)
  on conflict (slug) do update set name = excluded.name, icon = excluded.icon, sort_order = excluded.sort_order
  returning id into v_cat_accessoires;

  insert into public.categories (name, slug, icon, sort_order)
  values ('Chaussures', 'chaussures', 'fa-shoe-prints', 5)
  on conflict (slug) do update set name = excluded.name, icon = excluded.icon, sort_order = excluded.sort_order
  returning id into v_cat_chaussures;

  -- p01
  insert into public.products (name, slug, description, category_id, price, promo_price, is_active, is_new)
  values ('T-shirt essentiel col rond', 't-shirt-essentiel-col-rond', 'T-shirt coupe droite, confortable au quotidien. Facile à porter avec un jean ou un pantalon cargo.', v_cat_homme, 7500, null, true, true)
  on conflict (slug) do update set name = excluded.name returning id into v_product_id;
  delete from public.variants where product_id = v_product_id;
  delete from public.product_images where product_id = v_product_id;
  insert into public.variants (product_id, size, color, stock) values
    (v_product_id, 'S', 'Noir', 10), (v_product_id, 'M', 'Noir', 10), (v_product_id, 'L', 'Noir', 10), (v_product_id, 'XL', 'Noir', 10),
    (v_product_id, 'S', 'Blanc', 10), (v_product_id, 'M', 'Blanc', 10), (v_product_id, 'L', 'Blanc', 10), (v_product_id, 'XL', 'Blanc', 10);
  insert into public.product_images (product_id, image_url, sort_order) values
    (v_product_id, 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80', 0),
    (v_product_id, 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=900&q=80', 1);

  -- p02
  insert into public.products (name, slug, description, category_id, price, promo_price, is_active, is_new)
  values ('Robe midi élégante', 'robe-midi-elegante', 'Robe midi à la silhouette soignée, idéale pour les sorties comme pour les occasions habillées.', v_cat_femme, 23000, 18500, true, true)
  on conflict (slug) do update set name = excluded.name returning id into v_product_id;
  delete from public.variants where product_id = v_product_id;
  delete from public.product_images where product_id = v_product_id;
  insert into public.variants (product_id, size, color, stock) values
    (v_product_id, 'S', 'Noir', 8), (v_product_id, 'M', 'Noir', 8), (v_product_id, 'L', 'Noir', 8),
    (v_product_id, 'S', 'Rouge', 6), (v_product_id, 'M', 'Rouge', 6), (v_product_id, 'L', 'Rouge', 6);
  insert into public.product_images (product_id, image_url, sort_order) values
    (v_product_id, 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=900&q=80', 0),
    (v_product_id, 'https://images.unsplash.com/photo-1539008835657-9e8e9680c956?auto=format&fit=crop&w=900&q=80', 1);

  -- p03
  insert into public.products (name, slug, description, category_id, price, promo_price, is_active, is_new)
  values ('Jean droit urbain', 'jean-droit-urbain', 'Jean droit avec une coupe nette, pensé pour un style urbain au quotidien.', v_cat_homme, 15000, null, true, false)
  on conflict (slug) do update set name = excluded.name returning id into v_product_id;
  delete from public.variants where product_id = v_product_id;
  delete from public.product_images where product_id = v_product_id;
  insert into public.variants (product_id, size, color, stock) values
    (v_product_id, '30', 'Bleu', 10), (v_product_id, '32', 'Bleu', 10), (v_product_id, '34', 'Bleu', 10), (v_product_id, '36', 'Bleu', 10),
    (v_product_id, '30', 'Noir', 10), (v_product_id, '32', 'Noir', 10), (v_product_id, '34', 'Noir', 10), (v_product_id, '36', 'Noir', 10);
  insert into public.product_images (product_id, image_url, sort_order) values
    (v_product_id, 'https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=900&q=80', 0),
    (v_product_id, 'https://images.unsplash.com/photo-1514311548104-ae305aac4688?auto=format&fit=crop&w=900&q=80', 1);

  -- p04
  insert into public.products (name, slug, description, category_id, price, promo_price, is_active, is_new)
  values ('Ensemble sweat enfant', 'ensemble-sweat-enfant', 'Ensemble confortable pour enfant, facile à enfiler et adapté aux journées actives.', v_cat_enfants, 14500, 12000, true, true)
  on conflict (slug) do update set name = excluded.name returning id into v_product_id;
  delete from public.variants where product_id = v_product_id;
  delete from public.product_images where product_id = v_product_id;
  insert into public.variants (product_id, size, color, stock) values
    (v_product_id, '4A', 'Gris', 8), (v_product_id, '6A', 'Gris', 8), (v_product_id, '8A', 'Gris', 8), (v_product_id, '10A', 'Gris', 8),
    (v_product_id, '4A', 'Noir', 8), (v_product_id, '6A', 'Noir', 8), (v_product_id, '8A', 'Noir', 8), (v_product_id, '10A', 'Noir', 8);
  insert into public.product_images (product_id, image_url, sort_order) values
    (v_product_id, 'https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?auto=format&fit=crop&w=900&q=80', 0),
    (v_product_id, 'https://images.unsplash.com/photo-1503919545889-aef636e10ad4?auto=format&fit=crop&w=900&q=80', 1);

  -- p05
  insert into public.products (name, slug, description, category_id, price, promo_price, is_active, is_new)
  values ('Sneakers blanches', 'sneakers-blanches', 'Sneakers basses au look épuré, faciles à associer avec une tenue décontractée.', v_cat_chaussures, 22000, null, true, false)
  on conflict (slug) do update set name = excluded.name returning id into v_product_id;
  delete from public.variants where product_id = v_product_id;
  delete from public.product_images where product_id = v_product_id;
  insert into public.variants (product_id, size, color, stock) values
    (v_product_id, '39', 'Blanc', 6), (v_product_id, '40', 'Blanc', 6), (v_product_id, '41', 'Blanc', 6), (v_product_id, '42', 'Blanc', 6), (v_product_id, '43', 'Blanc', 6), (v_product_id, '44', 'Blanc', 6);
  insert into public.product_images (product_id, image_url, sort_order) values
    (v_product_id, 'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=900&q=80', 0),
    (v_product_id, 'https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?auto=format&fit=crop&w=900&q=80', 1);

  -- p06
  insert into public.products (name, slug, description, category_id, price, promo_price, is_active, is_new)
  values ('Chemise oversize femme', 'chemise-oversize-femme', 'Chemise oversize à la coupe ample, pour un style détendu et soigné.', v_cat_femme, 13500, null, true, true)
  on conflict (slug) do update set name = excluded.name returning id into v_product_id;
  delete from public.variants where product_id = v_product_id;
  delete from public.product_images where product_id = v_product_id;
  insert into public.variants (product_id, size, color, stock) values
    (v_product_id, 'S', 'Blanc', 10), (v_product_id, 'M', 'Blanc', 10), (v_product_id, 'L', 'Blanc', 10), (v_product_id, 'XL', 'Blanc', 10),
    (v_product_id, 'S', 'Beige', 10), (v_product_id, 'M', 'Beige', 10), (v_product_id, 'L', 'Beige', 10), (v_product_id, 'XL', 'Beige', 10);
  insert into public.product_images (product_id, image_url, sort_order) values
    (v_product_id, 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=900&q=80', 0),
    (v_product_id, 'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=80', 1);

  -- p07
  insert into public.products (name, slug, description, category_id, price, promo_price, is_active, is_new)
  values ('Lunettes de soleil rétro', 'lunettes-de-soleil-retro', 'Lunettes de soleil au style rétro, une finition simple pour compléter la tenue.', v_cat_accessoires, 8500, 6500, true, false)
  on conflict (slug) do update set name = excluded.name returning id into v_product_id;
  delete from public.variants where product_id = v_product_id;
  delete from public.product_images where product_id = v_product_id;
  insert into public.variants (product_id, size, color, stock) values
    (v_product_id, 'Taille unique', 'Noir', 15),
    (v_product_id, 'Taille unique', 'Écaille', 15);
  insert into public.product_images (product_id, image_url, sort_order) values
    (v_product_id, 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=900&q=80', 0),
    (v_product_id, 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=900&q=80', 1);

  -- p08
  insert into public.products (name, slug, description, category_id, price, promo_price, is_active, is_new)
  values ('Veste légère homme', 'veste-legere-homme', 'Veste légère à la coupe structurée, adaptée aux soirées et aux sorties en ville.', v_cat_homme, 25000, null, true, false)
  on conflict (slug) do update set name = excluded.name returning id into v_product_id;
  delete from public.variants where product_id = v_product_id;
  delete from public.product_images where product_id = v_product_id;
  insert into public.variants (product_id, size, color, stock) values
    (v_product_id, 'M', 'Noir', 7), (v_product_id, 'L', 'Noir', 7), (v_product_id, 'XL', 'Noir', 7),
    (v_product_id, 'M', 'Kaki', 7), (v_product_id, 'L', 'Kaki', 7), (v_product_id, 'XL', 'Kaki', 7);
  insert into public.product_images (product_id, image_url, sort_order) values
    (v_product_id, 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=900&q=80', 0),
    (v_product_id, 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=900&q=80', 1);

  -- p09
  insert into public.products (name, slug, description, category_id, price, promo_price, is_active, is_new)
  values ('Sac bandoulière', 'sac-bandouliere', 'Sac bandoulière compact, pratique pour garder l''essentiel à portée de main.', v_cat_accessoires, 11000, null, true, true)
  on conflict (slug) do update set name = excluded.name returning id into v_product_id;
  delete from public.variants where product_id = v_product_id;
  delete from public.product_images where product_id = v_product_id;
  insert into public.variants (product_id, size, color, stock) values
    (v_product_id, 'Taille unique', 'Noir', 12),
    (v_product_id, 'Taille unique', 'Marron', 12);
  insert into public.product_images (product_id, image_url, sort_order) values
    (v_product_id, 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=900&q=80', 0),
    (v_product_id, 'https://images.unsplash.com/photo-1594223274512-ad4803739b7c?auto=format&fit=crop&w=900&q=80', 1);

  -- p10
  insert into public.products (name, slug, description, category_id, price, promo_price, is_active, is_new)
  values ('Robe enfant fleurie', 'robe-enfant-fleurie', 'Robe légère et colorée, pensée pour le confort des plus jeunes.', v_cat_enfants, 9500, null, true, false)
  on conflict (slug) do update set name = excluded.name returning id into v_product_id;
  delete from public.variants where product_id = v_product_id;
  delete from public.product_images where product_id = v_product_id;
  insert into public.variants (product_id, size, color, stock) values
    (v_product_id, '4A', 'Rouge', 8), (v_product_id, '6A', 'Rouge', 8), (v_product_id, '8A', 'Rouge', 8), (v_product_id, '10A', 'Rouge', 8),
    (v_product_id, '4A', 'Blanc', 8), (v_product_id, '6A', 'Blanc', 8), (v_product_id, '8A', 'Blanc', 8), (v_product_id, '10A', 'Blanc', 8);
  insert into public.product_images (product_id, image_url, sort_order) values
    (v_product_id, 'https://images.unsplash.com/photo-1518831959646-742c3a14ebf7?auto=format&fit=crop&w=900&q=80', 0),
    (v_product_id, 'https://images.unsplash.com/photo-1471286174890-9c112ffca5b4?auto=format&fit=crop&w=900&q=80', 1);

  -- p11
  insert into public.products (name, slug, description, category_id, price, promo_price, is_active, is_new)
  values ('Sandales minimalistes', 'sandales-minimalistes', 'Sandales simples et légères, faciles à porter au quotidien.', v_cat_chaussures, 11000, 9000, true, false)
  on conflict (slug) do update set name = excluded.name returning id into v_product_id;
  delete from public.variants where product_id = v_product_id;
  delete from public.product_images where product_id = v_product_id;
  insert into public.variants (product_id, size, color, stock) values
    (v_product_id, '37', 'Noir', 6), (v_product_id, '38', 'Noir', 6), (v_product_id, '39', 'Noir', 6), (v_product_id, '40', 'Noir', 6), (v_product_id, '41', 'Noir', 6),
    (v_product_id, '37', 'Beige', 6), (v_product_id, '38', 'Beige', 6), (v_product_id, '39', 'Beige', 6), (v_product_id, '40', 'Beige', 6), (v_product_id, '41', 'Beige', 6);
  insert into public.product_images (product_id, image_url, sort_order) values
    (v_product_id, 'https://images.unsplash.com/photo-1603487742131-4160ec999306?auto=format&fit=crop&w=900&q=80', 0),
    (v_product_id, 'https://images.unsplash.com/photo-1562273138-f46be4ebdf33?auto=format&fit=crop&w=900&q=80', 1);

  -- p12
  insert into public.products (name, slug, description, category_id, price, promo_price, is_active, is_new)
  values ('Hoodie signature', 'hoodie-signature', 'Hoodie coupe droite avec finition propre, une pièce forte du vestiaire urbain.', v_cat_homme, 20000, null, true, true)
  on conflict (slug) do update set name = excluded.name returning id into v_product_id;
  delete from public.variants where product_id = v_product_id;
  delete from public.product_images where product_id = v_product_id;
  insert into public.variants (product_id, size, color, stock) values
    (v_product_id, 'S', 'Noir', 9), (v_product_id, 'M', 'Noir', 9), (v_product_id, 'L', 'Noir', 9), (v_product_id, 'XL', 'Noir', 9),
    (v_product_id, 'S', 'Gris', 9), (v_product_id, 'M', 'Gris', 9), (v_product_id, 'L', 'Gris', 9), (v_product_id, 'XL', 'Gris', 9);
  insert into public.product_images (product_id, image_url, sort_order) values
    (v_product_id, 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=80', 0),
    (v_product_id, 'https://images.unsplash.com/photo-1578768079052-aa76e52ff62e?auto=format&fit=crop&w=900&q=80', 1);

end $$;

-- After creating your admin user in Authentication > Users, run:
-- insert into public.admins (user_id)
-- values ('YOUR-ADMIN-USER-UUID')
-- on conflict (user_id) do nothing;
