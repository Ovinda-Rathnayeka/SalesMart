import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Gavel,
  Heart,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  Search,
  Send,
  ShieldCheck,
  ShoppingCart,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  CATEGORIES,
  INITIAL_BUYER_REQUESTS,
  INITIAL_LIVE_AUCTIONS,
  INITIAL_PRODUCTS,
  PROMO_BANNERS,
  type BuyerRequest,
  type CategoryId,
  type LiveAuctionItem,
  type PhoneCondition,
  type Product,
  type RequestCategory,
} from './data/catalog';
import { api, type ApiUser } from './services/api';

interface CartItem {
  product: Product;
  variant: string;
  quantity: number;
}

type SortBy = 'latest' | 'popular' | 'price_asc' | 'price_desc' | 'rating';
type SeriesFilter = 'all' | '16' | '15' | '14' | '13' | '12';
type PriceFilter = 'all' | 'under_500' | '500_850' | 'over_850';

export function App() {
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<ApiUser | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authIdentifier, setAuthIdentifier] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authUsername, setAuthUsername] = useState('');
  const [authFirst, setAuthFirst] = useState('');
  const [authLast, setAuthLast] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPhone, setAuthPhone] = useState('');

  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [auctions, setAuctions] = useState<LiveAuctionItem[]>(
    INITIAL_LIVE_AUCTIONS,
  );
  const [requests, setRequests] = useState<BuyerRequest[]>(
    INITIAL_BUYER_REQUESTS,
  );
  const [reqModalOpen, setReqModalOpen] = useState(false);
  const [reqCat, setReqCat] = useState<RequestCategory>('part');
  const [reqTitle, setReqTitle] = useState('');
  const [reqBudget, setReqBudget] = useState('');
  const [reqNotes, setReqNotes] = useState('');

  // In-app Chat State
  const [chatPeer, setChatPeer] = useState<{
    peerName: string;
    contextTitle: string;
  } | null>(null);
  const [chatMessages, setChatMessages] = useState<
    Record<string, { id: string; sender: 'me' | 'peer'; text: string; time: string }[]>
  >({});
  const [chatDraft, setChatDraft] = useState('');

  const openWebChat = (peerName: string, contextTitle: string) => {
    const key = `${peerName}::${contextTitle}`;
    setChatMessages((prev) => {
      if (prev[key]) return prev;
      return {
        ...prev,
        [key]: [
          {
            id: `m-${Date.now()}`,
            sender: 'peer',
            text: `Hi! Feel free to message me regarding "${contextTitle}".`,
            time: 'Now',
          },
        ],
      };
    });
    setChatPeer({ peerName, contextTitle });
  };

  const sendWebChat = (textToSend?: string) => {
    if (!chatPeer) return;
    const val = (textToSend ?? chatDraft).trim();
    if (!val) return;
    const key = `${chatPeer.peerName}::${chatPeer.contextTitle}`;
    setChatMessages((prev) => ({
      ...prev,
      [key]: [
        ...(prev[key] || []),
        { id: `m-${Date.now()}`, sender: 'me', text: val, time: 'Just now' },
      ],
    }));
    if (!textToSend) setChatDraft('');
  };
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>('all');
  const [seriesFilter, setSeriesFilter] = useState<SeriesFilter>('all');
  const [priceFilter, setPriceFilter] = useState<PriceFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortBy>('latest');
  const [bannerIdx, setBannerIdx] = useState(0);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>(['p1', 'p2']);
  const [cartOpen, setCartOpen] = useState(false);
  const [sellOpen, setSellOpen] = useState(false);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [promoInput, setPromoInput] = useState('');
  const [promoApplied, setPromoApplied] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);

  // Sell Form State
  const [sellCondition, setSellCondition] =
    useState<PhoneCondition>('second_hand');
  const [sellModel, setSellModel] = useState('iPhone 15 Pro Max');
  const [sellStorage, setSellStorage] = useState('256GB');
  const [sellColor, setSellColor] = useState('Natural Titanium');
  const [sellBattery, setSellBattery] = useState('92');
  const [sellImei, setSellImei] = useState('');
  const [sellPrice, setSellPrice] = useState('');
  const [sellDesc, setSellDesc] = useState('');
  const [sellAuction, setSellAuction] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setElapsed((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const [phonesRes, reqRes] = await Promise.all([
          api.getPhones(),
          api.getRequests(),
        ]);
        if (phonesRes.phones?.length > 0) {
          const mapped: Product[] = phonesRes.phones.map((r: any) => ({
            id: `db-${r.ad_id}`,
            title: r.title,
            brand: 'Apple',
            category:
              r.condition_type === 'brand_new' ? 'brand_new' : 'second_hand',
            condition: r.condition_type,
            batteryHealth: Number(r.battery_health ?? 100),
            storage: `${r.storage_gb}GB`,
            colorFinish: r.color || 'Standard',
            imeiMasked: r.imei_masked || '35••••••0000',
            sellerName: r.seller_name || 'Verified',
            sellerRating: 4.9,
            price: Number(r.price),
            originalPrice: Math.round(Number(r.price) * 1.12),
            rating: 4.9,
            reviewCount: 1,
            soldCount: Number(r.view_count || 0),
            image:
              r.image_url ||
              'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=600&q=80',
            badge:
              r.condition_type === 'brand_new'
                ? 'SEALED'
                : `${r.battery_health ?? 95}% BH`,
            freeDelivery: true,
            warranty: r.warranty || '7 Days',
            variants: [`${r.storage_gb}GB ${r.color || 'Standard'}`],
            description: r.description || 'Verified SalesMart C2C listing.',
            specs: [
              {
                label: 'Condition',
                value:
                  r.condition_type === 'brand_new'
                    ? 'Brand New (Sealed)'
                    : 'Second-Hand (Used)',
              },
              { label: 'Battery Health', value: `${r.battery_health ?? 100}%` },
              { label: 'Storage', value: `${r.storage_gb}GB` },
              { label: 'IMEI Status', value: 'Verified Clean' },
            ],
          }));
          setProducts([...mapped, ...INITIAL_PRODUCTS]);
        }
        if (reqRes.requests?.length > 0) {
          const mappedReqs: BuyerRequest[] = reqRes.requests.map((r: any) => ({
            id: `db-req-${r.request_id}`,
            title: r.title,
            category: r.category,
            budget: Number(r.budget),
            conditionPref: r.condition_pref || 'Original / Clean',
            buyerName: r.buyer_name || 'Buyer',
            location: r.location || 'Colombo',
            notes: r.notes || '',
            timeAgo: 'Live',
            offersCount: 0,
          }));
          setRequests([...mappedReqs, ...INITIAL_BUYER_REQUESTS]);
        }
      } catch {
        // fallback to local catalog
      }
    })();
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2200);
  };

  const addToCart = (product: Product, variant?: string) => {
    const chosen = variant || product.variants[0] || 'Standard';
    setCart((prev) => {
      const idx = prev.findIndex(
        (i) => i.product.id === product.id && i.variant === chosen,
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      return [...prev, { product, variant: chosen, quantity: 1 }];
    });
    showToast(`Added ${product.title} to cart`);
  };

  const toggleWishlist = (id: string) => {
    setWishlist((prev) => {
      const exists = prev.includes(id);
      showToast(exists ? 'Removed from saved' : 'Saved to wishlist');
      return exists ? prev.filter((x) => x !== id) : [...prev, id];
    });
  };

  const placeBid = (auctionId: string, amount: number) => {
    setAuctions((prev) =>
      prev.map((a) => {
        if (a.id !== auctionId || amount <= a.currentBid) return a;
        return {
          ...a,
          currentBid: amount,
          bidCount: a.bidCount + 1,
          bids: [
            {
              id: `bid-${Date.now()}`,
              bidder: 'You',
              amount,
              timeAgo: 'Just now',
              isYou: true,
            },
            ...a.bids,
          ],
        };
      }),
    );
    showToast(`Live bid placed: $${amount}!`);
  };

  const handlePublishPhone = () => {
    const cleanImei = sellImei.replace(/\D/g, '');
    if (cleanImei.length !== 15) {
      showToast('Enter a valid 15-digit IMEI number');
      return;
    }
    const numPrice = Number(sellPrice);
    if (!numPrice || numPrice <= 0) {
      showToast('Enter a valid price');
      return;
    }
    const masked = `${cleanImei.slice(0, 6)}••••${cleanImei.slice(-4)}`;
    const bh = sellCondition === 'brand_new' ? 100 : Number(sellBattery) || 90;
    const title = `${sellModel} ${sellStorage} (${
      sellCondition === 'brand_new' ? 'Brand New' : 'Used'
    })`;
    const img =
      'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=600&q=80';

    if (sellAuction) {
      setAuctions((prev) => [
        {
          id: `auc-${Date.now()}`,
          title,
          condition: sellCondition,
          batteryHealth: bh,
          storage: sellStorage,
          colorFinish: sellColor,
          imeiMasked: masked,
          sellerName: 'You (Verified)',
          image: img,
          startingBid: numPrice,
          currentBid: numPrice,
          bidCount: 0,
          watchers: 1,
          secondsRemaining: 3600,
          bids: [],
        },
        ...prev,
      ]);
      showToast('Listed for Sunday Night Live Bidding!');
    } else {
      setProducts((prev) => [
        {
          id: `p-${Date.now()}`,
          title,
          brand: 'Apple',
          category: sellCondition === 'brand_new' ? 'brand_new' : 'second_hand',
          condition: sellCondition,
          batteryHealth: bh,
          storage: sellStorage,
          colorFinish: sellColor,
          imeiMasked: masked,
          sellerName: 'You (Verified)',
          sellerRating: 5.0,
          price: numPrice,
          originalPrice: Math.round(numPrice * 1.12),
          rating: 5.0,
          reviewCount: 1,
          soldCount: 0,
          image: img,
          badge: sellCondition === 'brand_new' ? 'SEALED' : `${bh}% BH`,
          freeDelivery: true,
          warranty:
            sellCondition === 'brand_new'
              ? '1 Year Apple Warranty'
              : '7-Day Buyer Protection',
          variants: [`${sellStorage} ${sellColor}`],
          description:
            sellDesc ||
            `Verified C2C iPhone listing. IMEI ${masked} checked clean.`,
          specs: [
            {
              label: 'Condition',
              value:
                sellCondition === 'brand_new'
                  ? 'Brand New (Sealed)'
                  : 'Second-Hand (Used)',
            },
            { label: 'Battery Health', value: `${bh}%` },
            { label: 'Storage', value: sellStorage },
            { label: 'IMEI Status', value: 'Verified Clean' },
          ],
        },
        ...prev,
      ]);
      if (authToken) {
        api
          .createPhoneAd(
            {
              brand_name: 'Apple',
              model: sellModel,
              title,
              description: sellDesc,
              price: numPrice,
              condition_type: sellCondition,
              storage_gb: Number(sellStorage.replace(/\D/g, '')) || 128,
              color: sellColor,
              battery_health: bh,
              imei: cleanImei,
            },
            authToken,
          )
          .then(() => showToast('Saved to SalesMart Cloud DB!'))
          .catch(() => showToast('Listed locally'));
      } else {
        showToast('Your iPhone is now live on SalesMart!');
      }
    }
    setSellOpen(false);
    setSellImei('');
    setSellPrice('');
    setSellDesc('');
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      const matchesCat =
        selectedCategory === 'all'
          ? true
          : selectedCategory === 'brand_new'
          ? p.condition === 'brand_new'
          : selectedCategory === 'second_hand'
          ? p.condition === 'second_hand'
          : selectedCategory === 'pro_series'
          ? p.title.toLowerCase().includes('pro')
          : p.price < 700;
      const matchesSeries =
        seriesFilter === 'all' ||
        p.title.includes(`iPhone ${seriesFilter}`);
      const matchesPrice =
        priceFilter === 'all'
          ? true
          : priceFilter === 'under_500'
          ? p.price < 500
          : priceFilter === '500_850'
          ? p.price >= 500 && p.price <= 850
          : p.price > 850;
      const matchesQuery =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.colorFinish.toLowerCase().includes(q) ||
        p.sellerName.toLowerCase().includes(q);
      return matchesCat && matchesSeries && matchesPrice && matchesQuery;
    });

    switch (sortBy) {
      case 'price_asc':
        return [...list].sort((a, b) => a.price - b.price);
      case 'price_desc':
        return [...list].sort((a, b) => b.price - a.price);
      case 'rating':
        return [...list].sort((a, b) => b.rating - a.rating);
      case 'popular':
        return [...list].sort((a, b) => b.soldCount - a.soldCount);
      default:
        return [...list].sort((a, b) => b.id.localeCompare(a.id));
    }
  }, [products, selectedCategory, seriesFilter, priceFilter, searchQuery, sortBy]);

  const cartCount = useMemo(
    () => cart.reduce((s, i) => s + i.quantity, 0),
    [cart],
  );
  const subtotal = useMemo(
    () => cart.reduce((s, i) => s + i.product.price * i.quantity, 0),
    [cart],
  );
  const discount = promoApplied ? Math.round(subtotal * 0.1) : 0;
  const total = Math.max(0, subtotal - discount);
  const banner = PROMO_BANNERS[bannerIdx];

  return (
    <div>
      <div className="promo-strip">
        ⚡ C2C iPHONE MARKETPLACE: Buy &amp; Sell Brand New or Used iPhones •{' '}
        <span>SUNDAY 9 PM LIVE BIDDING</span>
      </div>

      {/* Sticky Header */}
      <header className="header">
        <div className="container header-inner">
          <button
            className="logo"
            onClick={() => {
              setSelectedCategory('all');
              setSearchQuery('');
            }}
          >
            <img
              src="/logo.png"
              alt="SalesMart Logo"
              style={{
                width: 40,
                height: 40,
                borderRadius: 10,
                objectFit: 'cover',
                backgroundColor: '#FFFFFF',
                border: '2px solid rgba(255,255,255,0.6)',
              }}
            />
            <div style={{ textAlign: 'left', lineHeight: 1.1 }}>
              <div>SalesMart</div>
              <div
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  opacity: 0.88,
                  letterSpacing: 0.3,
                }}
              >
                Powered by Team Infinix
              </div>
            </div>
          </button>

          <div className="search-box">
            <Search size={18} color="#FF5500" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search iPhone 16 Pro, Used 15 Pro, 90%+ BH..."
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')}>
                <X size={16} color="#94A3B8" />
              </button>
            )}
            <button className="search-btn">Search</button>
          </div>

          <div className="header-actions">
            {currentUser ? (
              <button
                className="icon-btn"
                onClick={() => {
                  setAuthToken(null);
                  setCurrentUser(null);
                  showToast('Logged out');
                }}
              >
                <span>@{currentUser.username}</span>
              </button>
            ) : (
              <button
                className="icon-btn"
                onClick={() => setAuthModalOpen(true)}
              >
                <span>Sign In</span>
              </button>
            )}
            <button
              className="icon-btn"
              style={{ background: '#0F172A' }}
              onClick={() => setSellOpen(true)}
            >
              <Plus size={18} />
              <span>Sell iPhone</span>
            </button>
            <div className="icon-btn">
              <Heart size={18} />
              <span className="hide-sm">Saved</span>
              <span className="badge-pill">{wishlist.length}</span>
            </div>
            <button className="icon-btn" onClick={() => setCartOpen(true)}>
              <ShoppingCart size={18} />
              <span className="hide-sm">Cart</span>
              <span className="badge-pill">{cartCount}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="container">
        {/* Hero Carousel */}
        <section className="hero-section">
          <div className="hero-card" style={{ background: banner.bgColor }}>
            <div>
              <span
                className="hero-tag"
                style={{ backgroundColor: banner.accentColor }}
              >
                {banner.tag}
              </span>
              <h1 className="hero-title">{banner.title}</h1>
              <p className="hero-sub">{banner.subtitle}</p>
              <button
                className="hero-cta"
                onClick={() => setSelectedCategory(banner.targetCategory)}
              >
                {banner.cta} →
              </button>
            </div>
            <div className="hero-img-wrap">
              <img
                src={banner.image}
                alt={banner.title}
                className="hero-img"
                decoding="async"
              />
            </div>
          </div>
          <div className="hero-dots">
            {PROMO_BANNERS.map((b, i) => (
              <button
                key={b.id}
                aria-label={`Slide ${i + 1}`}
                className={`hero-dot ${i === bannerIdx ? 'active' : ''}`}
                onClick={() => setBannerIdx(i)}
              />
            ))}
          </div>
        </section>

        {/* Category Strip */}
        <div className="category-strip">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`cat-pill ${
                selectedCategory === cat.id ? 'active' : ''
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Sunday Night Live Bidding Section */}
        <section style={{ marginTop: 18 }}>
          <div className="section-head">
            <h2 className="section-title">
              <Gavel size={22} color="#E11D48" /> Sunday Night Live Bidding
              <span
                style={{
                  background: '#E11D48',
                  color: '#fff',
                  fontSize: 11,
                  padding: '3px 8px',
                  borderRadius: 6,
                }}
              >
                LIVE NOW
              </span>
            </h2>
            <span style={{ fontSize: 13, color: '#64748B', fontWeight: 700 }}>
              Real-time C2C iPhone Auctions
            </span>
          </div>

          <div className="flash-row" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
            {auctions.map((auc) => {
              const rem = Math.max(0, auc.secondsRemaining - elapsed);
              const mm = String(Math.floor(rem / 60)).padStart(2, '0');
              const ss = String(rem % 60).padStart(2, '0');
              return (
                <div key={auc.id} className="product-card" style={{ padding: 16 }}>
                  <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
                    <img
                      src={auc.image}
                      alt={auc.title}
                      style={{
                        width: 82,
                        height: 82,
                        borderRadius: 12,
                        objectFit: 'cover',
                      }}
                    />
                    <div style={{ flex: 1 }}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          marginBottom: 4,
                        }}
                      >
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 800,
                            padding: '2px 7px',
                            borderRadius: 6,
                            background:
                              auc.condition === 'brand_new'
                                ? '#ECFDF5'
                                : '#EFF6FF',
                            color:
                              auc.condition === 'brand_new'
                                ? '#059669'
                                : '#2563EB',
                          }}
                        >
                          {auc.condition === 'brand_new'
                            ? 'BRAND NEW'
                            : `USED • ${auc.batteryHealth}% BH`}
                        </span>
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 900,
                            color: '#E11D48',
                          }}
                        >
                          {mm}:{ss}
                        </span>
                      </div>
                      <div style={{ fontSize: 14, fontWeight: 900 }}>
                        {auc.title}
                      </div>
                      <div style={{ fontSize: 11, color: '#64748B' }}>
                        Seller: {auc.sellerName} • IMEI {auc.imeiMasked}
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      background: '#F4F6F9',
                      padding: 10,
                      borderRadius: 10,
                      marginBottom: 10,
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 11, color: '#64748B' }}>
                        Current Highest Bid
                      </div>
                      <div
                        style={{
                          fontSize: 22,
                          fontWeight: 900,
                          color: '#FF5500',
                        }}
                      >
                        ${auc.currentBid}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 11, color: '#64748B' }}>
                        {auc.watchers} watching
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 800 }}>
                        {auc.bidCount} bids
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 8 }}>
                    {[10, 25, 50].map((inc) => (
                      <button
                        key={inc}
                        onClick={() => placeBid(auc.id, auc.currentBid + inc)}
                        style={{
                          flex: 1,
                          padding: '8px 0',
                          borderRadius: 8,
                          border: '1px solid #FF5500',
                          background: '#FFF0E6',
                          color: '#FF5500',
                          fontWeight: 900,
                          fontSize: 12,
                        }}
                      >
                        +${inc}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Buyer Requests Section (Wanted iPhones & Parts for Resellers) */}
        <section style={{ marginTop: 28 }}>
          <div className="section-head">
            <h2 className="section-title">
              Buyer Requests (Wanted iPhones &amp; Parts)
            </h2>
            <button
              onClick={() => setReqModalOpen(true)}
              style={{
                background: '#0F172A',
                color: '#fff',
                padding: '9px 16px',
                borderRadius: 999,
                fontSize: 13,
                fontWeight: 800,
              }}
            >
              + Post Request
            </button>
          </div>
          <div
            className="flash-row"
            style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}
          >
            {requests.map((req) => (
              <div key={req.id} className="product-card" style={{ padding: 16 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    marginBottom: 8,
                  }}
                >
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 800,
                      padding: '3px 8px',
                      borderRadius: 6,
                      background:
                        req.category === 'part' ? '#FFFBEB' : '#EFF6FF',
                      color: req.category === 'part' ? '#D97706' : '#2563EB',
                    }}
                  >
                    {req.category === 'part' ? 'SPARE PART' : 'iPHONE WANTED'}
                  </span>
                  <span style={{ fontSize: 11, color: '#64748B' }}>
                    {req.timeAgo} • {req.offersCount} offers
                  </span>
                </div>
                <div style={{ fontSize: 15, fontWeight: 900 }}>{req.title}</div>
                <p
                  style={{
                    fontSize: 12,
                    color: '#64748B',
                    margin: '6px 0 12px',
                  }}
                >
                  {req.notes}
                </p>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 12,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 11, color: '#64748B' }}>Budget</div>
                    <div
                      style={{
                        fontSize: 20,
                        fontWeight: 900,
                        color: '#FF5500',
                      }}
                    >
                      ${req.budget}
                    </div>
                  </div>
                  <div style={{ fontSize: 11, color: '#64748B', textAlign: 'right' }}>
                    <div>{req.conditionPref}</div>
                    <div>
                      {req.buyerName} • {req.location}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => openWebChat(req.buyerName, req.title)}
                  style={{
                    width: '100%',
                    background: '#FF5500',
                    color: '#fff',
                    padding: 10,
                    borderRadius: 10,
                    fontWeight: 900,
                    fontSize: 13,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                  }}
                >
                  <MessageCircle size={15} /> Message
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Main C2C iPhone Catalog & Explore Filters */}
        <section id="explore-phones">
          <div className="section-head">
            <h2 className="section-title">
              Explore All iPhones ({filteredProducts.length})
            </h2>
            <div className="sort-bar">
              {(
                [
                  ['latest', 'Latest Added'],
                  ['popular', 'Popular'],
                  ['price_asc', 'Price: Low'],
                  ['price_desc', 'Price: High'],
                  ['rating', 'Top Rated'],
                ] as [SortBy, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setSortBy(id)}
                  className={`sort-chip ${sortBy === id ? 'active' : ''}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 8,
              marginBottom: 16,
            }}
          >
            {(
              [
                ['all', 'All Models'],
                ['16', 'iPhone 16'],
                ['15', 'iPhone 15'],
                ['14', 'iPhone 14'],
                ['13', 'iPhone 13'],
                ['12', 'iPhone 12'],
              ] as [SeriesFilter, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setSeriesFilter(id)}
                className={`sort-chip ${seriesFilter === id ? 'active' : ''}`}
              >
                {label}
              </button>
            ))}
            {(
              [
                ['all', 'Any Price'],
                ['under_500', 'Under $500'],
                ['500_850', '$500 – $850'],
                ['over_850', '$850+'],
              ] as [PriceFilter, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setPriceFilter(id)}
                className={`sort-chip ${priceFilter === id ? 'active' : ''}`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="product-grid">
            {filteredProducts.map((product) => {
              const disc = Math.round(
                ((product.originalPrice - product.price) /
                  product.originalPrice) *
                  100,
              );
              const liked = wishlist.includes(product.id);
              const isBrandNew = product.condition === 'brand_new';
              return (
                <article key={product.id} className="product-card">
                  <div
                    className="card-img-wrap"
                    onClick={() => {
                      setActiveProduct(product);
                    }}
                  >
                    <img
                      src={product.image}
                      alt={product.title}
                      className="card-img"
                      loading="lazy"
                      decoding="async"
                    />
                    {disc > 0 && (
                      <span className="discount-badge">-{disc}%</span>
                    )}
                    <span
                      className="promo-badge"
                      style={{
                        background: isBrandNew ? '#059669' : '#0F172A',
                        color: '#fff',
                      }}
                    >
                      {isBrandNew
                        ? 'BRAND NEW'
                        : `USED • ${product.batteryHealth}% BH`}
                    </span>
                    <button
                      className="heart-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleWishlist(product.id);
                      }}
                    >
                      <Heart
                        size={16}
                        color={liked ? '#E11D48' : '#475569'}
                        fill={liked ? '#E11D48' : 'none'}
                      />
                    </button>
                  </div>

                  <div className="card-body">
                    <span className="card-brand">
                      {product.sellerName} • IMEI ✓
                    </span>
                    <h3
                      className="card-title"
                      onClick={() => {
                        setActiveProduct(product);
                      }}
                    >
                      {product.title}
                    </h3>
                    <div className="rating-row">
                      <Star size={14} color="#FFB800" fill="#FFB800" />
                      <strong>{product.rating.toFixed(1)}</strong>
                      <span>• {product.colorFinish}</span>
                    </div>

                    <div className="card-footer">
                      <div>
                        <span className="price">${product.price}</span>
                        <span className="orig-price">
                          ${product.originalPrice}
                        </span>
                      </div>
                      <button
                        className="add-btn"
                        aria-label="Add to cart"
                        onClick={() => addToCart(product)}
                      >
                        <ShoppingCart size={17} />
                      </button>
                    </div>

                    <span className="free-tag">
                      <ShieldCheck size={12} /> IMEI Verified
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </main>

      <footer
        style={{
          background: '#0B1120',
          color: '#F8FAFC',
          padding: '28px 20px',
          textAlign: 'center',
          marginTop: 20,
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 10,
            marginBottom: 6,
          }}
        >
          <img
            src="/logo.png"
            alt="SalesMart"
            style={{ width: 32, height: 32, borderRadius: 8 }}
          />
          <strong style={{ fontSize: 18 }}>SalesMart</strong>
        </div>
        <div style={{ fontSize: 12, color: '#94A3B8' }}>
          C2C iPhone Marketplace •{' '}
          <span style={{ color: '#FF4D00', fontWeight: 800 }}>
            Powered by Team Infinix
          </span>
        </div>
      </footer>

      {/* Post Buyer Request Modal */}
      {reqModalOpen && (
        <div className="modal-center" onClick={() => setReqModalOpen(false)}>
          <div
            className="modal-card"
            style={{ gridTemplateColumns: '1fr', maxWidth: 480 }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setReqModalOpen(false)}
              style={{ position: 'absolute', top: 16, right: 16 }}
            >
              <X size={22} />
            </button>
            <h2 style={{ fontSize: 20, fontWeight: 900 }}>
              Post Buyer Request
            </h2>
            <div style={{ display: 'flex', gap: 10 }}>
              {(['phone', 'part'] as RequestCategory[]).map((c) => (
                <button
                  key={c}
                  onClick={() => setReqCat(c)}
                  style={{
                    flex: 1,
                    padding: 10,
                    borderRadius: 10,
                    border:
                      reqCat === c ? '2px solid #FF5500' : '1px solid #E2E8F0',
                    background: reqCat === c ? '#FFF0E6' : '#fff',
                    fontWeight: 800,
                    fontSize: 13,
                  }}
                >
                  {c === 'phone' ? 'Need iPhone' : 'Need Spare Part'}
                </button>
              ))}
            </div>
            <input
              value={reqTitle}
              onChange={(e) => setReqTitle(e.target.value)}
              placeholder="e.g. iPhone 12 Pro Back Camera Original"
              style={{
                padding: 10,
                borderRadius: 10,
                border: '1px solid #E2E8F0',
              }}
            />
            <input
              value={reqBudget}
              onChange={(e) => setReqBudget(e.target.value.replace(/\D/g, ''))}
              placeholder="Target Budget ($)"
              style={{
                padding: 10,
                borderRadius: 10,
                border: '1px solid #E2E8F0',
              }}
            />
            <textarea
              value={reqNotes}
              onChange={(e) => setReqNotes(e.target.value)}
              placeholder="Extra details for resellers..."
              rows={3}
              style={{
                padding: 10,
                borderRadius: 10,
                border: '1px solid #E2E8F0',
              }}
            />
            <button
              onClick={() => {
                if (!reqTitle.trim() || !Number(reqBudget)) {
                  showToast('Enter title and budget');
                  return;
                }
                setRequests((prev) => [
                  {
                    id: `req-${Date.now()}`,
                    title: reqTitle.trim(),
                    category: reqCat,
                    budget: Number(reqBudget),
                    conditionPref: 'Original / Clean',
                    buyerName: 'You',
                    location: 'Colombo',
                    notes: reqNotes.trim(),
                    timeAgo: 'Just now',
                    offersCount: 0,
                  },
                  ...prev,
                ]);
                if (authToken) {
                  api
                    .createRequest(
                      {
                        title: reqTitle.trim(),
                        category: reqCat,
                        budget: Number(reqBudget),
                        notes: reqNotes.trim(),
                      },
                      authToken,
                    )
                    .catch(() => {});
                }
                setReqTitle('');
                setReqBudget('');
                setReqNotes('');
                setReqModalOpen(false);
                showToast('Request posted for resellers!');
              }}
              style={{
                background: '#FF5500',
                color: '#fff',
                padding: 12,
                borderRadius: 10,
                fontWeight: 900,
              }}
            >
              Publish Request
            </button>
          </div>
        </div>
      )}

      {/* Sell iPhone (+) Modal */}
      {sellOpen && (
        <div className="modal-center" onClick={() => setSellOpen(false)}>
          <div
            className="modal-card"
            style={{ gridTemplateColumns: '1fr', maxWidth: 540 }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setSellOpen(false)}
              style={{ position: 'absolute', top: 16, right: 16 }}
            >
              <X size={22} />
            </button>
            <h2 style={{ fontSize: 22, fontWeight: 900 }}>
              Sell Your iPhone (C2C)
            </h2>

            <div style={{ display: 'flex', gap: 10 }}>
              {(['brand_new', 'second_hand'] as PhoneCondition[]).map((c) => (
                <button
                  key={c}
                  onClick={() => setSellCondition(c)}
                  style={{
                    flex: 1,
                    padding: 10,
                    borderRadius: 10,
                    border:
                      sellCondition === c
                        ? '2px solid #FF5500'
                        : '1px solid #E2E8F0',
                    background: sellCondition === c ? '#FFF0E6' : '#fff',
                    fontWeight: 800,
                    fontSize: 13,
                  }}
                >
                  {c === 'brand_new'
                    ? 'Brand New (Sealed)'
                    : 'Second-Hand (Used)'}
                </button>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <input
                value={sellModel}
                onChange={(e) => setSellModel(e.target.value)}
                placeholder="Model (e.g. iPhone 15 Pro Max)"
                style={{
                  padding: 10,
                  borderRadius: 10,
                  border: '1px solid #E2E8F0',
                }}
              />
              <input
                value={sellStorage}
                onChange={(e) => setSellStorage(e.target.value)}
                placeholder="Storage (e.g. 256GB)"
                style={{
                  padding: 10,
                  borderRadius: 10,
                  border: '1px solid #E2E8F0',
                }}
              />
              <input
                value={sellColor}
                onChange={(e) => setSellColor(e.target.value)}
                placeholder="Color Finish"
                style={{
                  padding: 10,
                  borderRadius: 10,
                  border: '1px solid #E2E8F0',
                }}
              />
              {sellCondition === 'second_hand' && (
                <input
                  value={sellBattery}
                  onChange={(e) => setSellBattery(e.target.value)}
                  placeholder="Battery Health %"
                  style={{
                    padding: 10,
                    borderRadius: 10,
                    border: '1px solid #E2E8F0',
                  }}
                />
              )}
            </div>

            <input
              value={sellImei}
              onChange={(e) =>
                setSellImei(e.target.value.replace(/\D/g, '').slice(0, 15))
              }
              placeholder="15-Digit IMEI Number (Dial *#06#)"
              style={{
                padding: 10,
                borderRadius: 10,
                border: '1px solid #E2E8F0',
                width: '100%',
              }}
            />

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                background: '#0F172A',
                color: '#fff',
                padding: 12,
                borderRadius: 10,
                fontSize: 13,
                fontWeight: 700,
              }}
            >
              <input
                type="checkbox"
                checked={sellAuction}
                onChange={(e) => setSellAuction(e.target.checked)}
              />
              Enter Sunday Night Live Bidding (9:00 PM Auction)
            </label>

            <input
              value={sellPrice}
              onChange={(e) => setSellPrice(e.target.value.replace(/\D/g, ''))}
              placeholder={
                sellAuction ? 'Starting Bid ($)' : 'Selling Price ($)'
              }
              style={{
                padding: 10,
                borderRadius: 10,
                border: '1px solid #E2E8F0',
                width: '100%',
              }}
            />

            <textarea
              value={sellDesc}
              onChange={(e) => setSellDesc(e.target.value)}
              placeholder="Condition notes, box & accessories..."
              rows={3}
              style={{
                padding: 10,
                borderRadius: 10,
                border: '1px solid #E2E8F0',
                width: '100%',
              }}
            />

            <button
              onClick={handlePublishPhone}
              style={{
                background: '#FF5500',
                color: '#fff',
                padding: 14,
                borderRadius: 12,
                fontWeight: 900,
                fontSize: 15,
              }}
            >
              {sellAuction
                ? 'Submit to Sunday Live Auction'
                : 'Publish iPhone Listing'}
            </button>
          </div>
        </div>
      )}

      {/* Product Quick-View Modal */}
      {activeProduct && (
        <div
          className="modal-center"
          onClick={() => setActiveProduct(null)}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setActiveProduct(null)}
              style={{ position: 'absolute', top: 16, right: 16 }}
            >
              <X size={22} />
            </button>
            <img
              src={activeProduct.image}
              alt={activeProduct.title}
              style={{
                width: '100%',
                height: 320,
                objectFit: 'cover',
                borderRadius: 14,
              }}
            />
            <div>
              <span className="card-brand">
                Seller: {activeProduct.sellerName} • IMEI{' '}
                {activeProduct.imeiMasked}
              </span>
              <h2 style={{ fontSize: 22, fontWeight: 900, margin: '6px 0' }}>
                {activeProduct.title}
              </h2>
              <div style={{ marginBottom: 12 }}>
                <span className="price" style={{ color: '#FF5500', fontSize: 26 }}>
                  ${activeProduct.price}
                </span>
                <span className="orig-price">
                  ${activeProduct.originalPrice}
                </span>
              </div>
              <p
                style={{
                  fontSize: 13,
                  color: '#475569',
                  lineHeight: 1.5,
                  marginBottom: 14,
                }}
              >
                {activeProduct.description}
              </p>

              {/* Call & Message Seller Buttons */}
              <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
                <a
                  href="tel:+94771234567"
                  onClick={() =>
                    showToast(`Calling ${activeProduct.sellerName}...`)
                  }
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    background: '#FF5500',
                    color: '#fff',
                    padding: 12,
                    borderRadius: 12,
                    fontWeight: 900,
                    fontSize: 14,
                    textDecoration: 'none',
                  }}
                >
                  <Phone size={17} /> Call Seller
                </a>
                <button
                  onClick={() => {
                    const p = activeProduct;
                    setActiveProduct(null);
                    openWebChat(p.sellerName, p.title);
                  }}
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    background: '#FFF0E6',
                    color: '#FF5500',
                    border: '1.5px solid #FF5500',
                    padding: 12,
                    borderRadius: 12,
                    fontWeight: 800,
                    fontSize: 14,
                  }}
                >
                  <MessageCircle size={17} /> Message
                </button>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 8,
                  marginBottom: 16,
                }}
              >
                {activeProduct.specs.map((s) => (
                  <div
                    key={s.label}
                    style={{
                      background: '#F4F6F9',
                      padding: 10,
                      borderRadius: 10,
                    }}
                  >
                    <div style={{ fontSize: 11, color: '#64748B' }}>
                      {s.label}
                    </div>
                    <div style={{ fontSize: 12, fontWeight: 800 }}>
                      {s.value}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Related iPhones at bottom */}
            <div style={{ gridColumn: '1 / -1', borderTop: '1px solid #E2E8F0', paddingTop: 16 }}>
              <div style={{ fontSize: 15, fontWeight: 900, marginBottom: 10 }}>
                Related iPhones
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
                  gap: 10,
                }}
              >
                {products
                  .filter((p) => p.id !== activeProduct.id)
                  .sort((a, b) => {
                    const series = activeProduct.title
                      .match(/iPhone\s+\d+/i)?.[0]
                      ?.toLowerCase();
                    const aSeries =
                      series && a.title.toLowerCase().includes(series) ? 0 : 1;
                    const bSeries =
                      series && b.title.toLowerCase().includes(series) ? 0 : 1;
                    if (aSeries !== bSeries) return aSeries - bSeries;
                    return (
                      (a.condition === activeProduct.condition ? 0 : 1) -
                      (b.condition === activeProduct.condition ? 0 : 1)
                    );
                  })
                  .slice(0, 6)
                  .map((rel) => (
                    <div
                      key={rel.id}
                      onClick={() => {
                        setActiveProduct(rel);
                      }}
                      style={{
                        border: '1px solid #E2E8F0',
                        borderRadius: 10,
                        padding: 8,
                        cursor: 'pointer',
                      }}
                    >
                      <img
                        src={rel.image}
                        alt={rel.title}
                        style={{
                          width: '100%',
                          height: 86,
                          objectFit: 'cover',
                          borderRadius: 8,
                        }}
                      />
                      <div style={{ fontSize: 12, fontWeight: 800, marginTop: 6 }}>
                        {rel.title}
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 900, color: '#FF5500' }}>
                        ${rel.price}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Slide-over Cart Drawer */}
      {cartOpen && (
        <div className="overlay" onClick={() => setCartOpen(false)}>
          <div className="drawer" onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 16,
              }}
            >
              <h2 style={{ fontSize: 20, fontWeight: 900 }}>
                Your Cart ({cartCount})
              </h2>
              <button onClick={() => setCartOpen(false)}>
                <X size={22} />
              </button>
            </div>

            {cart.length === 0 ? (
              <div
                style={{
                  flex: 1,
                  display: 'grid',
                  placeItems: 'center',
                  textAlign: 'center',
                  color: '#64748B',
                }}
              >
                <div>
                  <ShoppingCart size={44} color="#FF5500" />
                  <p style={{ marginTop: 10, fontWeight: 700 }}>
                    Your cart is empty
                  </p>
                </div>
              </div>
            ) : (
              <>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {cart.map((item) => (
                    <div
                      key={`${item.product.id}-${item.variant}`}
                      style={{
                        display: 'flex',
                        gap: 12,
                        padding: 12,
                        border: '1px solid #E2E8F0',
                        borderRadius: 12,
                      }}
                    >
                      <img
                        src={item.product.image}
                        alt={item.product.title}
                        style={{
                          width: 68,
                          height: 68,
                          borderRadius: 10,
                          objectFit: 'cover',
                        }}
                      />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 13, fontWeight: 800 }}>
                          {item.product.title}
                        </div>
                        <div style={{ fontSize: 11, color: '#64748B' }}>
                          {item.variant}
                        </div>
                        <div
                          style={{
                            fontSize: 15,
                            fontWeight: 900,
                            color: '#FF5500',
                            marginTop: 4,
                          }}
                        >
                          ${item.product.price}
                        </div>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            marginTop: 8,
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <button
                              onClick={() =>
                                setCart((prev) =>
                                  prev
                                    .map((c) =>
                                      c.product.id === item.product.id &&
                                      c.variant === item.variant
                                        ? { ...c, quantity: c.quantity - 1 }
                                        : c,
                                    )
                                    .filter((c) => c.quantity > 0),
                                )
                              }
                            >
                              <Minus size={15} />
                            </button>
                            <strong>{item.quantity}</strong>
                            <button
                              onClick={() =>
                                setCart((prev) =>
                                  prev.map((c) =>
                                    c.product.id === item.product.id &&
                                    c.variant === item.variant
                                      ? { ...c, quantity: c.quantity + 1 }
                                      : c,
                                  ),
                                )
                              }
                            >
                              <Plus size={15} />
                            </button>
                          </div>
                          <button
                            onClick={() =>
                              setCart((prev) =>
                                prev.filter(
                                  (c) =>
                                    !(
                                      c.product.id === item.product.id &&
                                      c.variant === item.variant
                                    ),
                                ),
                              )
                            }
                          >
                            <Trash2 size={16} color="#94A3B8" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div
                  style={{
                    borderTop: '1px solid #E2E8F0',
                    paddingTop: 14,
                    marginTop: 14,
                  }}
                >
                  <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                    <input
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                      placeholder="Promo code: IPHONE10"
                      style={{
                        flex: 1,
                        padding: '8px 12px',
                        borderRadius: 8,
                        border: '1px solid #E2E8F0',
                      }}
                    />
                    <button
                      onClick={() => {
                        if (
                          promoInput.trim().toUpperCase() === 'IPHONE10' ||
                          promoInput.trim().toUpperCase() === 'TECH10'
                        ) {
                          setPromoApplied(true);
                          showToast('Promo applied: 10% OFF!');
                        } else {
                          showToast('Try promo code IPHONE10');
                        }
                      }}
                      style={{
                        background: '#0F172A',
                        color: '#fff',
                        padding: '8px 14px',
                        borderRadius: 8,
                        fontWeight: 800,
                        fontSize: 12,
                      }}
                    >
                      Apply
                    </button>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 14,
                      marginBottom: 6,
                    }}
                  >
                    <span>Subtotal</span>
                    <strong>${subtotal}</strong>
                  </div>
                  {promoApplied && (
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 14,
                        color: '#E11D48',
                        marginBottom: 6,
                      }}
                    >
                      <span>Promo Discount</span>
                      <strong>-${discount}</strong>
                    </div>
                  )}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 18,
                      fontWeight: 900,
                      marginBottom: 14,
                    }}
                  >
                    <span>Total</span>
                    <span style={{ color: '#FF5500' }}>${total}</span>
                  </div>
                  <button
                    onClick={() => {
                      setCart([]);
                      setPromoApplied(false);
                      setCartOpen(false);
                      showToast('Order confirmed for express dispatch!');
                    }}
                    style={{
                      width: '100%',
                      background: '#FF5500',
                      color: '#fff',
                      padding: 14,
                      borderRadius: 12,
                      fontWeight: 900,
                      fontSize: 15,
                    }}
                  >
                    Checkout Now • ${total}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* In-App Chat Drawer */}
      {chatPeer && (
        <div className="overlay" onClick={() => setChatPeer(null)}>
          <div className="drawer" onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderBottom: '1px solid #E2E8F0',
                paddingBottom: 12,
                marginBottom: 12,
              }}
            >
              <div>
                <div style={{ fontSize: 17, fontWeight: 900 }}>
                  {chatPeer.peerName}
                </div>
                <div style={{ fontSize: 11, color: '#FF5500', fontWeight: 700 }}>
                  Re: {chatPeer.contextTitle}
                </div>
              </div>
              <button onClick={() => setChatPeer(null)}>
                <X size={22} />
              </button>
            </div>

            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                overflowY: 'auto',
                paddingBottom: 12,
              }}
            >
              {(
                chatMessages[`${chatPeer.peerName}::${chatPeer.contextTitle}`] ||
                []
              ).map((m) => (
                <div
                  key={m.id}
                  style={{
                    alignSelf: m.sender === 'me' ? 'flex-end' : 'flex-start',
                    background: m.sender === 'me' ? '#FF5500' : '#F4F6F9',
                    color: m.sender === 'me' ? '#fff' : '#0F172A',
                    padding: '9px 14px',
                    borderRadius: 14,
                    maxWidth: '82%',
                    fontSize: 13,
                  }}
                >
                  <div>{m.text}</div>
                  <div
                    style={{
                      fontSize: 10,
                      opacity: 0.7,
                      textAlign: 'right',
                      marginTop: 3,
                    }}
                  >
                    {m.time}
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
              {['I have this in stock!', 'Is this still available?'].map(
                (q) => (
                  <button
                    key={q}
                    onClick={() => sendWebChat(q)}
                    style={{
                      background: '#FFF0E6',
                      color: '#FF5500',
                      padding: '5px 10px',
                      borderRadius: 999,
                      fontSize: 11,
                      fontWeight: 700,
                    }}
                  >
                    {q}
                  </button>
                ),
              )}
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <input
                value={chatDraft}
                onChange={(e) => setChatDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') sendWebChat();
                }}
                placeholder={`Message ${chatPeer.peerName}...`}
                style={{
                  flex: 1,
                  padding: '10px 14px',
                  borderRadius: 999,
                  border: '1px solid #E2E8F0',
                }}
              />
              <button
                onClick={() => sendWebChat()}
                style={{
                  background: '#FF5500',
                  color: '#fff',
                  width: 42,
                  height: 42,
                  borderRadius: 999,
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <Send size={17} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Auth Modal */}
      {authModalOpen && (
        <div className="modal-center" onClick={() => setAuthModalOpen(false)}>
          <div
            className="modal-card"
            style={{ gridTemplateColumns: '1fr', maxWidth: 420 }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setAuthModalOpen(false)}
              style={{ position: 'absolute', top: 16, right: 16 }}
            >
              <X size={22} />
            </button>
            <h2 style={{ fontSize: 20, fontWeight: 900 }}>
              {authMode === 'login' ? 'Sign In to SalesMart' : 'Create Account'}
            </h2>
            <div style={{ display: 'flex', gap: 8 }}>
              {(['login', 'register'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setAuthMode(m)}
                  style={{
                    flex: 1,
                    padding: 8,
                    borderRadius: 8,
                    background: authMode === m ? '#0B1120' : '#F3F6FA',
                    color: authMode === m ? '#fff' : '#475569',
                    fontWeight: 800,
                    fontSize: 13,
                  }}
                >
                  {m === 'login' ? 'Sign In' : 'Register'}
                </button>
              ))}
            </div>
            {authMode === 'login' ? (
              <>
                <input
                  value={authIdentifier}
                  onChange={(e) => setAuthIdentifier(e.target.value)}
                  placeholder="Email or Username"
                  style={{ padding: 10, borderRadius: 10, border: '1px solid #E2E8F0' }}
                />
                <input
                  type="password"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="Password"
                  style={{ padding: 10, borderRadius: 10, border: '1px solid #E2E8F0' }}
                />
              </>
            ) : (
              <>
                <input
                  value={authUsername}
                  onChange={(e) => setAuthUsername(e.target.value)}
                  placeholder="Username"
                  style={{ padding: 10, borderRadius: 10, border: '1px solid #E2E8F0' }}
                />
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    value={authFirst}
                    onChange={(e) => setAuthFirst(e.target.value)}
                    placeholder="First Name"
                    style={{ flex: 1, padding: 10, borderRadius: 10, border: '1px solid #E2E8F0' }}
                  />
                  <input
                    value={authLast}
                    onChange={(e) => setAuthLast(e.target.value)}
                    placeholder="Last Name"
                    style={{ flex: 1, padding: 10, borderRadius: 10, border: '1px solid #E2E8F0' }}
                  />
                </div>
                <input
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="Email"
                  style={{ padding: 10, borderRadius: 10, border: '1px solid #E2E8F0' }}
                />
                <input
                  value={authPhone}
                  onChange={(e) => setAuthPhone(e.target.value)}
                  placeholder="Phone"
                  style={{ padding: 10, borderRadius: 10, border: '1px solid #E2E8F0' }}
                />
                <input
                  type="password"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="Password (min 6 chars)"
                  style={{ padding: 10, borderRadius: 10, border: '1px solid #E2E8F0' }}
                />
              </>
            )}
            <button
              onClick={async () => {
                try {
                  const res =
                    authMode === 'login'
                      ? await api.login(authIdentifier, authPassword)
                      : await api.register({
                          username: authUsername,
                          firstname: authFirst,
                          lastname: authLast,
                          email: authEmail,
                          phone: authPhone,
                          password: authPassword,
                        });
                  setAuthToken(res.token);
                  setCurrentUser(res.user);
                  setAuthModalOpen(false);
                  setAuthPassword('');
                  showToast(`Welcome, ${res.user.firstname}!`);
                } catch (err: any) {
                  showToast(err.message || 'Auth failed');
                }
              }}
              style={{
                background: '#FF4D00',
                color: '#fff',
                padding: 12,
                borderRadius: 10,
                fontWeight: 900,
              }}
            >
              {authMode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </div>
        </div>
      )}

      {toast && (
        <div
          className="toast"
          style={{ display: 'flex', alignItems: 'center', gap: 8 }}
        >
          <CheckCircle2 size={16} color="#10B981" />
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
