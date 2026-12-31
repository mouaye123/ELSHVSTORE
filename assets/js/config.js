export const CONFIG = {
  storeName: 'ELSHVStore',
  currency: 'FCFA',
  whatsappNumber: '225584210666',
  storageKeys: {
    cart: 'elshv_cart',
    favorites: 'elshv_favorites'
  },
  dataPath: './data/products.json',
  supabaseUrl: 'https://syplvwdenkupelwbaaiz.supabase.co',
  supabaseAnonKey: 'sb_publishable_2PJLbmf0NmVVUt3UmkJuLw_gba2q5SH'
};

export function formatPrice(amount) {
  const value = Number(amount) || 0;
  return `${value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} ${CONFIG.currency}`;
}
