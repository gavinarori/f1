import { ProductCollectionSortKey, ProductSortKey, ShopifyCart, ShopifyCollection, ShopifyProduct } from './types';

import { DEFAULT_PAGE_SIZE, DEFAULT_SORT_KEY } from './constants';
import { mockCollections, mockProducts, findProductByHandle, listProductsByCollectionHandle } from '@/lib/mock/data';

// In-memory cart store for mock mode
type InMemoryLine = {
  id: string;
  quantity: number;
  merchandiseId: string;
};

const carts = new Map<string, { id: string; lines: InMemoryLine[] }>();

function toShopifyCart(cart: { id: string; lines: InMemoryLine[] }): ShopifyCart {
  const edges = cart.lines.map(line => {
    // Try to resolve merchandise variant and product
    const variantId = line.merchandiseId;
    const product = mockProducts.find(p => p.variants.edges.some(e => e.node.id === variantId));
    const variant = product?.variants.edges.find(e => e.node.id === variantId)?.node;
    return {
      node: {
        id: line.id,
        quantity: line.quantity,
        merchandise: {
          id: variant?.id || variantId,
          title: variant?.title || 'Variant',
          price: variant?.price || { amount: '0', currencyCode: 'USD' },
          selectedOptions: variant?.selectedOptions || [],
          product: {
            title: product?.title || 'Product',
            handle: product?.handle || 'product',
            images: product?.images || { edges: [] },
          },
        },
      },
    };
  });

  const subtotal = edges.reduce((sum, edge) => sum + parseFloat(edge.node.merchandise.price.amount) * edge.node.quantity, 0);

  return {
    id: cart.id,
    lines: { edges } as any,
    cost: {
      totalAmount: { amount: subtotal.toFixed(2), currencyCode: 'USD' },
      subtotalAmount: { amount: subtotal.toFixed(2), currencyCode: 'USD' },
      totalTaxAmount: { amount: '0.00', currencyCode: 'USD' },
    },
    checkoutUrl: '/checkout',
  };
}

// Get all products
export async function getProducts({
  first = DEFAULT_PAGE_SIZE,
  sortKey = DEFAULT_SORT_KEY,
  reverse = false,
  query: searchQuery,
}: {
  first?: number;
  sortKey?: ProductSortKey;
  reverse?: boolean;
  query?: string;
}): Promise<ShopifyProduct[]> {
  let list = [...mockProducts];
  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    list = list.filter(p => p.title.toLowerCase().includes(q) || p.description.toLowerCase().includes(q));
  }
  if (sortKey === 'PRICE') {
    list.sort((a, b) => parseFloat(a.priceRange.minVariantPrice.amount) - parseFloat(b.priceRange.minVariantPrice.amount));
    if (reverse) list.reverse();
  }
  if (sortKey === 'TITLE') {
    list.sort((a, b) => a.title.localeCompare(b.title));
    if (reverse) list.reverse();
  }
  return list.slice(0, first);
}

// Get single product by handle
export async function getProduct(handle: string): Promise<ShopifyProduct | null> {
  return findProductByHandle(handle);
}

// Get collections
export async function getCollections(first = 10): Promise<ShopifyCollection[]> {
  return mockCollections.slice(0, first);
}

// Get products from a specific collection (simplified - no server-side filtering)
export async function getCollectionProducts({
  collection,
  limit = DEFAULT_PAGE_SIZE,
  sortKey = DEFAULT_SORT_KEY,
  query: searchQuery,
  reverse = false,
}: {
  collection: string;
  limit?: number;
  sortKey?: ProductCollectionSortKey;
  query?: string;
  reverse?: boolean;
}): Promise<ShopifyProduct[]> {
  let list = listProductsByCollectionHandle(collection);
  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    list = list.filter(p => p.title.toLowerCase().includes(q) || p.description.toLowerCase().includes(q));
  }
  if (sortKey === 'PRICE') {
    list.sort((a, b) => parseFloat(a.priceRange.minVariantPrice.amount) - parseFloat(b.priceRange.minVariantPrice.amount));
    if (reverse) list.reverse();
  }
  if (sortKey === 'TITLE') {
    list.sort((a, b) => a.title.localeCompare(b.title));
    if (reverse) list.reverse();
  }
  return list.slice(0, limit);
}

// Create cart
export async function createCart(): Promise<ShopifyCart> {
  const id = `cart_${Math.random().toString(36).slice(2, 10)}`;
  const cart = { id, lines: [] as InMemoryLine[] };
  carts.set(id, cart);
  return toShopifyCart(cart);
}

// Add items to cart
export async function addCartLines(
  cartId: string,
  lines: Array<{ merchandiseId: string; quantity: number }>
): Promise<ShopifyCart> {
  const cart = carts.get(cartId);
  if (!cart) throw new Error('Cart not found');
  for (const l of lines) {
    const existing = cart.lines.find(x => x.merchandiseId === l.merchandiseId);
    if (existing) existing.quantity += l.quantity;
    else cart.lines.push({ id: `line_${Math.random().toString(36).slice(2, 10)}`, merchandiseId: l.merchandiseId, quantity: l.quantity });
  }
  return toShopifyCart(cart);
}

// Update items in cart
export async function updateCartLines(
  cartId: string,
  lines: Array<{ id: string; quantity: number }>
): Promise<ShopifyCart> {
  const cart = carts.get(cartId);
  if (!cart) throw new Error('Cart not found');
  for (const l of lines) {
    const existing = cart.lines.find(x => x.id === l.id);
    if (!existing) continue;
    if (l.quantity <= 0) {
      cart.lines = cart.lines.filter(x => x.id !== l.id);
    } else {
      existing.quantity = l.quantity;
    }
  }
  return toShopifyCart(cart);
}

// Remove items from cart
export async function removeCartLines(cartId: string, lineIds: string[]): Promise<ShopifyCart> {
  const cart = carts.get(cartId);
  if (!cart) throw new Error('Cart not found');
  cart.lines = cart.lines.filter(x => !lineIds.includes(x.id));
  return toShopifyCart(cart);
}

// Get cart
export async function getCart(cartId: string): Promise<ShopifyCart | null> {
  const cart = carts.get(cartId);
  if (!cart) return null;
  return toShopifyCart(cart);
}
