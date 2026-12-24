import React, { useMemo, useState } from 'react';
import {
  Dimensions,
  Image,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../state/StoreContext';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme/tokens';
import { Product } from '../types/store';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface ProductDetailScreenProps {
  product: Product;
  onBack: () => void;
  onSelectProduct?: (product: Product) => void;
  onOpenChat?: (peerName: string, contextTitle: string) => void;
}

export const ProductDetailScreen: React.FC<ProductDetailScreenProps> = ({
  product,
  onBack,
  onSelectProduct,
  onOpenChat,
}) => {
  const insets = useSafeAreaInsets();
  const { products, toggleWishlist, wishlist, showToast } = useStore();
  const [selectedVariant, setSelectedVariant] = useState(
    product.variants[0] || 'Standard',
  );

  const relatedProducts = useMemo(() => {
    const baseBrand = (product.brand || '').toLowerCase();
    const baseWords = product.title
      .toLowerCase()
      .split(/\s+/)
      .filter(w => w.length > 2);

    return products
      .filter(p => p.id !== product.id)
      .map(p => {
        let score = 0;
        const pBrand = (p.brand || '').toLowerCase();
        const pTitle = p.title.toLowerCase();
        if (baseBrand && pBrand === baseBrand) score += 50;
        const wordMatches = baseWords.filter(w => pTitle.includes(w)).length;
        score += wordMatches * 20;
        const priceDiffRatio =
          product.price > 0
            ? Math.abs(p.price - product.price) / product.price
            : 1;
        if (priceDiffRatio <= 0.3) score += 25;
        return { p, score, priceDiffRatio };
      })
      .sort((a, b) => b.score - a.score || a.priceDiffRatio - b.priceDiffRatio)
      .slice(0, 6)
      .map(x => x.p);
  }, [products, product.id, product.brand, product.title, product.price]);

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        {/* Hero Image(s) */}
        <View style={styles.imageContainer}>
          {product.photos && product.photos.length > 1 ? (
            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              style={{ width: '100%', height: '100%' }}>
              {product.photos.map((uri, idx) => (
                <Image
                  key={`${uri}-${idx}`}
                  source={{ uri }}
                  style={{ width: SCREEN_WIDTH, height: '100%' }}
                  resizeMode="contain"
                />
              ))}
            </ScrollView>
          ) : (
            <Image
              source={{ uri: product.image }}
              style={styles.heroImage}
              resizeMode="contain"
            />
          )}
          <View pointerEvents="none" style={styles.watermarkCenter}>
            <Text style={styles.watermarkCenterText}>SalesMart</Text>
          </View>
          <View
            style={[
              styles.topNav,
              { top: Math.max(insets.top, 12) },
            ]}>
            <TouchableOpacity onPress={onBack} style={styles.circleBtn}>
              <Icon name="arrow-left" size={22} color={COLORS.textPrimary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Main Info */}
        <View style={styles.card}>
          <View style={styles.brandRow}>
            <Text style={styles.brand}>Seller: {product.sellerName}</Text>
            <View style={styles.ratingPill}>
              <Icon name="map-marker-outline" size={14} color={COLORS.primary} />
              <Text style={styles.ratingVal}>
                {product.sellerCity || 'Sri Lanka'}
              </Text>
            </View>
          </View>

          <Text style={styles.title}>{product.title}</Text>

          <View style={styles.priceRow}>
            <Text style={styles.price}>
              Rs. {Number(product.price || 0).toLocaleString()}
            </Text>
            {product.negotiable && (
              <View style={styles.negBadge}>
                <Text style={styles.negBadgeText}>Negotiable</Text>
              </View>
            )}
          </View>
        </View>

        {/* Call & Message Seller */}
        <View style={styles.contactCard}>
          {!/Contact:\s*message_only/i.test(product.description || '') && (
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => {
                if (!product.sellerPhone) {
                  showToast('Seller phone number not available');
                  return;
                }
                showToast(`Calling ${product.sellerName}...`);
                Linking.openURL(`tel:${product.sellerPhone}`).catch(() => { });
              }}
              style={styles.callBtn}>
              <Icon name="phone" size={19} color={COLORS.textOnPrimary} />
              <Text style={styles.callBtnText}>Call Seller</Text>
            </TouchableOpacity>
          )}

          {!/Contact:\s*call_only/i.test(product.description || '') && (
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => {
                if (onOpenChat) {
                  onOpenChat(product.sellerName, product.title);
                } else {
                  showToast(`Chat opened with ${product.sellerName}`);
                }
              }}
              style={styles.msgBtn}>
              <Icon
                name="message-text-outline"
                size={19}
                color={COLORS.primary}
              />
              <Text style={styles.msgBtnText}>Message</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Key Specs */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Key Specifications</Text>
          <View style={styles.specsList}>
            {product.specs.map((spec, idx) => (
              <View
                key={spec.label}
                style={[
                  styles.specRow,
                  idx === product.specs.length - 1 && { borderBottomWidth: 0 },
                ]}>
                <Text style={styles.specLabel}>{spec.label}</Text>
                <Text
                  style={[
                    styles.specValue,
                    { flex: 1, textAlign: 'right', fontSize: 11, marginLeft: 12 },
                  ]}>
                  {spec.value}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Device Condition & Replaced Parts Report */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Details</Text>
          <View style={styles.reportWrap}>
            {[
              { label: 'Front Camera', bad: product.frontCamReplaced },
              { label: 'Back Camera', bad: product.backCamReplaced },
              { label: 'Back Glass', bad: product.backGlassReplaced },
              { label: 'Display', bad: product.displayReplaced },
              { label: 'Battery', bad: product.batteryReplaced },
              {
                label: 'Face ID',
                bad: product.faceIdWorking === false,
                badLabel: 'Not Working',
                okLabel: 'Working',
              },
              {
                label: 'Motherboard',
                bad: /Motherboard:\s*(replaced|not_working)/i.test(
                  product.description || '',
                ),
                badLabel: /Motherboard:\s*not_working/i.test(
                  product.description || '',
                )
                  ? 'Not Working'
                  : 'Replaced',
                okLabel: 'Working',
              },
              {
                label: 'Wi-Fi',
                bad: /Wi-Fi\s+Not Working/i.test(product.description || ''),
                badLabel: 'Not Working',
                okLabel: 'Working',
              },
              {
                label: 'Bluetooth',
                bad: /Bluetooth\s+Not Working/i.test(product.description || ''),
                badLabel: 'Not Working',
                okLabel: 'Working',
              },
            ].map(item => (
              <View
                key={item.label}
                style={[
                  styles.reportPill,
                  {
                    backgroundColor: item.bad
                      ? '#FFF1F2'
                      : COLORS.successLight,
                  },
                ]}>
                <Icon
                  name={item.bad ? 'alert-circle' : 'check-circle'}
                  size={14}
                  color={item.bad ? COLORS.flashRed : COLORS.success}
                />
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: '800',
                    color: item.bad ? COLORS.flashRed : COLORS.success,
                  }}>
                  {item.label}:{' '}
                  {item.bad
                    ? item.badLabel || 'Replaced'
                    : item.okLabel || 'Original'}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Description */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Overview</Text>
          <Text style={styles.description}>{product.description}</Text>
        </View>

        {/* Related Phones (Vertical 2-column grid going downwards) */}
        {relatedProducts.length > 0 && (
          <View style={styles.relatedSection}>
            <Text style={styles.relatedHeading}>Related iPhones</Text>
            <View style={styles.relatedGrid}>
              {relatedProducts.map(rel => (
                <View key={rel.id} style={styles.relatedGridItem}>
                  <ProductCard
                    product={rel}
                    onPress={p => onSelectProduct?.(p)}
                  />
                </View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingBottom: SPACING.xxl,
  },
  contactCard: {
    backgroundColor: COLORS.surface,
    marginTop: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    flexDirection: 'row',
    gap: SPACING.md,
  },
  callBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 46,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary,
  },
  callBtnText: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.textOnPrimary,
  },
  msgBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 46,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  msgBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.primary,
  },
  imageContainer: {
    height: 320,
    backgroundColor: COLORS.surface,
    position: 'relative',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  watermarkCenter: {
    position: 'absolute',
    top: '44%',
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-18deg' }],
  },
  watermarkCenterText: {
    color: 'rgba(255, 255, 255, 0.55)',
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: 2,
    textShadowColor: 'rgba(0, 0, 0, 0.45)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  topNav: {
    position: 'absolute',
    left: SPACING.lg,
    right: SPACING.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.full,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.card,
  },
  discountTag: {
    position: 'absolute',
    bottom: SPACING.md,
    left: SPACING.lg,
    backgroundColor: COLORS.flashRed,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
  },
  discountTagText: {
    color: COLORS.textOnPrimary,
    fontSize: 12,
    fontWeight: '900',
  },
  card: {
    backgroundColor: COLORS.surface,
    marginTop: SPACING.xs,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  brand: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingVal: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  reviewCount: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  title: {
    fontSize: 21,
    fontWeight: '900',
    color: COLORS.textPrimary,
    lineHeight: 27,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 10,
    marginTop: SPACING.sm,
  },
  price: {
    fontSize: 28,
    fontWeight: '900',
    color: COLORS.primary,
  },
  originalPrice: {
    fontSize: 16,
    color: COLORS.textMuted,
    textDecorationLine: 'line-through',
  },
  negBadge: {
    backgroundColor: COLORS.successLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.sm,
  },
  negBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.success,
  },
  reportWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  reportPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
  },
  trustRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  trustChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.background,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
  },
  trustText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  sectionLabel: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  variantWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  variantPill: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  variantPillActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  variantText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  variantTextActive: {
    color: COLORS.primary,
  },
  specsList: {
    marginTop: SPACING.xs,
  },
  specRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  specLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  specValue: {
    fontSize: 13,
    color: COLORS.textPrimary,
    fontWeight: '800',
    marginTop: 2,
  },
  description: {
    fontSize: 14,
    lineHeight: 21,
    color: COLORS.textSecondary,
  },
  relatedSection: {
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    backgroundColor: COLORS.background,
    paddingBottom: SPACING.lg,
  },
  relatedHeading: {
    fontSize: 17,
    fontWeight: '900',
    color: COLORS.textPrimary,
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
  },
  relatedGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: SPACING.lg,
    gap: SPACING.md,
  },
  relatedGridItem: {
    width: '47.8%',
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    flexDirection: 'row',
    gap: SPACING.md,
    ...SHADOWS.elevated,
  },
  addToCartBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 48,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  addToCartText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.primary,
  },
  buyNowBtn: {
    flex: 1.3,
    alignItems: 'center',
    justifyContent: 'center',
    height: 48,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary,
  },
  buyNowText: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.textOnPrimary,
  },
});

