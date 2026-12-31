import { CONFIG } from './config.js';

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function emitChange() {
  window.dispatchEvent(new CustomEvent('store:updated'));
}

export function getCart() {
  return readStorage(CONFIG.storageKeys.cart, []);
}

export function saveCart(items) {
  writeStorage(CONFIG.storageKeys.cart, items);
  emitChange();
}

export function getCartCount() {
  return getCart().reduce((sum, item) => sum + item.quantity, 0);
}

export function getCartTotal() {
  return getCart().reduce((sum, item) => sum + item.price * item.quantity, 0);
}

export function getCartItem(id, size, color) {
  return getCart().find(
    (item) => item.id === id && item.size === size && item.color === color
  );
}

function findVariantId(product, size, color) {
  if (!Array.isArray(product.variants)) return null;
  const match = product.variants.find((variant) => variant.size === size && variant.color === color);
  return match ? match.id : null;
}

export function addToCart(product, options = {}) {
  const size = options.size || '';
  const color = options.color || '';
  const quantity = options.quantity || 1;
  const variantId = options.variantId || findVariantId(product, size, color);
  const items = getCart();
  const existing = items.find(
    (item) => item.id === product.id && item.size === size && item.color === color
  );

  if (existing) {
    existing.quantity += quantity;
    if (!existing.variantId && variantId) {
      existing.variantId = variantId;
    }
  } else {
    items.push({
      id: product.id,
      variantId,
      name: product.name,
      price: product.price,
      image: product.images[0],
      size,
      color,
      quantity
    });
  }

  saveCart(items);
  return items;
}

export function updateCartItemQuantity(id, size, color, quantity) {
  const items = getCart();
  const item = items.find(
    (entry) => entry.id === id && entry.size === size && entry.color === color
  );

  if (!item) return items;

  item.quantity = quantity;
  const nextItems = items.filter((entry) => entry.quantity > 0);
  saveCart(nextItems);
  return nextItems;
}

export function removeCartItem(id, size, color) {
  const items = getCart().filter(
    (item) => !(item.id === id && item.size === size && item.color === color)
  );
  saveCart(items);
  return items;
}

export function clearCart() {
  saveCart([]);
}

export function getFavorites() {
  return readStorage(CONFIG.storageKeys.favorites, []);
}

export function isFavorite(id) {
  return getFavorites().includes(id);
}

export function toggleFavorite(id) {
  const favorites = getFavorites();
  const index = favorites.indexOf(id);
  if (index >= 0) {
    favorites.splice(index, 1);
  } else {
    favorites.push(id);
  }
  writeStorage(CONFIG.storageKeys.favorites, favorites);
  emitChange();
  return favorites;
}

export function getFavoritesCount() {
  return getFavorites().length;
}
