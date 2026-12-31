import { supabase } from './supabase-client.js';

let productsCache = null;
let settingsCache = null;

function mapProduct(row) {
  const images = (row.product_images || [])
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    .map((image) => image.image_url)
    .filter(Boolean);

  const variants = (row.variants || []).map((variant) => ({
    id: variant.id,
    size: variant.size,
    color: variant.color,
    stock: Number(variant.stock) || 0
  }));

  const sizes = [...new Set(variants.map((variant) => variant.size).filter(Boolean))];
  const colors = [...new Set(variants.map((variant) => variant.color).filter(Boolean))];
  const promoPrice = row.promo_price !== null && row.promo_price !== undefined ? Number(row.promo_price) : null;
  const regularPrice = Number(row.price) || 0;

  return {
    id: row.id,
    name: row.name,
    category: row.categories?.slug || '',
    categoryName: row.categories?.name || '',
    price: promoPrice ?? regularPrice,
    oldPrice: promoPrice !== null ? regularPrice : null,
    sizes,
    colors,
    images: images.length ? images : ['https://placehold.co/900x1200/F4F4F4/111111?text=ELSHVStore'],
    isNew: Boolean(row.is_new),
    isBestSeller: false,
    isPromo: promoPrice !== null,
    description: row.description || '',
    variants
  };
}

export async function getProducts() {
  if (productsCache) return productsCache;

  const { data, error } = await supabase
    .from('products')
    .select(`
      id, name, slug, description, price, promo_price, is_active, is_new, created_at,
      categories ( name, slug ),
      variants ( id, size, color, stock ),
      product_images ( image_url, sort_order )
    `)
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error('Impossible de charger les produits.');
  }

  productsCache = (data || []).map(mapProduct);
  return productsCache;
}

export async function getProductById(id) {
  const products = await getProducts();
  return products.find((product) => product.id === id) || null;
}

export async function getProductsByCategory(category) {
  const products = await getProducts();
  if (!category) return products;
  return products.filter((product) => product.category === category);
}

export async function getRelatedProducts(product, limit = 4) {
  const products = await getProducts();
  return products
    .filter((item) => item.id !== product.id && item.category === product.category)
    .slice(0, limit);
}

export function getCategoryLabel(category) {
  const labels = {
    homme: 'Homme',
    femme: 'Femme',
    enfants: 'Enfants',
    accessoires: 'Accessoires',
    chaussures: 'Chaussures'
  };
  return labels[category] || category;
}

export async function getSettings() {
  if (settingsCache) return settingsCache;

  const { data, error } = await supabase
    .from('settings')
    .select('whatsapp_number, banner_text, delivery_fee')
    .eq('id', 1)
    .maybeSingle();

  if (error || !data) {
    settingsCache = {
      whatsapp_number: '225584210666',
      banner_text: '',
      delivery_fee: 0
    };
    return settingsCache;
  }

  settingsCache = data;
  return settingsCache;
}

export function clearApiCache() {
  productsCache = null;
  settingsCache = null;
}
