// Single source of truth for shop products. Uses backend API when available; falls back to localStorage.

import { getProductsApi, getProductByIdApi, listProductsApi } from '../../../shared/config/api';

const STORAGE_KEY = 'seaandtea_shop_products';

/** Shown when the products API cannot be reached, so the shop still matches the catalog. */
export const FALLBACK_PRODUCTS = [
  {
    id: 1,
    name: 'Ceylon Orange Pekoe 100g',
    description: 'Loose-leaf black tea from the Dimbula region. Bright, citrus, and malty.',
    imageUrls: ['https://images.unsplash.com/photo-1564890369478-c89ca6d9cde9?auto=format&fit=crop&w=800&q=80'],
    currentPrice: 18,
    originalPrice: 24,
    discountPercentage: 25,
    category: 'tea',
    rating: 4.8,
    reviewCount: 86,
    isBestSeller: true
  },
  {
    id: 2,
    name: 'Nuwara Eliya Silver Tips',
    description: 'High-grown white tips with a light floral cup. Packed in a sealed tin.',
    imageUrls: ['https://images.unsplash.com/photo-1571934811356-5cc061b6821f?auto=format&fit=crop&w=800&q=80'],
    currentPrice: 32,
    category: 'tea',
    rating: 4.9,
    reviewCount: 41,
    isBestSeller: true
  },
  {
    id: 3,
    name: 'Ceylon Cinnamon Quills',
    description: 'Hand-rolled Alba quills. Use whole in curries or steep for tea.',
    imageUrls: ['https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=800&q=80'],
    currentPrice: 12,
    originalPrice: 15,
    category: 'spices',
    rating: 4.7,
    reviewCount: 54,
    isBestSeller: false
  },
  {
    id: 4,
    name: 'Handloom Beach Sarong',
    description: 'Cotton sarong woven in the south. Light enough for the beach and the train.',
    imageUrls: ['https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80'],
    currentPrice: 28,
    category: 'sea',
    rating: 4.6,
    reviewCount: 33,
    isBestSeller: false
  },
  {
    id: 5,
    name: 'Kandy Wooden Mask',
    description: 'Small painted mask based on hill-country dance designs.',
    imageUrls: ['https://images.unsplash.com/photo-1577083552431-6e5fd01988ec?auto=format&fit=crop&w=800&q=80'],
    currentPrice: 45,
    originalPrice: 55,
    category: 'souvenirs',
    rating: 4.8,
    reviewCount: 22,
    isBestSeller: false
  },
  {
    id: 6,
    name: 'Virgin Coconut Hair Oil',
    description: 'Cold-pressed coconut oil in a 200ml bottle for hair and skin.',
    imageUrls: ['https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=800&q=80'],
    currentPrice: 16,
    category: 'beauty',
    rating: 4.5,
    reviewCount: 19,
    isBestSeller: false
  },
  {
    id: 7,
    name: 'Batik Cotton Shirt',
    description: 'Short-sleeve batik shirt dyed in a Colombo workshop.',
    imageUrls: ['https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=800&q=80'],
    currentPrice: 38,
    originalPrice: 48,
    category: 'clothing',
    rating: 4.4,
    reviewCount: 17,
    isBestSeller: false
  }
];

const CATALOG_DETAILS = [
  { test: /orange pekoe/i, region: 'Dimbula Region', productType: 'Black Tea' },
  { test: /silver tips/i, region: 'Nuwara Eliya', productType: 'White Tea' },
  { test: /cinnamon/i, region: 'Matara', productType: 'Spices' },
  { test: /sarong/i, region: 'Southern Coast', productType: 'Textiles' },
  { test: /mask/i, region: 'Kandy', productType: 'Handcrafts' },
  { test: /coconut/i, region: 'Southern Coast', productType: 'Wellness' },
  { test: /batik/i, region: 'Colombo', productType: 'Textiles' }
];

function catalogDetail(title) {
  const name = title || '';
  return CATALOG_DETAILS.find((item) => item.test.test(name)) || null;
}

