import React, { useEffect, useRef, useState } from 'react';
import { Check, Heart, Plus, Search, SlidersHorizontal, Star, Truck, ShieldCheck } from 'lucide-react';
import { FALLBACK_PRODUCTS, fetchProductsPaginatedFromApi, getProducts, mapProductFromApi } from '../data/shopProducts';
import { getBestSellersApi } from '../../../shared/config/api';
import { useCart } from '../../../shared/context/CartContext';
import { useFeatures } from '../../../shared/context/FeaturesContext';
import { formatMoney } from '../../../shared/cart/cartModel';
import { usePageMeta } from '../../../shared/hooks/usePageMeta';
import { PAGES } from '../../../shared/seo/publicPages';

const PAGE_SIZE = 12;
const SAVED_KEY = 'seaandtea_saved_products';

const CATEGORIES = [
  { id: 'all', name: 'All Products' },
  {
    id: 'tea',
    name: 'Ceylon Tea',
    image: 'https://images.unsplash.com/photo-1564890369478-c89ca6d9cde9?auto=format&fit=crop&w=160&q=80'
  },
  {
    id: 'spices',
    name: 'Spices & Pantry',
    image: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=160&q=80'
  },
  {
    id: 'sea',
    name: 'Beach & Resort Wear',
    image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=160&q=80'
  },
  {
    id: 'souvenirs',
    name: 'Handcrafts & Masks',
    image: 'https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=160&q=80'
  },
  {
    id: 'beauty',
    name: 'Ayurvedic Wellness',
    image: 'https://images.unsplash.com/photo-1512290923902-8a9f81dc236c?auto=format&fit=crop&w=160&q=80'
  }
];

const CATEGORY_LABELS = {
  tea: 'Ceylon Tea',
  spices: 'Spices & Pantry',
  sea: 'Beach & Resort Wear',
  souvenirs: 'Handcrafts & Masks',
  beauty: 'Ayurvedic Wellness',
  clothing: 'Clothing & Textiles',
  other: 'Other'
};

const SORTS = [
  { id: 'featured', label: 'Featured' },
  { id: 'newest', label: 'Newest' },
  { id: 'price-asc', label: 'Price: Low to High' },
  { id: 'price-desc', label: 'Price: High to Low' }
];

const HERO_IMAGE = 'https://images.unsplash.com/photo-1594631252845-29fc4cc8cde9?auto=format&fit=crop&w=1600&q=80';

