export type CategoryId =
  | 'all'
  | 'brand_new'
  | 'second_hand'
  | 'pro_series'
  | 'under_700';

export type PhoneCondition = 'brand_new' | 'second_hand';

export interface Category {
  id: CategoryId;
  name: string;
  color: string;
  bgColor: string;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  title: string;
  brand: 'Apple';
  category: Exclude<CategoryId, 'all'>;
  condition: PhoneCondition;
  batteryHealth: number;
  storage: string;
  colorFinish: string;
  imeiMasked: string;
  sellerName: string;
  sellerRating: number;
  price: number;
  originalPrice: number;
  rating: number;
  reviewCount: number;
  soldCount: number;
  image: string;
  badge?: string;
  isFlashDeal?: boolean;
  stockLeft?: number;
  totalStock?: number;
  freeDelivery: boolean;
  warranty: string;
  variants: string[];
  description: string;
  specs: ProductSpec[];
}

export interface BidEntry {
  id: string;
  bidder: string;
  amount: number;
  timeAgo: string;
  isYou?: boolean;
}

export interface LiveAuctionItem {
  id: string;
  title: string;
  condition: PhoneCondition;
  batteryHealth: number;
  storage: string;
  colorFinish: string;
  imeiMasked: string;
  sellerName: string;
  image: string;
  startingBid: number;
  currentBid: number;
  bidCount: number;
  watchers: number;
  secondsRemaining: number;
  bids: BidEntry[];
}

export interface BannerSlide {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  cta: string;
  bgColor: string;
  accentColor: string;
  image: string;
  targetCategory: CategoryId;
}

export type RequestCategory = 'phone' | 'part';

export interface BuyerRequest {
  id: string;
  title: string;
  category: RequestCategory;
  budget: number;
  conditionPref: string;
  buyerName: string;
  location: string;
  notes: string;
  timeAgo: string;
  offersCount: number;
}

export const CATEGORIES: Category[] = [
  { id: 'all', name: 'All iPhones', color: '#FF5500', bgColor: '#FFF0E6' },
  { id: 'brand_new', name: 'Brand New', color: '#059669', bgColor: '#ECFDF5' },
  { id: 'second_hand', name: 'Second-Hand', color: '#2563EB', bgColor: '#EFF6FF' },
  { id: 'pro_series', name: 'Pro Series', color: '#7C3AED', bgColor: '#F5F3FF' },
  { id: 'under_700', name: 'Under $700', color: '#E11D48', bgColor: '#FFF1F2' },
];

