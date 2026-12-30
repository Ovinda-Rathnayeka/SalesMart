import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Image } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api, ApiUser } from '../services/api';

const AUTH_STORAGE_KEY = '@salesmart_auth_session';
const PRODUCTS_CACHE_KEY = '@salesmart_products_cache';
import {
  AdStatus,
  BuyerRequest,
  CartItem,
  CategoryId,
  ChatConversation,
  LiveAuctionItem,
  PhoneCondition,
  Product,
  RequestCategory,
  UserAd,
} from '../types/store';

export interface NewRequestInput {
  title: string;
  category: RequestCategory;
  budget: number;
  conditionPref: string;
  location: string;
  notes: string;
}

export interface NewListingInput {
  brandId?: number | null;
  modelId?: number | null;
  brandName: string;
  model: string;
  title?: string;
  condition: PhoneCondition;
  storage: string;
  ramGb?: number;
  colorFinish: string;
  batteryHealth: number;
  imei: string;
  price: number;
  negotiable: boolean;
  warranty: string;
  frontCamReplaced: boolean;
  backCamReplaced: boolean;
  backGlassReplaced: boolean;
  displayReplaced: boolean;
  batteryReplaced: boolean;
  faceIdWorking: boolean;
  description: string;
  photos?: string[];
  contactPhones?: string[];
  isSundayAuction: boolean;
}