function readSaved() {
  try {
    const parsed = JSON.parse(localStorage.getItem(SAVED_KEY) || '[]');
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function discountOf(product) {
  if (product.discountPercentage != null) return Number(product.discountPercentage);
  if (product.originalPrice && product.originalPrice > product.price) {
    return Math.round((1 - product.price / product.originalPrice) * 100);
  }
  return null;
}

function kicker(product) {
  const parts = [product.region, product.productType].filter(Boolean);
  if (parts.length) return parts.join(' · ');
  return CATEGORY_LABELS[product.category] || 'Sri Lanka';
}

function sortParam(sort) {
  if (sort === 'price-asc') return { sortBy: 'currentPrice', sortDirection: 'asc' };
  if (sort === 'price-desc') return { sortBy: 'currentPrice', sortDirection: 'desc' };
  if (sort === 'newest') return { sortBy: 'createdAt', sortDirection: 'desc' };
  return { sortBy: 'rating', sortDirection: 'desc' };
}

const Shop = () => {
  usePageMeta({
    title: PAGES.shop.title,
    description: PAGES.shop.description,
    canonical: PAGES.shop.path,
    image: PAGES.shop.image
  });
  const { addProduct } = useCart();
  const features = useFeatures();
  const catalogRef = useRef(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [sort, setSort] = useState('featured');
  const [onlyBest, setOnlyBest] = useState(false);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [onSale, setOnSale] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [saved, setSaved] = useState(readSaved);
  const [addedId, setAddedId] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => setSearchTerm(searchInput.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      try {
        let content = [];
        let pages = 0;
        let count = 0;
        if (onlyBest) {
          const data = await getBestSellersApi(page, PAGE_SIZE);
          content = (Array.isArray(data.content) ? data.content : []).map(mapProductFromApi).filter(Boolean);
          pages = data.totalPages ?? 1;
          count = data.totalElements ?? content.length;
        } else {
          const data = await fetchProductsPaginatedFromApi({
            category: selectedCategory === 'all' ? undefined : selectedCategory,
            searchTerm: searchTerm || undefined,
            page,
            size: PAGE_SIZE,
            ...sortParam(sort)
          });
          content = data.content || [];
          pages = data.totalPages ?? 0;
          count = data.totalElements ?? 0;
        }
        if (onlyBest && selectedCategory !== 'all') {
          content = content.filter((product) => product.category === selectedCategory);
        }
        if (onlyBest && searchTerm) {
          const query = searchTerm.toLowerCase();
          content = content.filter((product) => `${product.title} ${product.description}`.toLowerCase().includes(query));
        }
        if (sort === 'featured') {
          content = [...content].sort((a, b) => Number(b.isBestSeller) - Number(a.isBestSeller) || (b.rating || 0) - (a.rating || 0));
        }
        if (!cancelled) {
          setProducts(content);
          setTotalPages(pages);
          setTotalElements(count);
        }
      } catch (error) {
        console.warn('Products API unavailable, using local:', error);
        if (!cancelled) {
          const stored = getProducts();
          let local = (stored.length ? stored : FALLBACK_PRODUCTS).map((product) => mapProductFromApi(product)).filter(Boolean);
          if (selectedCategory !== 'all') {
            local = local.filter((product) => product.category === selectedCategory);
          }
          if (searchTerm) {
            const query = searchTerm.toLowerCase();
            local = local.filter((product) => `${product.title} ${product.description}`.toLowerCase().includes(query));
          }
          if (onlyBest) {
            local = local.filter((product) => product.isBestSeller);
          }
          setProducts(local);
          setTotalPages(1);
          setTotalElements(local.length);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [page, selectedCategory, searchTerm, sort, onlyBest]);

  const visible = products.filter((product) => {
    if (inStockOnly && product.inStock === false) return false;
    if (onSale && !discountOf(product)) return false;
    return true;
  });

  const chooseCategory = (id) => {
    setSelectedCategory(id);
    setOnlyBest(false);
    setPage(0);
  };

  const scrollToCatalog = () => {
    catalogRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  };

  const toggleSaved = (id) => {
    setSaved((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      localStorage.setItem(SAVED_KEY, JSON.stringify([...next]));
      return next;
    });
  };

  const handleAdd = async (product) => {
    await addProduct({ ...product, subtitle: kicker(product) }, 1);
    setAddedId(product.id);
    window.setTimeout(() => setAddedId((current) => (current === product.id ? null : current)), 1200);
  };

  return (
    <div className="min-h-screen bg-sand text-ink">
      <section className="border-b border-gray-200 bg-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-16">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-ink/50">The shop</p>
            <h1 className="mt-3 font-display text-4xl text-ink md:text-5xl">Sri Lankan shop</h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-ink/70 md:text-lg">
              Discover authentic Sri Lankan products, from premium Ceylon tea to handcrafted souvenirs, delivered directly to your home.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                className="inline-flex items-center justify-center rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white hover:bg-primary-800"
                onClick={() => {
                  setOnlyBest(true);
                  setSelectedCategory('all');
                  setPage(0);
                  scrollToCatalog();
                }}
              >
                Shop Best Sellers
                <span className="ml-2" aria-hidden="true">→</span>
              </button>
              <button
                type="button"
                className="inline-flex items-center justify-center rounded-full border border-gray-300 bg-white px-6 py-3 text-sm font-semibold text-ink hover:border-ink"
                onClick={() => {
                  setOnlyBest(false);
                  setSelectedCategory('tea');
                  setPage(0);
                  scrollToCatalog();
                }}
              >
                Browse Ceylon Teas
              </button>
            </div>
          </div>
          <div className="overflow-hidden rounded-3xl bg-primary-100">
            <img
              src={HERO_IMAGE}
              alt="Ceylon tea with dried flowers and an open book"
              className="h-72 w-full object-cover sm:h-80 lg:h-[22rem]"
            />
          </div>
        </div>
      </section>

      <section className="border-b border-gray-200 bg-white">
        <ul className="mx-auto flex max-w-5xl flex-col items-center justify-center gap-3 px-4 py-4 text-sm text-ink/80 sm:flex-row sm:gap-0">
          {[
            { icon: Check, label: 'Direct from Sri Lankan Artisans' },
            { icon: Truck, label: 'Free Worldwide Shipping over $50' },
            { icon: ShieldCheck, label: '30-Day Quality Guarantee' }
          ].map((item, index) => (
            <li key={item.label} className="inline-flex items-center">
              {index > 0 && <span className="mx-4 hidden text-ink/30 sm:inline" aria-hidden="true">·</span>}
              <span className="inline-flex items-center gap-2">
                <item.icon className="h-4 w-4 text-emerald-700" />
                {item.label}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section ref={catalogRef} className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex gap-3 overflow-x-auto pb-2">
          {CATEGORIES.map((category) => {
            const active = !onlyBest && selectedCategory === category.id;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => chooseCategory(category.id)}
                className={`inline-flex shrink-0 items-center gap-3 rounded-2xl border bg-white py-1.5 pl-1.5 pr-4 text-left text-sm font-medium leading-tight ${
                  active ? 'border-ink text-ink shadow-sm' : 'border-gray-200 text-ink/80 hover:border-gray-400'
                }`}
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-sand">
                  {category.id === 'all' ? (
                    <span className="grid h-full w-full grid-cols-2">
                      {CATEGORIES.filter((item) => item.image).slice(0, 4).map((item) => (
                        <img key={item.id} src={item.image} alt="" className="h-full w-full object-cover" />
                      ))}
                    </span>
                  ) : (
                    <img src={category.image} alt="" className="h-full w-full object-cover" />
                  )}
                </span>
                <span className="max-w-[7.25rem]">{category.name}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <form className="relative max-w-md flex-1" onSubmit={(event) => event.preventDefault()}>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" />
            <input
              type="search"
              value={searchInput}
              onChange={(event) => {
                setSearchInput(event.target.value);
                setPage(0);
              }}
              placeholder="Search products..."
              aria-label="Search products"
              className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-ink"
            />
          </form>
          <div className="flex items-center gap-2">
            <div className="relative">
              <button
                type="button"
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm font-medium"
                aria-expanded={filterOpen}
                onClick={() => setFilterOpen((open) => !open)}
              >
                <SlidersHorizontal className="h-4 w-4" />
                Filter
              </button>
              {filterOpen && (
                <div className="absolute right-0 z-20 mt-2 w-56 rounded-2xl border border-gray-200 bg-white p-3 text-sm shadow-lg">
                  <label className="flex items-center gap-2 py-1">
                    <input type="checkbox" checked={inStockOnly} onChange={(event) => setInStockOnly(event.target.checked)} />
                    In stock
                  </label>
                  <label className="flex items-center gap-2 py-1">
                    <input type="checkbox" checked={onSale} onChange={(event) => setOnSale(event.target.checked)} />
                    On sale
                  </label>
                  <label className="flex items-center gap-2 py-1">
                    <input
                      type="checkbox"
                      checked={onlyBest}
                      onChange={(event) => {
                        setOnlyBest(event.target.checked);
                        setPage(0);
                      }}
                    />
                    Best sellers
                  </label>
                </div>
              )}
            </div>
            <label className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm">
              <span className="text-ink/60">Sort by:</span>
              <select
                aria-label="Sort products"
                value={sort}
                onChange={(event) => {
                  setSort(event.target.value);
                  setPage(0);
                }}
                className="bg-transparent font-medium outline-none"
              >
                {SORTS.map((option) => (
                  <option key={option.id} value={option.id}>{option.label}</option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {loading ? (
          <p className="py-20 text-center text-ink/60">Loading products...</p>
        ) : (
          <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
            {visible.map((product) => {
              const discount = discountOf(product);
              const savedItem = saved.has(product.id);
              return (
                <article key={product.id}>
                  <div className="relative overflow-hidden rounded-2xl bg-white">
                    <img src={product.image} alt={product.title} className="aspect-square w-full object-cover" />
                    {product.isBestSeller || (product.badge && String(product.badge).toLowerCase().includes('best')) ? (
                      <span className="absolute left-3 top-3 rounded-md bg-[#1c2430] px-2 py-1 text-[10px] font-semibold tracking-wide text-white">
                        BEST SELLER
                      </span>
                    ) : discount ? (
                      <span className="absolute left-3 top-3 rounded-md bg-[#8a5a32] px-2 py-1 text-[10px] font-semibold tracking-wide text-white">
                        {discount}% OFF
                      </span>
                    ) : null}
                    <button
                      type="button"
                      aria-label={savedItem ? `Remove ${product.title} from saved` : `Save ${product.title}`}
                      onClick={() => toggleSaved(product.id)}
                      className="absolute right-3 top-3 rounded-full bg-white p-2 text-ink shadow-sm"
                    >
                      <Heart className={`h-4 w-4 ${savedItem ? 'fill-red-500 text-red-500' : ''}`} />
                    </button>
                    {product.inStock === false && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/45">
                        <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-ink">Out of stock</span>
                      </div>
                    )}
                  </div>
                  <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink/45">{kicker(product)}</p>
                  <h2 className="mt-1 text-sm font-semibold leading-snug text-ink">{product.title}</h2>
                  <p className="mt-1 flex items-center gap-1 text-xs text-ink/70">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    <span className="font-semibold text-ink">{Number(product.rating || 0).toFixed(1)}</span>
                    <span>({product.reviews || 0})</span>
                  </p>
                  <div className="mt-2 flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0e6b62]">
                        {formatMoney(product.price, 'USD')}
                        {product.originalPrice ? (
                          <span className="ml-2 font-normal text-ink/40 line-through">{formatMoney(product.originalPrice, 'USD')}</span>
                        ) : null}
                      </p>
                      {discount ? <p className="text-xs font-semibold text-[#0e6b62]">{discount}% OFF</p> : null}
                    </div>
                    {features.cart && <button
                      type="button"
                      disabled={product.inStock === false}
                      aria-label={addedId === product.id ? `Added ${product.title}` : `Add ${product.title} to cart`}
                      onClick={() => handleAdd(product)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-ink hover:border-ink disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {addedId === product.id ? 'Added' : 'Add'}
                    </button>}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {!loading && visible.length === 0 && (
          <div className="py-16 text-center">
            <p className="text-ink/70">No products found matching your criteria.</p>
            <button
              type="button"
              className="mt-4 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white"
              onClick={() => {
                setSearchInput('');
                setSearchTerm('');
                setSelectedCategory('all');
                setOnlyBest(false);
                setInStockOnly(false);
                setOnSale(false);
                setPage(0);
              }}
            >
              Clear filters
            </button>
          </div>
        )}

        {totalPages > 1 && !loading && (
          <div className="mt-10 flex items-center justify-center gap-3 text-sm">
            <button type="button" className="rounded-full border border-gray-300 px-4 py-2 disabled:opacity-40" disabled={page === 0} onClick={() => setPage((current) => Math.max(0, current - 1))}>
              Previous
            </button>
            <span className="text-ink/70">Page {page + 1} of {totalPages} ({totalElements} products)</span>
            <button type="button" className="rounded-full border border-gray-300 px-4 py-2 disabled:opacity-40" disabled={page >= totalPages - 1} onClick={() => setPage((current) => Math.min(totalPages - 1, current + 1))}>
              Next
            </button>
          </div>
        )}
      </section>
    </div>
  );
};

export default Shop;