export const PROMO_BANNERS: BannerSlide[] = [
  {
    id: 'b1',
    tag: 'C2C iPHONE MARKET',
    title: 'Buy & Sell Verified iPhones Safely',
    subtitle:
      'IMEI checked + Brand New sealed & Used iPhones from verified sellers.',
    cta: 'Browse iPhones',
    bgColor: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)',
    accentColor: '#FF5500',
    image:
      'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=700&q=80',
    targetCategory: 'all',
  },
  {
    id: 'b2',
    tag: 'BRAND NEW SEALED',
    title: 'iPhone 16 Pro Max Factory Sealed',
    subtitle: '100% Battery Health • Apple Warranty • Same-day dispatch.',
    cta: 'Shop Brand New',
    bgColor: 'linear-gradient(135deg, #1E1B4B 0%, #312E81 100%)',
    accentColor: '#38BDF8',
    image:
      'https://images.unsplash.com/photo-1603891128711-11b4b03bb138?auto=format&fit=crop&w=700&q=80',
    targetCategory: 'brand_new',
  },
  {
    id: 'b3',
    tag: 'USED DEALS • 90%+ BH',
    title: 'Pre-Owned iPhones Tested & Verified',
    subtitle: 'Full IMEI & battery health report on every second-hand listing.',
    cta: 'View Used Deals',
    bgColor: 'linear-gradient(135deg, #881337 0%, #BE123C 100%)',
    accentColor: '#FBBF24',
    image:
      'https://images.unsplash.com/photo-1695048133142-1a20484d2569?auto=format&fit=crop&w=700&q=80',
    targetCategory: 'second_hand',
  },
];

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'p1',
    title: 'iPhone 16 Pro Max 256GB',
    brand: 'Apple',
    category: 'brand_new',
    condition: 'brand_new',
    batteryHealth: 100,
    storage: '256GB',
    colorFinish: 'Desert Titanium',
    imeiMasked: '358910••••4821',
    sellerName: 'Kasun_Tech',
    sellerRating: 4.9,
    price: 1149,
    originalPrice: 1249,
    rating: 4.9,
    reviewCount: 48,
    soldCount: 120,
    image:
      'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=600&q=80',
    badge: 'SEALED',
    isFlashDeal: true,
    stockLeft: 4,
    totalStock: 15,
    freeDelivery: true,
    warranty: '1 Year Apple Warranty',
    variants: ['256GB Desert Titanium', '512GB Natural Titanium'],
    description:
      'Brand new factory-sealed iPhone 16 Pro Max. TRCSL & IMEI verified. Includes full box and AppleCare eligibility.',
    specs: [
      { label: 'Condition', value: 'Brand New (Sealed)' },
      { label: 'Battery Health', value: '100% Factory' },
      { label: 'Storage', value: '256GB NVMe' },
      { label: 'IMEI Status', value: 'Verified Clean' },
    ],
  },
  {
    id: 'p2',
    title: 'iPhone 15 Pro 256GB (Used)',
    brand: 'Apple',
    category: 'second_hand',
    condition: 'second_hand',
    batteryHealth: 93,
    storage: '256GB',
    colorFinish: 'Natural Titanium',
    imeiMasked: '354102••••7719',
    sellerName: 'Nethmi_M',
    sellerRating: 4.8,
    price: 829,
    originalPrice: 999,
    rating: 4.8,
    reviewCount: 19,
    soldCount: 1,
    image:
      'https://images.unsplash.com/photo-1695048133142-1a20484d2569?auto=format&fit=crop&w=600&q=80',
    badge: '93% BH',
    isFlashDeal: true,
    stockLeft: 1,
    totalStock: 1,
    freeDelivery: true,
    warranty: '7-Day Buyer Protection',
    variants: ['256GB Natural Titanium'],
    description:
      'Mint condition second-hand iPhone 15 Pro with original box, USB-C cable, and 93% original battery health. Zero scratches.',
    specs: [
      { label: 'Condition', value: 'Used (Mint 9.8/10)' },
      { label: 'Battery Health', value: '93% Original' },
      { label: 'Storage', value: '256GB' },
      { label: 'IMEI Status', value: 'Verified Clean' },
    ],
  },
  {
    id: 'p3',
    title: 'iPhone 14 Pro Max 128GB (Used)',
    brand: 'Apple',
    category: 'second_hand',
    condition: 'second_hand',
    batteryHealth: 89,
    storage: '128GB',
    colorFinish: 'Deep Purple',
    imeiMasked: '357721••••1190',
    sellerName: 'Dilshan_SL',
    sellerRating: 4.7,
    price: 679,
    originalPrice: 820,
    rating: 4.7,
    reviewCount: 14,
    soldCount: 1,
    image:
      'https://images.unsplash.com/photo-1603891128711-11b4b03bb138?auto=format&fit=crop&w=600&q=80',
    badge: '89% BH',
    isFlashDeal: true,
    stockLeft: 1,
    totalStock: 1,
    freeDelivery: true,
    warranty: '7-Day Buyer Protection',
    variants: ['128GB Deep Purple'],
    description:
      'Well-maintained iPhone 14 Pro Max, Face ID & True Tone 100% working. Never repaired, water seal intact.',
    specs: [
      { label: 'Condition', value: 'Used (Clean 9/10)' },
      { label: 'Battery Health', value: '89% Original' },
      { label: 'Storage', value: '128GB' },
      { label: 'IMEI Status', value: 'Verified Clean' },
    ],
  },
  {
    id: 'p4',
    title: 'iPhone 16 128GB (Brand New)',
    brand: 'Apple',
    category: 'brand_new',
    condition: 'brand_new',
    batteryHealth: 100,
    storage: '128GB',
    colorFinish: 'Ultramarine',
    imeiMasked: '359204••••6632',
    sellerName: 'AppleHub_LK',
    sellerRating: 4.9,
    price: 779,
    originalPrice: 849,
    rating: 4.9,
    reviewCount: 36,
    soldCount: 84,
    image:
      'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=600&q=80',
    badge: 'NEW',
    isFlashDeal: true,
    stockLeft: 6,
    totalStock: 20,
    freeDelivery: true,
    warranty: '1 Year Apple Warranty',
    variants: ['128GB Ultramarine', '256GB Teal'],
    description:
      'Brand new iPhone 16 with A18 chip, Camera Control button, and 48MP Fusion camera. Sealed box.',
    specs: [
      { label: 'Condition', value: 'Brand New (Sealed)' },
      { label: 'Battery Health', value: '100% Factory' },
      { label: 'Storage', value: '128GB' },
      { label: 'IMEI Status', value: 'Verified Clean' },
    ],
  },
  {
    id: 'p5',
    title: 'iPhone 13 Pro 256GB (Used)',
    brand: 'Apple',
    category: 'under_700',
    condition: 'second_hand',
    batteryHealth: 87,
    storage: '256GB',
    colorFinish: 'Sierra Blue',
    imeiMasked: '351984••••3304',
    sellerName: 'Sahan_Trades',
    sellerRating: 4.8,
    price: 519,
    originalPrice: 620,
    rating: 4.8,
    reviewCount: 22,
    soldCount: 1,
    image:
      'https://images.unsplash.com/photo-1591337676887-a217a6970a8a?auto=format&fit=crop&w=600&q=80',
    badge: '87% BH',
    freeDelivery: true,
    warranty: '7-Day Buyer Protection',
    variants: ['256GB Sierra Blue'],
    description:
      '120Hz ProMotion OLED display, 3x telephoto camera, no green screen issues, original parts only.',
    specs: [
      { label: 'Condition', value: 'Used (Good 9/10)' },
      { label: 'Battery Health', value: '87% Original' },
      { label: 'Storage', value: '256GB' },
      { label: 'IMEI Status', value: 'Verified Clean' },
    ],
  },
  {
    id: 'p6',
    title: 'iPhone 15 128GB (Used • Mint)',
    brand: 'Apple',
    category: 'under_700',
    condition: 'second_hand',
    batteryHealth: 96,
    storage: '128GB',
    colorFinish: 'Black',
    imeiMasked: '356612••••9081',
    sellerName: 'Kavindu_R',
    sellerRating: 4.9,
    price: 589,
    originalPrice: 699,
    rating: 4.9,
    reviewCount: 11,
    soldCount: 1,
    image:
      'https://images.unsplash.com/photo-1556656793-08538906a9f8?auto=format&fit=crop&w=600&q=80',
    badge: '96% BH',
    freeDelivery: true,
    warranty: '7-Day Buyer Protection',
    variants: ['128GB Black'],
    description:
      'Only 4 months used, 96% battery health, USB-C port, Dynamic Island, with original box & invoice.',
    specs: [
      { label: 'Condition', value: 'Used (Like New)' },
      { label: 'Battery Health', value: '96% Original' },
      { label: 'Storage', value: '128GB' },
      { label: 'IMEI Status', value: 'Verified Clean' },
    ],
  },
  {
    id: 'p7',
    title: 'iPhone 16 Pro 128GB (Brand New)',
    brand: 'Apple',
    category: 'brand_new',
    condition: 'brand_new',
    batteryHealth: 100,
    storage: '128GB',
    colorFinish: 'Black Titanium',
    imeiMasked: '359821••••7102',
    sellerName: 'iStore_Colombo',
    sellerRating: 4.9,
    price: 989,
    originalPrice: 1099,
    rating: 4.9,
    reviewCount: 31,
    soldCount: 64,
    image:
      'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=600&q=80',
    badge: 'SEALED',
    freeDelivery: true,
    warranty: '1 Year Apple Warranty',
    variants: ['128GB Black Titanium', '256GB White Titanium'],
    description:
      'Factory sealed iPhone 16 Pro with A18 Pro chip, 120Hz ProMotion display, and 4K 120fps Dolby Vision.',
    specs: [
      { label: 'Condition', value: 'Brand New (Sealed)' },
      { label: 'Battery Health', value: '100% Factory' },
      { label: 'Storage', value: '128GB' },
      { label: 'IMEI Status', value: 'Verified Clean' },
    ],
  },
  {
    id: 'p8',
    title: 'iPhone 15 Pro Max 512GB (Used)',
    brand: 'Apple',
    category: 'second_hand',
    condition: 'second_hand',
    batteryHealth: 95,
    storage: '512GB',
    colorFinish: 'Blue Titanium',
    imeiMasked: '354491••••3318',
    sellerName: 'Ravin_Tech',
    sellerRating: 4.8,
    price: 969,
    originalPrice: 1199,
    rating: 4.8,
    reviewCount: 25,
    soldCount: 1,
    image:
      'https://images.unsplash.com/photo-1695048133142-1a20484d2569?auto=format&fit=crop&w=600&q=80',
    badge: '95% BH',
    freeDelivery: true,
    warranty: '7-Day Buyer Protection',
    variants: ['512GB Blue Titanium'],
    description:
      '5x optical zoom titanium flagship with 95% original battery health, original box, and Belkin screen guard.',
    specs: [
      { label: 'Condition', value: 'Used (Mint 9.9/10)' },
      { label: 'Battery Health', value: '95% Original' },
      { label: 'Storage', value: '512GB' },
      { label: 'IMEI Status', value: 'Verified Clean' },
    ],
  },
  {
    id: 'p9',
    title: 'iPhone 14 128GB (Used • Clean)',
    brand: 'Apple',
    category: 'under_700',
    condition: 'second_hand',
    batteryHealth: 90,
    storage: '128GB',
    colorFinish: 'Midnight',
    imeiMasked: '353310••••6540',
    sellerName: 'Sanduni_K',
    sellerRating: 4.7,
    price: 449,
    originalPrice: 549,
    rating: 4.7,
    reviewCount: 17,
    soldCount: 1,
    image:
      'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=600&q=80',
    badge: '90% BH',
    freeDelivery: true,
    warranty: '7-Day Buyer Protection',
    variants: ['128GB Midnight'],
    description:
      'Great everyday iPhone 14 with 90% battery health, Face ID & True Tone working 100%, never opened.',
    specs: [
      { label: 'Condition', value: 'Used (Clean)' },
      { label: 'Battery Health', value: '90% Original' },
      { label: 'Storage', value: '128GB' },
      { label: 'IMEI Status', value: 'Verified Clean' },
    ],
  },
  {
    id: 'p10',
    title: 'iPhone 13 128GB (Brand New)',
    brand: 'Apple',
    category: 'brand_new',
    condition: 'brand_new',
    batteryHealth: 100,
    storage: '128GB',
    colorFinish: 'Starlight',
    imeiMasked: '357109••••2204',
    sellerName: 'AppleHub_LK',
    sellerRating: 4.9,
    price: 529,
    originalPrice: 599,
    rating: 4.8,
    reviewCount: 64,
    soldCount: 95,
    image:
      'https://images.unsplash.com/photo-1591337676887-a217a6970a8a?auto=format&fit=crop&w=600&q=80',
    badge: 'SEALED',
    freeDelivery: true,
    warranty: '1 Year Apple Warranty',
    variants: ['128GB Starlight', '128GB Midnight'],
    description:
      'Brand new sealed iPhone 13, best value new Apple phone with A15 Bionic & dual 12MP cinema cameras.',
    specs: [
      { label: 'Condition', value: 'Brand New (Sealed)' },
      { label: 'Battery Health', value: '100% Factory' },
      { label: 'Storage', value: '128GB' },
      { label: 'IMEI Status', value: 'Verified Clean' },
    ],
  },
  {
    id: 'p11',
    title: 'iPhone 12 Pro 128GB (Used)',
    brand: 'Apple',
    category: 'under_700',
    condition: 'second_hand',
    batteryHealth: 86,
    storage: '128GB',
    colorFinish: 'Pacific Blue',
    imeiMasked: '350882••••4190',
    sellerName: 'Thilina_B',
    sellerRating: 4.6,
    price: 369,
    originalPrice: 449,
    rating: 4.6,
    reviewCount: 28,
    soldCount: 1,
    image:
      'https://images.unsplash.com/photo-1603891128711-11b4b03bb138?auto=format&fit=crop&w=600&q=80',
    badge: '86% BH',
    freeDelivery: true,
    warranty: '7-Day Buyer Protection',
    variants: ['128GB Pacific Blue'],
    description:
      'Stainless steel Pro frame, LiDAR triple camera, 86% original battery, clean condition.',
    specs: [
      { label: 'Condition', value: 'Used (Good 8.8/10)' },
      { label: 'Battery Health', value: '86% Original' },
      { label: 'Storage', value: '128GB' },
      { label: 'IMEI Status', value: 'Verified Clean' },
    ],
  },
  {
    id: 'p12',
    title: 'iPhone 15 Plus 256GB (Used)',
    brand: 'Apple',
    category: 'second_hand',
    condition: 'second_hand',
    batteryHealth: 94,
    storage: '256GB',
    colorFinish: 'Blue',
    imeiMasked: '356019••••8831',
    sellerName: 'Nadeesha_M',
    sellerRating: 4.9,
    price: 689,
    originalPrice: 799,
    rating: 4.8,
    reviewCount: 13,
    soldCount: 1,
    image:
      'https://images.unsplash.com/photo-1556656793-08538906a9f8?auto=format&fit=crop&w=600&q=80',
    badge: '94% BH',
    freeDelivery: true,
    warranty: '7-Day Buyer Protection',
    variants: ['256GB Blue'],
    description:
      '6.7" big-screen battery champion with USB-C, Dynamic Island, and 94% battery health.',
    specs: [
      { label: 'Condition', value: 'Used (Mint 9.5/10)' },
      { label: 'Battery Health', value: '94% Original' },
      { label: 'Storage', value: '256GB' },
      { label: 'IMEI Status', value: 'Verified Clean' },
    ],
  },
];

