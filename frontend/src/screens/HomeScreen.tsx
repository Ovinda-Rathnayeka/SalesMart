import React, { useMemo } from 'react';
import {
  FlatList,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { CategoryStrip } from '../components/CategoryStrip';
import { FlashDealsSection } from '../components/FlashDealsSection';
import { ProductCard } from '../components/ProductCard';
import { PromoBannerCarousel } from '../components/PromoBannerCarousel';
import { useStore } from '../state/StoreContext';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme/tokens';
import { Product } from '../types/store';

interface HomeScreenProps {
  onOpenSearch: () => void;
  onOpenProduct: (product: Product) => void;
  onOpenSaved: () => void;
  onOpenMessages: () => void;
  onOpenLiveBid: () => void;
  onOpenExplore: () => void;
  onOpenAccount: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onOpenSearch,
  onOpenProduct,
  onOpenSaved,
  onOpenMessages,
  onOpenLiveBid,
  onOpenExplore,
  onOpenAccount,
}) => {
  const insets = useSafeAreaInsets();
  const {
    products,
    liveAuctions,
    selectedCategory,
    setSelectedCategory,
    wishlist,
    conversations,
  } = useStore();

  const flashDeals = useMemo(
    () => products.filter(p => p.isFlashDeal),
    [products],
  );

  const filteredProducts = useMemo(() => {
    switch (selectedCategory) {
      case 'brand_new':
        return products.filter(p => p.condition === 'brand_new');
      case 'second_hand':
        return products.filter(p => p.condition === 'second_hand');
      case 'pro_series':
        return products.filter(p => p.title.toLowerCase().includes('pro'));
      case 'under_700':
        return products.filter(p => p.price < 700);
      default:
        return products;
    }
  }, [products, selectedCategory]);

  const listHeader = useMemo(
    () => (
      <View>
        <PromoBannerCarousel onSelectCategory={setSelectedCategory} />
        <CategoryStrip
          selectedCategory={selectedCategory}
          onSelect={setSelectedCategory}
        />

        {/* Sunday Night Live Bidding Spotlight */}
        <TouchableOpacity
          activeOpacity={0.92}
          onPress={onOpenLiveBid}
          style={styles.sundayBanner}>
          <View style={styles.sundayLeft}>
            <View style={styles.livePill}>
              <View style={styles.liveDot} />
              <Text style={styles.livePillText}>SUNDAY NIGHT LIVE</Text>
            </View>
            <Text style={styles.sundayTitle}>
              Live iPhone Bidding Arena
            </Text>
            <Text style={styles.sundaySub}>
              {liveAuctions.length} iPhones live now • Tap to bid with real buyers
            </Text>
          </View>
          <View style={styles.sundayCta}>
            <Icon name="gavel" size={20} color={COLORS.secondary} />
            <Text style={styles.sundayCtaText}>Bid</Text>
          </View>
        </TouchableOpacity>

        {selectedCategory === 'all' && flashDeals.length > 0 && (
          <FlashDealsSection
            deals={flashDeals}
            onPressProduct={onOpenProduct}
          />
        )}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            {selectedCategory === 'all'
              ? 'Verified C2C iPhones'
              : selectedCategory === 'brand_new'
              ? 'Brand New Sealed iPhones'
              : selectedCategory === 'second_hand'
              ? 'Second-Hand iPhones'
              : selectedCategory === 'pro_series'
              ? 'iPhone Pro Series'
              : 'iPhones Under $700'}
          </Text>
          <TouchableOpacity
            onPress={onOpenExplore}
            activeOpacity={0.85}
            style={styles.exploreBtn}>
            <Text style={styles.exploreBtnText}>Explore All</Text>
            <Icon name="arrow-right" size={14} color={COLORS.primary} />
          </TouchableOpacity>
        </View>
      </View>
    ),
    [
      selectedCategory,
      setSelectedCategory,
      onOpenLiveBid,
      onOpenExplore,
      liveAuctions.length,
      flashDeals,
      onOpenProduct,
    ],
  );

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.topBar,
          { paddingTop: Math.max(insets.top, 10) },
        ]}>
        <View style={styles.brandRow}>
          <View style={styles.logoRow}>
            <Image
              source={require('../../assets/icon.png')}
              style={styles.logoImage}
              resizeMode="cover"
            />
            <View>
              <Text style={styles.logoText}>SalesMart</Text>
              <Text style={styles.poweredText}>Powered by Team Infinix</Text>
            </View>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity
              onPress={onOpenAccount}
              activeOpacity={0.85}
              style={styles.cartHeaderBtn}>
              <Icon
                name="account-circle-outline"
                size={24}
                color={COLORS.textOnPrimary}
              />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={onOpenSaved}
              activeOpacity={0.85}
              style={styles.cartHeaderBtn}>
              <Icon name="heart-outline" size={23} color={COLORS.textOnPrimary} />
              {wishlist.length > 0 && (
                <View style={styles.cartBadge}>
                  <Text style={styles.cartBadgeText}>{wishlist.length}</Text>
                </View>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              onPress={onOpenMessages}
              activeOpacity={0.85}
              style={styles.cartHeaderBtn}>
              <Icon
                name="message-text-outline"
                size={22}
                color={COLORS.textOnPrimary}
              />
              {conversations.length > 0 && (
                <View style={styles.cartBadge}>
                  <Text style={styles.cartBadgeText}>
                    {conversations.length > 99 ? '99+' : conversations.length}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity
          activeOpacity={0.9}
          onPress={onOpenSearch}
          style={styles.searchBar}>
          <Icon name="magnify" size={20} color={COLORS.primary} />
          <Text style={styles.searchPlaceholder}>
            Search iPhone 16 Pro, Used 15 Pro, 90%+ BH...
          </Text>
          <View style={styles.searchPill}>
            <Text style={styles.searchPillText}>Search</Text>
          </View>
        </TouchableOpacity>
      </View>

      <FlatList
        data={filteredProducts}
        keyExtractor={item => item.id}
        numColumns={2}
        ListHeaderComponent={listHeader}
        columnWrapperStyle={styles.columnWrapper}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        initialNumToRender={6}
        maxToRenderPerBatch={6}
        windowSize={7}
        removeClippedSubviews
        renderItem={({ item }) => (
          <View style={styles.gridItem}>
            <ProductCard product={item} onPress={onOpenProduct} />
          </View>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topBar: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.md,
    borderBottomLeftRadius: RADIUS.xl,
    borderBottomRightRadius: RADIUS.xl,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logoImage: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.sm,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  logoText: {
    fontSize: 19,
    fontWeight: '900',
    color: COLORS.textOnPrimary,
    letterSpacing: -0.4,
    lineHeight: 21,
  },
  poweredText: {
    fontSize: 9,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.85)',
    letterSpacing: 0.4,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cartHeaderBtn: {
    position: 'relative',
    padding: 6,
  },
  cartBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    minWidth: 18,
    height: 18,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  cartBadgeText: {
    color: COLORS.textOnDark,
    fontSize: 10,
    fontWeight: '900',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.full,
    paddingLeft: 14,
    paddingRight: 5,
    paddingVertical: 5,
    gap: 8,
  },
  searchPlaceholder: {
    flex: 1,
    fontSize: 13,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  searchPill: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
  },
  searchPillText: {
    color: COLORS.textOnPrimary,
    fontSize: 12,
    fontWeight: '800',
  },
  sundayBanner: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...SHADOWS.elevated,
  },
  sundayLeft: {
    flex: 1,
    paddingRight: 10,
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    backgroundColor: COLORS.flashRed,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    marginBottom: 4,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: RADIUS.full,
    backgroundColor: '#FFFFFF',
  },
  livePillText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
  },
  sundayTitle: {
    color: COLORS.textOnDark,
    fontSize: 16,
    fontWeight: '900',
  },
  sundaySub: {
    color: '#CBD5E1',
    fontSize: 11,
    marginTop: 2,
  },
  sundayCta: {
    backgroundColor: COLORS.accent,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  sundayCtaText: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '900',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.sm,
    marginTop: SPACING.xs,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.textPrimary,
  },
  exploreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  exploreBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
  },
  listContent: {
    paddingBottom: SPACING.xxl,
  },
  columnWrapper: {
    paddingHorizontal: SPACING.lg,
    gap: SPACING.md,
    marginBottom: SPACING.md,
  },
  gridItem: {
    flex: 1,
  },
});
