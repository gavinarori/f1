import type { ShopifyCollection, ShopifyProduct } from '@/lib/shopify/types';

// Minimal mock seed for collections
export const mockCollections: ShopifyCollection[] = [
  {
    id: 'col-featured',
    title: 'Featured',
    handle: 'featured',
    description: 'Editor\'s picks and best sellers.',
    image: { url: '/next.svg', altText: 'Featured' },
  },
  {
    id: 'col-seating',
    title: 'Seating',
    handle: 'seating',
    description: 'Chairs, stools and sofas for any room.',
    image: { url: '/vercel.svg', altText: 'Seating' },
  },
  {
    id: 'col-lighting',
    title: 'Lighting',
    handle: 'lighting',
    description: 'Illuminate your space with style.',
    image: { url: '/globe.svg', altText: 'Lighting' },
  },
];

function money(amount: string) {
  return { amount, currencyCode: 'USD' } as const;
}

// Minimal mock seed for products
export const mockProducts: ShopifyProduct[] = [
  {
    id: 'prod-lamp-aurora',
    title: 'Aurora Table Lamp',
    description: 'A sleek table lamp with a warm glow for cozy evenings.',
    descriptionHtml: '<p>A sleek table lamp with a warm glow for cozy evenings.</p>',
    handle: 'aurora-table-lamp',
    productType: 'lighting',
    category: { id: 'cat-lighting', name: 'Lighting' },
    options: [
      { id: 'opt-color', name: 'Color', values: ['Black', 'White'] },
    ],
    images: {
      edges: [
        { node: { url: '/public/file.svg'.replace('/public', ''), altText: 'Aurora Lamp', thumbhash: undefined } },
      ],
    },
    priceRange: { minVariantPrice: money('89.00') },
    compareAtPriceRange: { minVariantPrice: money('109.00') },
    variants: {
      edges: [
        {
          node: {
            id: 'var-aurora-black',
            title: 'Black',
            price: money('89.00'),
            availableForSale: true,
            selectedOptions: [
              { name: 'Color', value: 'Black' },
            ],
          },
        },
        {
          node: {
            id: 'var-aurora-white',
            title: 'White',
            price: money('89.00'),
            availableForSale: true,
            selectedOptions: [
              { name: 'Color', value: 'White' },
            ],
          },
        },
      ],
    },
  },
  {
    id: 'prod-chair-nimbus',
    title: 'Nimbus Lounge Chair',
    description: 'Comfort-first lounge chair with supportive cushioning.',
    descriptionHtml: '<p>Comfort-first lounge chair with supportive cushioning.</p>',
    handle: 'nimbus-lounge-chair',
    productType: 'seating',
    category: { id: 'cat-seating', name: 'Seating' },
    options: [
      { id: 'opt-fabric', name: 'Fabric', values: ['Linen', 'Wool'] },
    ],
    images: {
      edges: [
        { node: { url: '/public/window.svg'.replace('/public', ''), altText: 'Nimbus Chair', thumbhash: undefined } },
      ],
    },
    priceRange: { minVariantPrice: money('399.00') },
    compareAtPriceRange: { minVariantPrice: money('449.00') },
    variants: {
      edges: [
        {
          node: {
            id: 'var-nimbus-linen',
            title: 'Linen',
            price: money('399.00'),
            availableForSale: true,
            selectedOptions: [
              { name: 'Fabric', value: 'Linen' },
            ],
          },
        },
        {
          node: {
            id: 'var-nimbus-wool',
            title: 'Wool',
            price: money('419.00'),
            availableForSale: true,
            selectedOptions: [
              { name: 'Fabric', value: 'Wool' },
            ],
          },
        },
      ],
    },
  },
  {
    id: 'prod-pillow-cloud',
    title: 'Cloud Throw Pillow',
    description: 'Soft throw pillow for couches or beds.',
    descriptionHtml: '<p>Soft throw pillow for couches or beds.</p>',
    handle: 'cloud-throw-pillow',
    productType: 'pillows',
    category: { id: 'cat-pillows', name: 'Pillows' },
    options: [
      { id: 'opt-size', name: 'Size', values: ['18x18', '22x22'] },
    ],
    images: {
      edges: [
        { node: { url: '/public/next.svg'.replace('/public', ''), altText: 'Cloud Pillow', thumbhash: undefined } },
      ],
    },
    priceRange: { minVariantPrice: money('29.00') },
    compareAtPriceRange: { minVariantPrice: money('0') },
    variants: {
      edges: [
        {
          node: {
            id: 'var-cloud-18',
            title: '18x18',
            price: money('29.00'),
            availableForSale: true,
            selectedOptions: [
              { name: 'Size', value: '18x18' },
            ],
          },
        },
        {
          node: {
            id: 'var-cloud-22',
            title: '22x22',
            price: money('35.00'),
            availableForSale: true,
            selectedOptions: [
              { name: 'Size', value: '22x22' },
            ],
          },
        },
      ],
    },
  },
];

export function findProductByHandle(handle: string): ShopifyProduct | null {
  return mockProducts.find(p => p.handle === handle) || null;
}

export function listProductsByCollectionHandle(handle: string): ShopifyProduct[] {
  if (handle === 'featured') {
    return mockProducts.slice(0, 8);
  }
  return mockProducts.filter(p => p.productType === handle);
}