export const INITIAL_LIVE_AUCTIONS: LiveAuctionItem[] = [
  {
    id: 'auc-1',
    title: 'iPhone 15 Pro Max 256GB (Used)',
    condition: 'second_hand',
    batteryHealth: 94,
    storage: '256GB',
    colorFinish: 'Blue Titanium',
    imeiMasked: '354890••••2214',
    sellerName: 'Tharindu_K',
    image:
      'https://images.unsplash.com/photo-1695048133142-1a20484d2569?auto=format&fit=crop&w=600&q=80',
    startingBid: 720,
    currentBid: 795,
    bidCount: 14,
    watchers: 48,
    secondsRemaining: 1845,
    bids: [
      { id: 'b1', bidder: 'Amila_99', amount: 795, timeAgo: '4s ago' },
      { id: 'b2', bidder: 'Nuwan_Tech', amount: 780, timeAgo: '19s ago' },
      { id: 'b3', bidder: 'Rashmi_S', amount: 760, timeAgo: '1m ago' },
    ],
  },
  {
    id: 'auc-2',
    title: 'iPhone 16 Pro 128GB (Brand New)',
    condition: 'brand_new',
    batteryHealth: 100,
    storage: '128GB',
    colorFinish: 'Desert Titanium',
    imeiMasked: '359102••••8845',
    sellerName: 'iStore_Colombo',
    image:
      'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=600&q=80',
    startingBid: 850,
    currentBid: 940,
    bidCount: 21,
    watchers: 73,
    secondsRemaining: 1120,
    bids: [
      { id: 'b4', bidder: 'Shehan_D', amount: 940, timeAgo: '8s ago' },
      { id: 'b5', bidder: 'Malith_P', amount: 925, timeAgo: '32s ago' },
    ],
  },
  {
    id: 'auc-3',
    title: 'iPhone 13 128GB (Used • 91% BH)',
    condition: 'second_hand',
    batteryHealth: 91,
    storage: '128GB',
    colorFinish: 'Midnight',
    imeiMasked: '352241••••5509',
    sellerName: 'Chathura_G',
    image:
      'https://images.unsplash.com/photo-1591337676887-a217a6970a8a?auto=format&fit=crop&w=600&q=80',
    startingBid: 320,
    currentBid: 385,
    bidCount: 9,
    watchers: 29,
    secondsRemaining: 2490,
    bids: [
      { id: 'b6', bidder: 'Dinuka_X', amount: 385, timeAgo: '15s ago' },
      { id: 'b7', bidder: 'Pasan_LK', amount: 370, timeAgo: '50s ago' },
    ],
  },
];

