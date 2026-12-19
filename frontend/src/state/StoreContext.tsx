import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';
import {
  INITIAL_BUYER_REQUESTS,
  INITIAL_LIVE_AUCTIONS,
  INITIAL_PRODUCTS,
} from '../data/mockCatalog';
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
  model: string;
  condition: PhoneCondition;
  storage: string;
  colorFinish: string;
  batteryHealth: number;
  imei: string;
  price: number;
  description: string;
  isSundayAuction: boolean;
}

interface StoreContextValue {
  products: Product[];
  liveAuctions: LiveAuctionItem[];
  buyerRequests: BuyerRequest[];
  conversations: ChatConversation[];
  userAds: UserAd[];
  cart: CartItem[];
  wishlist: string[];
  selectedCategory: CategoryId;
  promoCode: string | null;
  toastMessage: string | null;
  cartCount: number;
  cartSubtotal: number;
  cartSavings: number;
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
  updateAdStatus: (adId: string, nextStatus: AdStatus) => void;
  showToast: (message: string) => void;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [liveAuctions, setLiveAuctions] = useState<LiveAuctionItem[]>(
    INITIAL_LIVE_AUCTIONS,
  );
  const [buyerRequests, setBuyerRequests] = useState<BuyerRequest[]>(
    INITIAL_BUYER_REQUESTS,
  );
  const [conversations, setConversations] = useState<ChatConversation[]>([
    {
      id: 'chat-seed-1',
      peerName: 'Kasun_Tech',
      contextTitle: 'iPhone 16 Pro Max 256GB',
      messages: [
        {
          id: 'm-seed-1',
          sender: 'peer',
          text: 'Yes, Desert Titanium 256GB sealed pack is available. TRCSL approved!',
          timestamp: '10:15 AM',
        },
      ],
    },
    {
      id: 'chat-seed-2',
      peerName: 'Pasindu_W',
      contextTitle: 'iPhone 12 Pro Original Back Camera Module',
      messages: [
        {
          id: 'm-seed-2',
          sender: 'peer',
          text: 'Hi! Do you have an original pulled 12 Pro back camera?',
          timestamp: 'Yesterday',
        },
      ],
    },
  ]);

  const [userAds, setUserAds] = useState<UserAd[]>([
    {
      id: 'ad-1',
      title: 'iPhone 15 Pro 256GB (Used)',
      condition: 'second_hand',
      storage: '256GB',
      colorFinish: 'Natural Titanium',
      price: 830,
      imeiMasked: '354102••••7719',
      image:
        'https://images.unsplash.com/photo-1695048133142-1a20484d2569?auto=format&fit=crop&w=600&q=80',
      status: 'active',
      postedAt: '2d ago',
    },
    {
      id: 'ad-2',
      title: 'iPhone 16 Pro Max 256GB (Brand New)',
      condition: 'brand_new',
      storage: '256GB',
      colorFinish: 'Desert Titanium',
      price: 1149,
      imeiMasked: '358910••••4821',
      image:
        'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=600&q=80',
      status: 'active',
      postedAt: '5h ago',
    },
    {
      id: 'ad-3',
      title: 'iPhone 13 128GB (Used)',
      condition: 'second_hand',
      storage: '128GB',
      colorFinish: 'Midnight',
      price: 410,
      imeiMasked: '352241••••5509',
      image:
        'https://images.unsplash.com/photo-1591337676887-a217a6970a8a?auto=format&fit=crop&w=600&q=80',
      status: 'deactive',
      postedAt: '1w ago',
    },
    {
      id: 'ad-4',
      title: 'iPhone 12 Pro 128GB (Used)',
      condition: 'second_hand',
      storage: '128GB',
      colorFinish: 'Pacific Blue',
      price: 365,
      imeiMasked: '350882••••4190',
      image:
        'https://images.unsplash.com/photo-1603891128711-11b4b03bb138?auto=format&fit=crop&w=600&q=80',
      status: 'deleted',
      postedAt: '2w ago',
    },
  ]);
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
      const title = `${input.model} ${input.storage} (${
        input.condition === 'brand_new' ? 'Brand New' : 'Used'
      })`;
      const defaultImage =
        'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=600&q=80';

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
        brand: 'Apple',
        category: input.condition === 'brand_new' ? 'brand_new' : 'second_hand',
        condition: input.condition,
        batteryHealth: input.condition === 'brand_new' ? 100 : input.batteryHealth,
        storage: input.storage,
        colorFinish: input.colorFinish,
        imeiMasked: maskedImei,
        sellerName: 'You (Verified)',
        sellerRating: 5.0,
        price: input.price,
        originalPrice: Math.round(input.price * 1.12),
        rating: 5.0,
        reviewCount: 1,
        soldCount: 0,
        image: defaultImage,
        badge:
          input.condition === 'brand_new'
            ? 'SEALED'
            : `${input.batteryHealth}% BH`,
        freeDelivery: true,
        warranty:
          input.condition === 'brand_new'
            ? '1 Year Apple Warranty'
            : '7-Day Buyer Protection',
        variants: [`${input.storage} ${input.colorFinish}`],
        description:
          input.description ||
          `Verified C2C iPhone listing. IMEI ${maskedImei} checked clean.`,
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
          { label: 'IMEI Status', value: 'Verified Clean' },
        ],
      };

      setProducts(prev => [newProduct, ...prev]);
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
          status: 'active',
          postedAt: 'Just now',
        },
        ...prev,
      ]);
      showToast('Your iPhone is live on SalesMart!');
    },
    [showToast],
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
      setBuyerRequests(prev => [newReq, ...prev]);
      showToast('Request posted! Resellers can now send offers.');
    },
    [showToast],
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
      return newId;
    },
    [conversations],
  );

  const sendChatMessage = useCallback((conversationId: string, text: string) => {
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
  }, []);

  const updateAdStatus = useCallback(
    (adId: string, nextStatus: AdStatus) => {
      setUserAds(prev =>
        prev.map(ad => (ad.id === adId ? { ...ad, status: nextStatus } : ad)),
      );
      showToast(
        nextStatus === 'active'
          ? 'Ad activated!'
          : nextStatus === 'deactive'
          ? 'Ad moved to Deactive Ads'
          : 'Ad moved to Deleted Ads',
      );
    },
    [showToast],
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
      products,
      liveAuctions,
      buyerRequests,
      conversations,
      userAds,
      cart,
      wishlist,
      selectedCategory,
      promoCode,
      toastMessage,
      cartCount,
      cartSubtotal,
      cartSavings,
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
      products,
      liveAuctions,
      buyerRequests,
      conversations,
      userAds,
      cart,
      wishlist,
      selectedCategory,
      promoCode,
      toastMessage,
      cartCount,
      cartSubtotal,
      cartSavings,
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
