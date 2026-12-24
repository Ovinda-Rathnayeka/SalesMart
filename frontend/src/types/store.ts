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
  icon:
    | 'cellphone'
    | 'seal-variant'
    | 'recycle'
    | 'crown'
    | 'tag'
    | 'gavel';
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
  brand: string;
  category: Exclude<CategoryId, 'all'>;
  condition: PhoneCondition;
  batteryHealth: number;
  storage: string;
  ramGb?: number;
  colorFinish: string;
  imeiMasked: string;
  sellerName: string;
  sellerPhone?: string;
  sellerCity?: string;
  createdAt?: string;
  sellerRating: number;
  price: number;
  originalPrice: number;
  negotiable?: boolean;
  frontCamReplaced?: boolean;
  backCamReplaced?: boolean;
  backGlassReplaced?: boolean;
  displayReplaced?: boolean;
  batteryReplaced?: boolean;
  faceIdWorking?: boolean;
  rating: number;
  reviewCount: number;
  soldCount: number;
  image: string;
  photos?: string[];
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

export interface CartItem {
  product: Product;
  quantity: number;
  selectedVariant: string;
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

export interface ChatMessage {
  id: string;
  sender: 'me' | 'peer';
  text: string;
  timestamp: string;
}

export interface ChatConversation {
  id: string;
  peerName: string;
  contextTitle: string;
  messages: ChatMessage[];
}

export type AdStatus = 'active' | 'pending' | 'deactive' | 'rejected' | 'deleted';

export interface UserAd {
  id: string;
  title: string;
  condition: PhoneCondition;
  storage: string;
  colorFinish: string;
  price: number;
  imeiMasked: string;
  image: string;
  status: AdStatus;
  postedAt: string;
  photos?: string[];
  expiresAt?: string | null;
  deactiveReason?: string | null;
  brandName?: string;
  model?: string;
  ramGb?: number;
  warranty?: string;
  description?: string;
}