export const INITIAL_BUYER_REQUESTS: BuyerRequest[] = [
  {
    id: 'req-1',
    title: 'iPhone 12 Pro Original Back Camera Module',
    category: 'part',
    budget: 95,
    conditionPref: 'Original Pulled / Mint',
    buyerName: 'Pasindu_W',
    location: 'Colombo 05',
    notes: 'Need genuine Apple pulled 12 Pro triple camera without lens dust.',
    timeAgo: '12m ago',
    offersCount: 3,
  },
  {
    id: 'req-2',
    title: 'iPhone 16 Pro 256GB Desert Titanium',
    category: 'phone',
    budget: 1050,
    conditionPref: 'Brand New (Sealed)',
    buyerName: 'Kavisha_D',
    location: 'Kandy',
    notes: 'Cash ready today. Looking for TRCSL approved sealed unit.',
    timeAgo: '28m ago',
    offersCount: 5,
  },
  {
    id: 'req-3',
    title: 'iPhone 14 Pro Max Original OLED Display',
    category: 'part',
    budget: 240,
    conditionPref: 'Original Apple (No Green Line)',
    buyerName: 'RepairHub_LK',
    location: 'Nugegoda',
    notes: 'Resellers or technicians with genuine pulled screen please offer.',
    timeAgo: '1h ago',
    offersCount: 2,
  },
];