/** Map backend product DTO to frontend shape. Supports list (imageUrls) and detail (images) response. */
export function mapProductFromApi(apiProduct) {
  if (!apiProduct) return null;
  const id = apiProduct.id != null ? Number(apiProduct.id) : null;
  const title = apiProduct.title || apiProduct.name || '';
  const imageUrls = apiProduct.imageUrls || (apiProduct.images && apiProduct.images.length
    ? apiProduct.images.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)).map(img => img.imageUrl)
    : []);
  const image = apiProduct.image || apiProduct.imageUrl || (imageUrls[0]) || apiProduct.primaryImageUrl || '';
  const currentPrice = Number(apiProduct.currentPrice) ?? Number(apiProduct.price) ?? 0;
  const originalPrice = apiProduct.originalPrice != null ? Number(apiProduct.originalPrice) : null;
  const reviewCount = apiProduct.reviewCount != null ? Number(apiProduct.reviewCount) : (apiProduct.reviews != null ? Number(apiProduct.reviews) : 0);
  const isBestSeller = apiProduct.isBestSeller === true;
  const detail = catalogDetail(title);
  return {
    id,
    title,
    category: apiProduct.category || 'tea',
    region: apiProduct.region || detail?.region || null,
    productType: apiProduct.productType || detail?.productType || null,
    price: currentPrice,
    originalPrice,
    discountPercentage: apiProduct.discountPercentage != null ? Number(apiProduct.discountPercentage) : null,
    rating: apiProduct.rating != null ? Number(apiProduct.rating) : 0,
    reviews: reviewCount,
    image,
    imageUrls: imageUrls.length ? imageUrls : (image ? [image] : []),
    description: apiProduct.description || '',
    inStock: apiProduct.isActive !== false && apiProduct.inStock !== false,
    badge: apiProduct.badge || (isBestSeller ? 'Best Seller' : null),
    isBestSeller
  };
}

/** Map frontend product to backend create/update payload (API: name, currentPrice, imageUrls, primaryImageIndex, etc.) */
export function mapProductToApi(product) {
  const imageUrls = product.imageUrls || (product.image ? [product.image] : []);
  return {
    name: (product.title || product.name || '').trim(),
    description: product.description != null ? String(product.description).slice(0, 2000) : '',
    imageUrls: imageUrls.filter(u => (u || '').trim().length > 0).slice(0, 10),
    primaryImageIndex: 0,
    currentPrice: Number(product.currentPrice ?? product.price) || 0,
    originalPrice: product.originalPrice != null ? Number(product.originalPrice) : null,
    category: (product.category || 'tea').toLowerCase(),
    rating: product.rating != null ? Number(product.rating) : 0,
    reviewCount: product.reviewCount != null ? Number(product.reviewCount) : (product.reviews != null ? Number(product.reviews) : 0),
    isBestSeller: product.isBestSeller === true || (product.badge || '').toLowerCase().includes('best seller'),
    isActive: product.isActive !== false
  };
}

export function getProducts() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    console.warn('shopProducts: failed to read localStorage', e);
  }
  return [];
}

export function saveProducts(products) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
  } catch (e) {
    console.warn('shopProducts: failed to write localStorage', e);
  }
}

export function getProductById(id) {
  const idNum = typeof id === 'string' ? parseInt(id, 10) : id;
  return getProducts().find(p => p.id === idNum);
}

/** Fetch all products from backend API (first page, up to 100); returns mapped array. Throws on failure. */
export async function fetchProductsFromApi(token) {
  const raw = await getProductsApi(token);
  const list = Array.isArray(raw) ? raw : (raw?.content ?? raw?.items ?? []);
  return list.map(mapProductFromApi).filter(Boolean);
}

/** Fetch products with filters and pagination; returns { content, totalPages, totalElements, ... } with content mapped. */
export async function fetchProductsPaginatedFromApi(params = {}) {
  const apiParams = { ...params };
  if (apiParams.sort == null && (apiParams.sortBy != null || apiParams.sortDirection != null)) {
    apiParams.sort = `${apiParams.sortBy ?? 'createdAt'},${apiParams.sortDirection ?? 'desc'}`;
  }
  const data = await listProductsApi(apiParams);
  const content = Array.isArray(data.content) ? data.content : [];
  return {
    ...data,
    content: content.map(mapProductFromApi).filter(Boolean)
  };
}

/** Fetch single product from backend by id; returns mapped product or null. */
export async function fetchProductByIdFromApi(id, token) {
  const idNum = typeof id === 'string' ? parseInt(id, 10) : id;
  const raw = await getProductByIdApi(idNum, token);
  return raw ? mapProductFromApi(raw) : null;
}
