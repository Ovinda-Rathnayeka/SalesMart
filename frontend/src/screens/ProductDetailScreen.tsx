import React, { useMemo, useState } from 'react';
import {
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
    const seriesMatch = product.title.match(/iPhone\s+\d+/i)?.[0]?.toLowerCase();
    return products
      .filter(p => p.id !== product.id)
      .sort((a, b) => {
        const aSameSeries =
          seriesMatch && a.title.toLowerCase().includes(seriesMatch) ? 0 : 1;
        const bSameSeries =
          seriesMatch && b.title.toLowerCase().includes(seriesMatch) ? 0 : 1;
        if (aSameSeries !== bSameSeries) {
          return aSameSeries - bSameSeries;
        }
        const aSameCond = a.condition === product.condition ? 0 : 1;
        const bSameCond = b.condition === product.condition ? 0 : 1;
        if (aSameCond !== bSameCond) {
          return aSameCond - bSameCond;
        }
        return (
          Math.abs(a.price - product.price) -
          Math.abs(b.price - product.price)
        );
      })
      .slice(0, 10);
  }, [products, product.id, product.title, product.condition, product.price]);

  const isWishlisted = wishlist.includes(product.id);
  const discountPct = Math.round(
    ((product.originalPrice - product.price) / product.originalPrice) * 100,
  );

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        {/* Hero Image */}
        <View style={styles.imageContainer}>
          <Image
            source={{ uri: product.image }}
            style={styles.heroImage}
            resizeMode="cover"
          />
          <View
            style={[
              styles.topNav,
              { top: Math.max(insets.top, 12) },
            ]}>
            <TouchableOpacity onPress={onBack} style={styles.circleBtn}>
              <Icon name="arrow-left" size={22} color={COLORS.textPrimary} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => toggleWishlist(product.id)}
              style={styles.circleBtn}>
              <Icon
                name={isWishlisted ? 'heart' : 'heart-outline'}
                size={22}
                color={isWishlisted ? COLORS.flashRed : COLORS.textPrimary}
              />
            </TouchableOpacity>
          </View>
          {discountPct > 0 && (
            <View style={styles.discountTag}>
              <Text style={styles.discountTagText}>SAVE {discountPct}%</Text>
            </View>
          )}
        </View>

        {/* Main Info */}
        <View style={styles.card}>
          <View style={styles.brandRow}>
            <Text style={styles.brand}>
              Seller: {product.sellerName} ★ {product.sellerRating.toFixed(1)}
            </Text>
            <View style={styles.ratingPill}>
              <Icon name="shield-check" size={14} color={COLORS.success} />
              <Text style={styles.ratingVal}>IMEI {product.imeiMasked}</Text>
            </View>
          </View>

          <Text style={styles.title}>{product.title}</Text>

          <View style={styles.priceRow}>
            <Text style={styles.price}>${product.price}</Text>
            {product.originalPrice > product.price && (
              <Text style={styles.originalPrice}>${product.originalPrice}</Text>
            )}
            {product.negotiable && (
              <View style={styles.negBadge}>
                <Text style={styles.negBadgeText}>Negotiable</Text>
              </View>
            )}
          </View>

          <View style={styles.trustRow}>
            <View style={styles.trustChip}>
              <Icon name="truck-fast" size={15} color={COLORS.success} />
              <Text style={styles.trustText}>
                {product.freeDelivery ? 'Free Express Delivery' : 'Standard Shipping'}
              </Text>
            </View>
            <View style={styles.trustChip}>
              <Icon name="shield-check" size={15} color={COLORS.info} />
              <Text style={styles.trustText}>{product.warranty}</Text>
            </View>
          </View>
        </View>

        {/* Call & Message Seller (Above Select Configuration) */}
        <View style={styles.contactCard}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => {
              showToast(`Calling ${product.sellerName}...`);
              Linking.openURL('tel:+94771234567').catch(() => {});
            }}
            style={styles.callBtn}>
            <Icon name="phone" size={19} color={COLORS.textOnPrimary} />
            <Text style={styles.callBtnText}>Call Seller</Text>
          </TouchableOpacity>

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
        </View>

        {/* Variant Selector */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Select Configuration</Text>
          <View style={styles.variantWrap}>
            {product.variants.map(variant => {
              const active = variant === selectedVariant;
              return (
                <TouchableOpacity
                  key={variant}
                  onPress={() => setSelectedVariant(variant)}
                  style={[
                    styles.variantPill,
                    active && styles.variantPillActive,
                  ]}>
                  <Text
                    style={[
                      styles.variantText,
                      active && styles.variantTextActive,
                    ]}>
                    {variant}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Key Specs */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Key Specifications</Text>
          <View style={styles.specsGrid}>
            {product.specs.map(spec => (
              <View key={spec.label} style={styles.specBox}>
                <Text style={styles.specLabel}>{spec.label}</Text>
                <Text style={styles.specValue}>{spec.value}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Device Condition & Replaced Parts Report */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Device Check Report</Text>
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
    marginTop: SPACING.sm,
    padding: SPACING.lg,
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
  specsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  specBox: {
    width: '48.5%',
    backgroundColor: COLORS.background,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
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