interface StoreContextValue {
  authToken: string | null;
  currentUser: ApiUser | null;
  products: Product[];
  liveAuctions: LiveAuctionItem[];
  buyerRequests: BuyerRequest[];
  conversations: ChatConversation[];
  userAds: UserAd[];
  myRequests: any[];
  cart: CartItem[];
  wishlist: string[];
  selectedCategory: CategoryId;
  promoCode: string | null;
  toastMessage: string | null;
  cartCount: number;
  cartSubtotal: number;
  cartSavings: number;
  loginUser: (identifier: string, password: string) => Promise<boolean>;
  registerUser: (payload: {
    username: string;
    firstname: string;
    lastname: string;
    email: string;
    phone: string;
    password: string;
    nic?: string;
    user_type?: string;
  }) => Promise<boolean>;
  logoutUser: () => void;
  updateUserProfile: (payload: {
    firstname?: string;
    lastname?: string;
    phone?: string;
    address?: string;
    province?: string;
    district?: string;
    city?: string;
    nic?: string;
  }) => Promise<boolean>;
  setSelectedCategory: (category: CategoryId) => void;
  addToCart: (product: Product, variant?: string, qty?: number) => void;
  updateQuantity: (productId: string, variant: string, delta: number) => void;
  removeFromCart: (productId: string, variant: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  applyPromoCode: (code: string) => boolean;
  addListing: (input: NewListingInput) => void;
  placeBid: (auctionId: string, amount: number) => boolean;
  addBuyerRequest: (input: NewRequestInput) => void;
  openOrCreateChat: (peerName: string, contextTitle: string) => string;
  sendChatMessage: (conversationId: string, text: string) => void;
  updateAdStatus: (
    adId: string,
    nextStatus: AdStatus,
    reason?: string,
  ) => void;
  showToast: (message: string) => void;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

const mapBackendPhone = (row: any): Product => ({
  id: `db-${row.ad_id}`,
  title: row.title,
  brand: row.brand_name || 'Apple',
  category: row.condition_type === 'brand_new' ? 'brand_new' : 'second_hand',
  condition: row.condition_type,
  batteryHealth: Number(row.battery_health ?? 100),
  storage: `${row.storage_gb}GB`,
  ramGb: row.ram_gb ? Number(row.ram_gb) : undefined,
  colorFinish: row.color || 'Standard',
  imeiMasked: row.imei_masked || '35••••••0000',
  sellerName: row.seller_name || 'Verified Seller',
  sellerPhone: row.seller_phone || '',
  sellerCity: row.seller_city || '',
  createdAt: row.created_at || undefined,
  sellerRating: 4.9,
  price: Number(row.price),
  originalPrice: Math.round(Number(row.price) * 1.12),
  negotiable: Boolean(row.negotiate),
  frontCamReplaced: Boolean(row.front_cam_replaced),
  backCamReplaced: Boolean(row.back_cam_replaced),
  backGlassReplaced: Boolean(row.back_glass_replaced),
  displayReplaced: Boolean(row.display_replaced),
  batteryReplaced: Boolean(row.battery_replaced),
  faceIdWorking: row.face_id_working !== false,
  rating: 4.9,
  reviewCount: 1,
  soldCount: Number(row.view_count || 0),
  ...(() => {
    const raw = row.image_url;
    const fallback =
      'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=600&q=80';
    if (typeof raw === 'string' && raw.trim().startsWith('[')) {
      try {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr) && arr.length > 0) {
          return { image: arr[0], photos: arr };
        }
      } catch {}
    }
    return { image: raw || fallback, photos: raw ? [raw] : [fallback] };
  })(),
  badge:
    row.condition_type === 'brand_new'
      ? 'SEALED'
      : `${row.battery_health ?? 95}% BH`,
  freeDelivery: true,
  warranty: row.warranty || '7-Day Checking',
  variants: [`${row.storage_gb}GB ${row.color || 'Standard'}`],
  description: row.description || 'Verified SalesMart listing.',
  specs: [
    {
      label: 'Condition',
      value:
        row.condition_type === 'brand_new'
          ? 'Brand New (Sealed)'
          : 'Second-Hand (Used)',
    },
    { label: 'Battery Health', value: `${row.battery_health ?? 100}%` },
    ...(row.ram_gb ? [{ label: 'RAM', value: `${row.ram_gb}GB` }] : []),
    { label: 'Storage', value: `${row.storage_gb}GB` },
    ...(() => {
      const desc = String(row.description || '');
      const net = desc.match(/\b(5G|4G)\b/i)?.[1]?.toUpperCase();
      const sim = desc.match(
        /(Dual\s*\(Physical\s*\+\s*eSIM\)|Physical\s*SIM|eSIM)/i,
      )?.[1];
      const val = [net, sim].filter(Boolean).join(' • ');
      return val ? [{ label: 'Connectivity', value: val }] : [];
    })(),
  ],
});

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<ApiUser | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [liveAuctions, setLiveAuctions] = useState<LiveAuctionItem[]>([]);
  const [buyerRequests, setBuyerRequests] = useState<BuyerRequest[]>([]);
  const [conversations, setConversations] = useState<ChatConversation[]>([]);

  const [userAds, setUserAds] = useState<UserAd[]>([]);
  const [myRequests, setMyRequests] = useState<any[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>(['p1', 'p2']);
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>('all');
  const [promoCode, setPromoCode] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage(prev => (prev === message ? null : prev));
    }, 2200);
  }, []);

  // Restore persisted user session on app start
  useEffect(() => {
    AsyncStorage.getItem(AUTH_STORAGE_KEY)
      .then(raw => {
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (parsed?.token && parsed?.user) {
          setAuthToken(parsed.token);
          setCurrentUser(parsed.user);
        }
      })
      .catch(() => {});
  }, []);

  // Restore cached products immediately on app start
  useEffect(() => {
    AsyncStorage.getItem(PRODUCTS_CACHE_KEY)
      .then(raw => {
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setProducts(prev => (prev.length === 0 ? parsed : prev));
        }
      })
      .catch(() => {});
  }, []);

  // Auto-refresh live feed every 15s without flickering already-loaded images
  useEffect(() => {
    const interval = setInterval(() => {
      api
        .getPhones()
        .then(async res => {
          if (res.phones) {
            const dbPhones = res.phones.map(mapBackendPhone);
            await Promise.all(
              dbPhones.map(p => Image.prefetch(p.image).catch(() => false)),
            );
            setProducts(prev => {
              const prevIds = prev.map(x => x.id).join(',');
              const nextIds = dbPhones.map(x => x.id).join(',');
              if (prevIds === nextIds) return prev;
              AsyncStorage.setItem(
                PRODUCTS_CACHE_KEY,
                JSON.stringify(dbPhones),
              ).catch(() => {});
              return dbPhones;
            });
          }
        })
        .catch(() => {});
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  // Load & poll user's ads from backend so Live / Pending / Deactive counts stay in sync
  useEffect(() => {
    if (!authToken || !currentUser) {
      setUserAds([]);
      return;
    }
    const seenApproved = new Set<string>();
    let firstLoad = true;
    const syncMyAds = async () => {
      try {
        const res = await api.getMyAds(authToken);
        api
          .getMyRequests(authToken)
          .then(r => setMyRequests(r.requests || []))
          .catch(() => {});
        api
          .getConversations(authToken)
          .then(r => {
            if (!r?.conversations) return;
            setConversations(prev => {
              const byId = new Map(prev.map(c => [c.id, c]));
              if (!firstLoad) {
                for (const c of r.conversations) {
                  const id = String(c.conversation_id);
                  const existing = byId.get(id);
                  const prevLast = existing?.messages?.[existing.messages.length - 1]?.text;
                  if (c.last_message && c.last_message !== prevLast) {
                    showToast(
                      `💬 ${c.peer_name || 'User'} (${c.context_title || 'Ad'}): ${c.last_message}`,
                    );
                  }
                }
              }
              return r.conversations.map((c: any) => {
                const id = String(c.conversation_id);
                const existing = byId.get(id);
                return {
                  id,
                  peerName: c.peer_name || 'User',
                  contextTitle: c.context_title || 'Chat',
                  messages: existing?.messages?.length
                    ? existing.messages
                    : c.last_message
                    ? [
                        {
                          id: `last-${id}`,
                          sender: 'peer' as const,
                          text: c.last_message,
                          timestamp: 'Now',
                        },
                      ]
                    : [],
                };
              });
            });
          })
          .catch(() => {});
        const mapped: UserAd[] = (res.ads || []).map((row: any) => ({
          id: String(row.ad_id),
          title: row.title,
          condition: row.condition_type === 'brand_new' ? 'brand_new' : 'second_hand',
          storage: `${row.storage_gb}GB`,
          colorFinish: row.color || 'Standard',
          price: Number(row.price || 0),
          imeiMasked: row.imei_masked || '••••',
          ...(() => {
            const raw = row.image_url;
            const fallback =
              'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=600&q=80';
            if (typeof raw === 'string' && raw.trim().startsWith('[')) {
              try {
                const arr = JSON.parse(raw);
                if (Array.isArray(arr) && arr.length > 0) {
                  return { image: arr[0], photos: arr };
                }
              } catch {}
            }
            return { image: raw || fallback, photos: raw ? [raw] : [fallback] };
          })(),
          status: row.ad_status,
          postedAt: row.created_at
            ? new Date(row.created_at).toLocaleDateString()
            : 'Recently',
          expiresAt: row.expires_at || null,
          deactiveReason: row.deactive_reason || null,
          brandName: row.brand_name,
          model: row.model,
          ramGb: row.ram_gb ? Number(row.ram_gb) : undefined,
          warranty: row.warranty || undefined,
          description: row.description || undefined,
        }));
        setUserAds(mapped);

        for (const ad of res.ads || []) {
          const key = String(ad.ad_id);
          if (ad.ad_status === 'active') {
            if (!firstLoad && !seenApproved.has(key)) {
              showToast(`Ad approved & live: ${ad.title}`);
              api.getPhones().then(p => {
                if (p.phones) setProducts(p.phones.map(mapBackendPhone));
              }).catch(() => {});
            }
            seenApproved.add(key);
          }
        }
        firstLoad = false;
      } catch {
        // ignore network errors
      }
    };
    syncMyAds();
    const interval = setInterval(syncMyAds, 20000);
    return () => clearInterval(interval);
  }, [authToken, currentUser, showToast]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [phonesRes, reqRes] = await Promise.all([
          api.getPhones(),
          api.getRequests(),
        ]);
        if (!active) {
          return;
        }
        if (phonesRes.phones?.length > 0) {
          const dbPhones = phonesRes.phones.map(mapBackendPhone);
          await Promise.all(
            dbPhones.map(p => Image.prefetch(p.image).catch(() => false)),
          );
          if (!active) return;
          setProducts(dbPhones);
          AsyncStorage.setItem(
            PRODUCTS_CACHE_KEY,
            JSON.stringify(dbPhones),
          ).catch(() => {});
        }
        if (reqRes.requests?.length > 0) {
          const dbReqs: BuyerRequest[] = reqRes.requests.map(r => ({
            id: `db-req-${r.request_id}`,
            title: r.title,
            category: r.category,
            budget: Number(r.budget),
            conditionPref: r.condition_pref || 'Any Clean',
            buyerName: r.buyer_name || 'Buyer',
            location: r.location || 'Colombo',
            notes: r.notes || '',
            timeAgo: r.created_at
              ? new Date(r.created_at).toLocaleString([], {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : 'Live',
            isNew: r.created_at
              ? Date.now() - new Date(r.created_at).getTime() < 24 * 60 * 60 * 1000
              : false,
            offersCount: 0,
          }));
          setBuyerRequests(dbReqs);
        }
      } catch {
        // Gracefully keep local catalog if offline
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const loginUser = useCallback(
    async (identifier: string, password: string) => {
      try {
        const res = await api.login(identifier, password);
        setAuthToken(res.token);
        setCurrentUser(res.user);
        AsyncStorage.setItem(
          AUTH_STORAGE_KEY,
          JSON.stringify({ token: res.token, user: res.user }),
        ).catch(() => {});
        showToast(`Welcome back, ${res.user.firstname}!`);
        try {
          const adsRes = await api.getMyAds(res.token);
          if (adsRes.ads?.length > 0) {
            setUserAds(
              adsRes.ads.map(a => ({
                id: String(a.ad_id),
                title: a.title,
                condition: a.condition_type,
                storage: `${a.storage_gb}GB`,
                colorFinish: a.color,
                price: Number(a.price),
                imeiMasked: a.imei_masked,
                image:
                  a.image_url ||
                  'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=600&q=80',
                status: a.ad_status,
                postedAt: 'Synced',
              })),
            );
          }
        } catch {
          // ignore if no ads yet
        }
        return true;
      } catch (err: any) {
        showToast(err.message || 'Login failed');
        return false;
      }
    },
    [showToast],
  );

  const registerUser = useCallback(
    async (payload: {
      username: string;
      firstname: string;
      lastname: string;
      email: string;
      phone: string;
      password: string;
      nic?: string;
      user_type?: string;
    }) => {
      try {
        const res = await api.register(payload);
        setAuthToken(res.token);
        setCurrentUser(res.user);
        AsyncStorage.setItem(
          AUTH_STORAGE_KEY,
          JSON.stringify({ token: res.token, user: res.user }),
        ).catch(() => {});
        showToast(`Account created! Welcome ${res.user.firstname}`);
        return true;
      } catch (err: any) {
        showToast(err.message || 'Registration failed');
        return false;
      }
    },
    [showToast],
  );

  const logoutUser = useCallback(() => {
    setAuthToken(null);
    setCurrentUser(null);
    AsyncStorage.removeItem(AUTH_STORAGE_KEY).catch(() => {});
    showToast('Logged out');
  }, [showToast]);

  const updateUserProfile = useCallback(
    async (payload: {
      firstname?: string;
      lastname?: string;
      phone?: string;
      address?: string;
      province?: string;
      district?: string;
      city?: string;
      nic?: string;
    }) => {
      if (!authToken) {
        showToast('Please sign in first');
        return false;
      }
      try {
        const res = await api.updateProfile(payload, authToken);
        setCurrentUser(res.user);
        AsyncStorage.setItem(
          AUTH_STORAGE_KEY,
          JSON.stringify({ token: authToken, user: res.user }),
        ).catch(() => {});
        showToast('Profile updated');
        return true;
      } catch (err: any) {
        showToast(err.message || 'Failed to update profile');
        return false;
      }
    },
    [authToken, showToast],
  );

  const addToCart = useCallback(
    (product: Product, variant?: string, qty = 1) => {
      const chosenVariant = variant || product.variants[0] || 'Standard';
      setCart(prev => {
        const index = prev.findIndex(
          item =>
            item.product.id === product.id &&
            item.selectedVariant === chosenVariant,
        );
        if (index >= 0) {
          const updated = [...prev];
          updated[index] = {
            ...updated[index],
            quantity: updated[index].quantity + qty,
          };
          return updated;
        }
        return [
          ...prev,
          { product, quantity: qty, selectedVariant: chosenVariant },
        ];
      });
      showToast(`Added ${product.title} to cart`);
    },
    [showToast],
  );

  const updateQuantity = useCallback(
    (productId: string, variant: string, delta: number) => {
      setCart(prev =>
        prev
          .map(item =>
            item.product.id === productId && item.selectedVariant === variant
              ? { ...item, quantity: item.quantity + delta }
              : item,
          )
          .filter(item => item.quantity > 0),
      );
    },
    [],
  );

  const removeFromCart = useCallback((productId: string, variant: string) => {
    setCart(prev =>
      prev.filter(
        item =>
          !(item.product.id === productId && item.selectedVariant === variant),
      ),
    );
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setPromoCode(null);
  }, []);

  const toggleWishlist = useCallback(
    (productId: string) => {
      setWishlist(prev => {
        const exists = prev.includes(productId);
        showToast(exists ? 'Removed from wishlist' : 'Saved to wishlist');
        return exists
          ? prev.filter(id => id !== productId)
          : [...prev, productId];
      });
    },
    [showToast],
  );

  const applyPromoCode = useCallback(
    (code: string) => {
      const normalized = code.trim().toUpperCase();
      if (normalized === 'TECH10' || normalized === 'IPHONE10') {
        setPromoCode(normalized);
        showToast(`Promo ${normalized} applied: 10% OFF`);
        return true;
      }
      showToast('Invalid code. Try IPHONE10');
      return false;
    },
    [showToast],
  );

  const addListing = useCallback(
    (input: NewListingInput) => {
      const maskedImei = `${input.imei.slice(0, 6)}••••${input.imei.slice(-4)}`;
      const title =
        input.title?.trim() ||
        `${input.model} ${input.storage} (${
          input.condition === 'brand_new' ? 'Brand New' : 'Used'
        })`;
      const defaultImage =
        input.photos && input.photos.length > 0
          ? input.photos[0]
          : 'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=600&q=80';

      if (input.isSundayAuction) {
        const newAuction: LiveAuctionItem = {
          id: `auc-${Date.now()}`,
          title,
          condition: input.condition,
          batteryHealth: input.condition === 'brand_new' ? 100 : input.batteryHealth,
          storage: input.storage,
          colorFinish: input.colorFinish,
          imeiMasked: maskedImei,
          sellerName: 'You (Verified)',
          image: defaultImage,
          startingBid: input.price,
          currentBid: input.price,
          bidCount: 0,
          watchers: 1,
          secondsRemaining: 3600,
          bids: [],
        };
        setLiveAuctions(prev => [newAuction, ...prev]);
        showToast('Listed for Sunday Night Live Bidding!');
        return;
      }

      const newProduct: Product = {
        id: `p-${Date.now()}`,
        title,
        brand: input.brandName || 'Apple',
        category: input.condition === 'brand_new' ? 'brand_new' : 'second_hand',
        condition: input.condition,
        batteryHealth: input.condition === 'brand_new' ? 100 : input.batteryHealth,
        storage: input.storage,
        ramGb: input.ramGb,
        colorFinish: input.colorFinish,
        imeiMasked: maskedImei,
        sellerName: 'You (Verified)',
        sellerRating: 5.0,
        price: input.price,
        originalPrice: Math.round(input.price * 1.12),
        negotiable: input.negotiable,
        frontCamReplaced: input.frontCamReplaced,
        backCamReplaced: input.backCamReplaced,
        backGlassReplaced: input.backGlassReplaced,
        displayReplaced: input.displayReplaced,
        batteryReplaced: input.batteryReplaced,
        faceIdWorking: input.faceIdWorking,
        rating: 5.0,
        reviewCount: 1,
        soldCount: 0,
        image: defaultImage,
        photos: input.photos,
        badge:
          input.condition === 'brand_new'
            ? 'SEALED'
            : `${input.batteryHealth}% BH`,
        freeDelivery: true,
        warranty:
          input.warranty ||
          (input.condition === 'brand_new'
            ? '1 Year Apple Warranty'
            : '7-Day Buyer Protection'),
        variants: [`${input.storage} ${input.colorFinish}`],
        description:
          input.description ||
          `Verified phone listing. IMEI ${maskedImei} checked clean.`,
        specs: [
          {
            label: 'Condition',
            value:
              input.condition === 'brand_new'
                ? 'Brand New (Sealed)'
                : 'Second-Hand (Used)',
          },
          {
            label: 'Battery Health',
            value: `${
              input.condition === 'brand_new' ? 100 : input.batteryHealth
            }%`,
          },
          { label: 'Storage', value: input.storage },
          ...(input.ramGb ? [{ label: 'RAM', value: `${input.ramGb}GB` }] : []),
        ],
      };

      setUserAds(prev => [
        {
          id: newProduct.id,
          title: newProduct.title,
          condition: newProduct.condition,
          storage: newProduct.storage,
          colorFinish: newProduct.colorFinish,
          price: newProduct.price,
          imeiMasked: newProduct.imeiMasked,
          image: newProduct.image,
          status: 'deactive',
          postedAt: 'Pending Approval',
        },
        ...prev,
      ]);

      if (authToken) {
        const storageNum = Number(input.storage.replace(/\D/g, '')) || 128;
        (async () => {
          try {
            let uploadedUrl: string | null = null;
            if (input.photos && input.photos.length > 0) {
              const urls = await Promise.all(
                input.photos.map(uri =>
                  uri.startsWith('http')
                    ? Promise.resolve(uri)
                    : api.uploadImageToS3(uri, authToken),
                ),
              );
              uploadedUrl =
                urls.length > 1 ? JSON.stringify(urls) : urls[0] || null;
            }
            await api.createPhoneAd(
              {
                brand_id: input.brandId ?? null,
                model_id: input.modelId ?? null,
                brand_name: input.brandName || 'Apple',
                model: input.model,
                title,
                description: input.description,
                price: input.price,
                negotiate: input.negotiable,
                condition_type: input.condition,
                storage_gb: storageNum,
                ram_gb: input.ramGb,
                color: input.colorFinish,
                battery_health:
                  input.condition === 'brand_new' ? 100 : input.batteryHealth,
                warranty: input.warranty,
                imei: input.imei,
                front_cam_replaced: input.frontCamReplaced,
                back_cam_replaced: input.backCamReplaced,
                back_glass_replaced: input.backGlassReplaced,
                display_replaced: input.displayReplaced,
                battery_replaced: input.batteryReplaced,
                face_id_working: input.faceIdWorking,
                image_url: uploadedUrl,
              },
              authToken,
            );
            showToast('Saved to SalesMart Cloud DB + S3!');
          } catch (err: any) {
            showToast(err?.message || 'Failed to save ad to server');
          }
        })();
      } else {
        showToast('Your iPhone is live on SalesMart!');
      }
    },
    [authToken, showToast],
  );

  const placeBid = useCallback(
    (auctionId: string, amount: number) => {
      let success = false;
      setLiveAuctions(prev =>
        prev.map(item => {
          if (item.id !== auctionId) {
            return item;
          }
          if (amount <= item.currentBid) {
            return item;
          }
          success = true;
          return {
            ...item,
            currentBid: amount,
            bidCount: item.bidCount + 1,
            bids: [
              {
                id: `bid-${Date.now()}`,
                bidder: 'You',
                amount,
                timeAgo: 'Just now',
                isYou: true,
              },
              ...item.bids,
            ],
          };
        }),
      );
      if (success) {
        showToast(`Live bid placed: $${amount}!`);
      } else {
        showToast('Bid must be higher than current bid');
      }
      return success;
    },
    [showToast],
  );

  const addBuyerRequest = useCallback(
    (input: NewRequestInput) => {
      const newReq: BuyerRequest = {
        id: `req-${Date.now()}`,
        title: input.title,
        category: input.category,
        budget: input.budget,
        conditionPref: input.conditionPref || 'Any Clean Condition',
        buyerName: 'You',
        location: input.location || 'Colombo',
        notes: input.notes,
        timeAgo: 'Just now',
        offersCount: 0,
      };
      setMyRequests(prev => [
        { ...newReq, status: 'pending' },
        ...prev,
      ]);
      if (authToken) {
        api
          .createRequest(
            {
              title: input.title,
              category: input.category,
              budget: input.budget,
              condition_pref: input.conditionPref,
              location: input.location,
              notes: input.notes,
            },
            authToken,
          )
          .catch((err: any) => {
            showToast(err?.message || 'Failed to submit request to server');
          });
      }
      showToast('Request submitted for admin approval!');
    },
    [authToken, showToast],
  );

  const openOrCreateChat = useCallback(
    (peerName: string, contextTitle: string) => {
      const existing = conversations.find(
        c => c.peerName === peerName && c.contextTitle === contextTitle,
      );
      if (existing) {
        return existing.id;
      }
      const newId = `chat-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const newConv: ChatConversation = {
        id: newId,
        peerName,
        contextTitle,
        messages: [
          {
            id: `m-${Date.now()}`,
            sender: 'peer',
            text: `Hi! Feel free to message me regarding "${contextTitle}".`,
            timestamp: 'Now',
          },
        ],
      };
      setConversations(prev => [newConv, ...prev]);
      if (authToken) {
        api
          .createConversation(peerName, contextTitle, authToken)
          .then(res => {
            if (res?.conversation_id) {
              setConversations(prev =>
                prev.map(c =>
                  c.id === newId
                    ? { ...c, id: String(res.conversation_id) }
                    : c,
                ),
              );
            }
          })
          .catch(() => {});
      }
      return newId;
    },
    [conversations, authToken],
  );

  const sendChatMessage = useCallback(
    (conversationId: string, text: string) => {
      const trimmed = text.trim();
      if (!trimmed) {
        return;
      }
      const msgId = `m-${Date.now()}`;
      setConversations(prev =>
        prev.map(c =>
          c.id === conversationId
            ? {
                ...c,
                messages: [
                  ...c.messages,
                  { id: msgId, sender: 'me', text: trimmed, timestamp: 'Just now' },
                ],
              }
            : c,
        ),
      );
      if (authToken) {
        const conv = conversations.find(c => c.id === conversationId);
        if (/^\d+$/.test(conversationId)) {
          api.sendMessage(conversationId, trimmed, authToken).catch(() => {});
        } else if (conv) {
          api
            .createConversation(conv.peerName, conv.contextTitle, authToken)
            .then(res => {
              if (res?.conversation_id) {
                return api.sendMessage(res.conversation_id, trimmed, authToken);
              }
            })
            .catch(() => {});
        }
      }
    },
    [authToken, conversations],
  );

  const updateAdStatus = useCallback(
    (adId: string, nextStatus: AdStatus, reason?: string) => {
      setUserAds(prev =>
        prev.map(ad =>
          ad.id === adId
            ? { ...ad, status: nextStatus, deactiveReason: reason || ad.deactiveReason }
            : ad,
        ),
      );
      if (nextStatus === 'deactive' || nextStatus === 'deleted') {
        setProducts(prev => prev.filter(p => p.id !== `db-${adId}` && p.id !== adId));
      }
      if (authToken && /^\d+$/.test(adId) && (nextStatus === 'active' || nextStatus === 'deactive' || nextStatus === 'deleted')) {
        api.updateAdStatus(adId, nextStatus, authToken, reason).catch(() => {});
      }
      showToast(
        nextStatus === 'active'
          ? 'Ad activated!'
          : nextStatus === 'deactive'
          ? reason || 'Ad moved to Deactive Ads'
          : 'Ad moved to Deleted Ads',
      );
    },
    [authToken, showToast],
  );

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart],
  );

  const cartSubtotal = useMemo(
    () =>
      cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
    [cart],
  );

  const cartSavings = useMemo(
    () =>
      cart.reduce(
        (sum, item) =>
          sum + (item.product.originalPrice - item.product.price) * item.quantity,
        0,
      ),
    [cart],
  );

  const value = useMemo(
    () => ({
      authToken,
      currentUser,
      products,
      liveAuctions,
      buyerRequests,
      conversations,
      userAds,
      myRequests,
      cart,
      wishlist,
      selectedCategory,
      promoCode,
      toastMessage,
      cartCount,
      cartSubtotal,
      cartSavings,
      loginUser,
      registerUser,
      logoutUser,
      updateUserProfile,
      setSelectedCategory,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      toggleWishlist,
      applyPromoCode,
      addListing,
      placeBid,
      addBuyerRequest,
      openOrCreateChat,
      sendChatMessage,
      updateAdStatus,
      showToast,
    }),
    [
      authToken,
      currentUser,
      products,
      liveAuctions,
      buyerRequests,
      conversations,
      userAds,
      myRequests,
      cart,
      wishlist,
      selectedCategory,
      promoCode,
      toastMessage,
      cartCount,
      cartSubtotal,
      cartSavings,
      loginUser,
      registerUser,
      logoutUser,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      toggleWishlist,
      applyPromoCode,
      addListing,
      placeBid,
      addBuyerRequest,
      openOrCreateChat,
      sendChatMessage,
      updateAdStatus,
      showToast,
    ],
  );

  return (
    <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
  );
};

export const useStore = (): StoreContextValue => {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return ctx;
};
