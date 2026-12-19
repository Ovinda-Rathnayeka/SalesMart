import React, { memo } from 'react';
import {
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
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
    const { addToCart, toggleWishlist, wishlist } = useStore();
    const isWishlisted = wishlist.includes(product.id);
    const discountPct = Math.round(
      ((product.originalPrice - product.price) / product.originalPrice) * 100,
    );

    const isBrandNew = product.condition === 'brand_new';

    return (
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => onPress(product)}
        style={[styles.card, width ? { width } : styles.flexCard]}>
        <View style={styles.imageWrapper}>
          <Image
            source={{ uri: product.image }}
            style={styles.image}
            resizeMode="cover"
          />
          {discountPct > 0 && (
            <View style={styles.discountBadge}>
              <Text style={styles.discountText}>-{discountPct}%</Text>
            </View>
          )}
          <View
            style={[
              styles.conditionBadge,
              {
                backgroundColor: isBrandNew
                  ? 'rgba(5, 150, 105, 0.92)'
                  : 'rgba(15, 23, 42, 0.88)',
              },
            ]}>
            <Text style={styles.conditionText}>
              {isBrandNew
                ? 'BRAND NEW'
                : `USED • ${product.batteryHealth}% BH`}
            </Text>
          </View>
          <TouchableOpacity
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            onPress={() => toggleWishlist(product.id)}
            style={styles.heartBtn}>
            <Icon
              name={isWishlisted ? 'heart' : 'heart-outline'}
              size={18}
              color={isWishlisted ? COLORS.flashRed : COLORS.textSecondary}
            />
          </TouchableOpacity>
        </View>

        <View style={styles.body}>
          <Text style={styles.seller}>
            {product.sellerName} • IMEI ✓
          </Text>
          <Text numberOfLines={2} style={styles.title}>
            {product.title}
          </Text>

          <View style={styles.ratingRow}>
            <Icon name="star" size={13} color={COLORS.accent} />
            <Text style={styles.ratingText}>{product.rating.toFixed(1)}</Text>
            <Text style={styles.soldText}>{product.colorFinish}</Text>
          </View>

          <View style={styles.priceRow}>
            <View>
              <Text style={styles.price}>${product.price}</Text>
              {product.originalPrice > product.price && (
                <Text style={styles.originalPrice}>
                  ${product.originalPrice}
                </Text>
              )}
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => addToCart(product)}
              style={styles.addBtn}>
              <Icon name="cart-plus" size={16} color={COLORS.textOnPrimary} />
            </TouchableOpacity>
          </View>

          {product.freeDelivery && (
            <View style={styles.deliveryBadge}>
              <Icon name="shield-check" size={12} color={COLORS.success} />
              <Text style={styles.deliveryText}>IMEI Verified</Text>
            </View>
          )}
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
    height: 146,
    backgroundColor: COLORS.background,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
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
