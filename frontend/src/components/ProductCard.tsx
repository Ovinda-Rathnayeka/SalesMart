import React, { memo } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { useStore } from '../state/StoreContext';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme/tokens';
import { Product } from '../types/store';

interface ProductCardProps {
  product: Product;
  onPress: (product: Product) => void;
  width?: number;
}

export const ProductCard: React.FC<ProductCardProps> = memo(
  ({ product, onPress, width }) => {
    const { wishlist } = useStore();
    const isWishlisted = wishlist.includes(product.id);
    const discountPct = Math.round(
      ((product.originalPrice - product.price) / product.originalPrice) * 100,
    );

    const isBrandNew = product.condition === 'brand_new';

    const isNew = Boolean(
      product.createdAt &&
        Date.now() - new Date(product.createdAt).getTime() < 24 * 60 * 60 * 1000,
    );
    const shortDate = product.createdAt
      ? new Date(product.createdAt).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
        })
      : '';

    return (
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => onPress(product)}
        style={[styles.card, width ? { width } : styles.flexCard]}>
        <View style={styles.imageWrapper}>
          <Image
            source={{ uri: product.image }}
            style={styles.image}
            contentFit="cover"
            cachePolicy="memory-disk"
          />
          {isNew && (
            <View style={styles.newBadge}>
              <Text style={styles.newBadgeText}>NEW</Text>
            </View>
          )}
          <View pointerEvents="none" style={styles.watermarkOverlay}>
            <Text style={styles.watermarkText}>SalesMart</Text>
          </View>
        </View>

        <View style={styles.body}>
          <Text numberOfLines={2} style={styles.title}>
            {product.title}
          </Text>

          <Text style={styles.price} numberOfLines={1} adjustsFontSizeToFit>
            Rs. {Number(product.price || 0).toLocaleString()}
          </Text>

          <View style={styles.deliveryBadge}>
            <Icon name="map-marker-outline" size={11} color={COLORS.primary} />
            <Text numberOfLines={1} style={[styles.deliveryText, { flex: 1 }]}>
              {product.sellerCity || 'Sri Lanka'}
            </Text>
            {Boolean(shortDate) && (
              <Text style={styles.dateText}>{shortDate}</Text>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  },
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.card,
  },
  flexCard: {
    flex: 1,
  },
  imageWrapper: {
    width: '100%',
    height: 112,
    backgroundColor: COLORS.background,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  newBadge: {
    position: 'absolute',
    top: 6,
    left: 6,
    backgroundColor: '#EF4444',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  newBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  dateText: {
    fontSize: 9,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  watermarkOverlay: {
    position: 'absolute',
    top: '42%',
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-18deg' }],
  },
  watermarkText: {
    color: 'rgba(255, 255, 255, 0.55)',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 1,
    textShadowColor: 'rgba(0, 0, 0, 0.45)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  discountBadge: {
    position: 'absolute',
    top: SPACING.sm,
    left: SPACING.sm,
    backgroundColor: COLORS.flashRed,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: RADIUS.sm,
  },
  discountText: {
    color: COLORS.textOnPrimary,
    fontSize: 11,
    fontWeight: '800',
  },
  conditionBadge: {
    position: 'absolute',
    bottom: SPACING.sm,
    left: SPACING.sm,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  conditionText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  heartBtn: {
    position: 'absolute',
    top: SPACING.sm,
    right: SPACING.sm,
    width: 30,
    height: 30,
    borderRadius: RADIUS.full,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    padding: SPACING.md,
  },
  seller: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.primary,
    marginBottom: 2,
  },
  title: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
    lineHeight: 18,
    minHeight: 36,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    gap: 4,
  },
  ratingText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  soldText: {
    fontSize: 10,
    color: COLORS.textMuted,
    flex: 1,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  price: {
    fontSize: 17,
    fontWeight: '900',
    color: COLORS.textPrimary,
  },
  originalPrice: {
    fontSize: 11,
    color: COLORS.textMuted,
    textDecorationLine: 'line-through',
  },
  addBtn: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deliveryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
    backgroundColor: COLORS.successLight,
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  deliveryText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.success,
  },
});
