import { supabase } from '../supabase-client.js';

const PRODUCT_BUCKET = 'product-images';

function slugify(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function fetchCategories() {
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true });

  if (error) throw error;
  return data || [];
}

export async function saveCategory(payload, id) {
  const record = {
    name: payload.name.trim(),
    slug: slugify(payload.name),
    icon: payload.icon.trim() || 'fa-layer-group',
    sort_order: Number(payload.sort_order) || 0
  };

  const query = id
    ? supabase.from('categories').update(record).eq('id', id).select().single()
    : supabase.from('categories').insert(record).select().single();

  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export async function deleteCategory(id) {
  const { error } = await supabase.from('categories').delete().eq('id', id);
  if (error) throw error;
}

export async function fetchAdminProducts() {
  const { data, error } = await supabase
    .from('products')
    .select(`
      *,
      categories ( id, name, slug ),
      variants ( id, size, color, stock ),
      product_images ( id, image_url, sort_order )
    `)
    .order('created_at', { ascending: false });

  if (error) throw error;

  return (data || []).map((product) => ({
    ...product,
    variants: (product.variants || []).sort((a, b) => String(a.size).localeCompare(String(b.size))),
    product_images: (product.product_images || []).sort((a, b) => a.sort_order - b.sort_order)
  }));
}

export async function saveProduct(payload, id) {
  const record = {
    name: payload.name.trim(),
    slug: slugify(payload.name),
    description: payload.description.trim(),
    category_id: payload.category_id,
    price: Number(payload.price) || 0,
    promo_price: payload.promo_price === '' ? null : Number(payload.promo_price),
    is_active: Boolean(payload.is_active),
    is_new: Boolean(payload.is_new)
  };

  const query = id
    ? supabase.from('products').update(record).eq('id', id).select().single()
    : supabase.from('products').insert(record).select().single();

  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export async function deleteProduct(id) {
  const { error } = await supabase.from('products').delete().eq('id', id);
  if (error) throw error;
}

export async function toggleProductActive(product) {
  const { data, error } = await supabase
    .from('products')
    .update({ is_active: !product.is_active })
    .eq('id', product.id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function replaceVariants(productId, variants) {
  const { error: deleteError } = await supabase
    .from('variants')
    .delete()
    .eq('product_id', productId);

  if (deleteError) throw deleteError;

  if (!variants.length) return [];

  const rows = variants.map((variant) => ({
    product_id: productId,
    size: variant.size.trim(),
    color: variant.color.trim(),
    stock: Math.max(0, Number(variant.stock) || 0)
  }));

  const { data, error } = await supabase.from('variants').insert(rows).select();
  if (error) throw error;
  return data || [];
}

export async function uploadProductImages(productId, files) {
  const uploads = [];

  for (let index = 0; index < files.length; index += 1) {
    const file = files[index];
    if (!file.type.startsWith('image/')) {
      throw new Error('Seules les images sont autorisées.');
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new Error('Chaque image doit faire 5 Mo maximum.');
    }

    const extension = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
    const filePath = `${productId}/${Date.now()}-${index}.${extension || 'jpg'}`;

    const { error: uploadError } = await supabase.storage
      .from(PRODUCT_BUCKET)
      .upload(filePath, file, { upsert: false });

    if (uploadError) throw uploadError;

    const { data } = supabase.storage.from(PRODUCT_BUCKET).getPublicUrl(filePath);
    uploads.push(data.publicUrl);
  }

  return uploads;
}

export async function addProductImages(productId, urls, startOrder) {
  if (!urls.length) return [];
  const rows = urls.map((url, index) => ({
    product_id: productId,
    image_url: url,
    sort_order: startOrder + index
  }));

  const { data, error } = await supabase.from('product_images').insert(rows).select();
  if (error) throw error;
  return data || [];
}

export async function deleteProductImage(image) {
  const { error } = await supabase.from('product_images').delete().eq('id', image.id);
  if (error) throw error;
}

export async function updateVariantStock(variantId, stock) {
  const { error } = await supabase
    .from('variants')
    .update({ stock: Math.max(0, Number(stock) || 0) })
    .eq('id', variantId);

  if (error) throw error;
}

export async function fetchOrders() {
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function fetchOrderItems(orderId) {
  const { data, error } = await supabase
    .from('order_items')
    .select('*')
    .eq('order_id', orderId)
    .order('id', { ascending: true });

  if (error) throw error;
  return data || [];
}

export async function updateOrderStatus(orderId, status) {
  const { data, error } = await supabase.rpc('admin_update_order_status', {
    p_order_id: orderId,
    p_new_status: status
  });

  if (error) throw error;
  return data;
}
