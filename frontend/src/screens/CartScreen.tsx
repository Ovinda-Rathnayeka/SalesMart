import React, { useState } from 'react';
import {
  Alert,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { useStore } from '../state/StoreContext';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme/tokens';

interface CartScreenProps {
  onBrowseDeals: () => void;
}

export const CartScreen: React.FC<CartScreenProps> = ({ onBrowseDeals }) => {
  const insets = useSafeAreaInsets();
  const {
    cart,
    cartSubtotal,
    cartSavings,
    promoCode,
    updateQuantity,
    removeFromCart,
    applyPromoCode,
    clearCart,
    showToast,
  } = useStore();
  const [codeInput, setCodeInput] = useState('');

  const promoDiscount = promoCode ? Math.round(cartSubtotal * 0.1) : 0;
  const total = Math.max(0, cartSubtotal - promoDiscount);

  const handleCheckout = () => {
    Alert.alert(
      'Order Confirmed!',
      `Your SalesMart order ($${total}) is confirmed for express dispatch.`,
      [
        {
          text: 'Awesome',
          onPress: () => {
            clearCart();
            showToast('Order placed successfully!');
          },
        },
      ],
    );
  };

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.header,
          { paddingTop: Math.max(insets.top, 12) },
        ]}>
        <Text style={styles.title}>Shopping Cart</Text>
        {cart.length > 0 && (
          <TouchableOpacity onPress={clearCart}>
            <Text style={styles.clearText}>Clear</Text>
          </TouchableOpacity>
        )}
      </View>

      {cart.length === 0 ? (
        <View style={styles.emptyBox}>
          <View style={styles.emptyIcon}>
            <Icon name="cart-outline" size={48} color={COLORS.primary} />
          </View>
          <Text style={styles.emptyTitle}>Your cart is empty</Text>
          <Text style={styles.emptySub}>
            Explore flash deals on flagship iPhones, Samsung Galaxy, Pixel & Xiaomi phones.
          </Text>
          <TouchableOpacity onPress={onBrowseDeals} style={styles.shopBtn}>
            <Text style={styles.shopBtnText}>Browse Flash Deals</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <FlatList
            data={cart}
            keyExtractor={item => `${item.product.id}-${item.selectedVariant}`}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            ListFooterComponent={
              <View style={styles.summaryCard}>
                <Text style={styles.promoLabel}>
                  Promo Code (try TECH10)
                </Text>
                <View style={styles.promoRow}>
                  <TextInput
                    value={codeInput}
                    onChangeText={setCodeInput}
                    placeholder="Enter TECH10"
                    placeholderTextColor={COLORS.textMuted}
                    autoCapitalize="characters"
                    style={styles.promoInput}
                  />
                  <TouchableOpacity
                    onPress={() => applyPromoCode(codeInput)}
                    style={styles.applyBtn}>
                    <Text style={styles.applyBtnText}>Apply</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.divider} />

                <View style={styles.row}>
                  <Text style={styles.rowLabel}>Subtotal</Text>
                  <Text style={styles.rowVal}>${cartSubtotal}</Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.rowLabel}>Deal Savings</Text>
                  <Text style={styles.savingsVal}>-${cartSavings}</Text>
                </View>
                {promoDiscount > 0 && (
                  <View style={styles.row}>
                    <Text style={styles.rowLabel}>
                      Promo ({promoCode})
                    </Text>
                    <Text style={styles.savingsVal}>-${promoDiscount}</Text>
                  </View>
                )}
                <View style={styles.row}>
                  <Text style={styles.rowLabel}>Express Delivery</Text>
                  <Text style={styles.freeVal}>FREE</Text>
                </View>

                <View style={styles.divider} />

                <View style={styles.row}>
                  <Text style={styles.totalLabel}>Total</Text>
                  <Text style={styles.totalVal}>${total}</Text>
                </View>

                <TouchableOpacity
                  activeOpacity={0.9}
                  onPress={handleCheckout}
                  style={styles.checkoutBtn}>
                  <Text style={styles.checkoutText}>
                    Checkout Now • ${total}
                  </Text>
                </TouchableOpacity>
              </View>
            }
            renderItem={({ item }) => (
              <View style={styles.cartCard}>
                <Image
                  source={{ uri: item.product.image }}
                  style={styles.thumb}
                  resizeMode="cover"
                />
                <View style={styles.itemInfo}>
                  <Text numberOfLines={1} style={styles.itemTitle}>
                    {item.product.title}
                  </Text>
                  <Text style={styles.itemVariant}>{item.selectedVariant}</Text>
                  <Text style={styles.itemPrice}>${item.product.price}</Text>

                  <View style={styles.qtyRow}>
                    <View style={styles.stepper}>
                      <TouchableOpacity
                        onPress={() =>
                          updateQuantity(
                            item.product.id,
                            item.selectedVariant,
                            -1,
                          )
                        }
                        style={styles.stepBtn}>
                        <Icon name="minus" size={16} color={COLORS.textPrimary} />
                      </TouchableOpacity>
                      <Text style={styles.qtyText}>{item.quantity}</Text>
                      <TouchableOpacity
                        onPress={() =>
                          updateQuantity(
                            item.product.id,
                            item.selectedVariant,
                            1,
                          )
                        }
                        style={styles.stepBtn}>
                        <Icon name="plus" size={16} color={COLORS.textPrimary} />
                      </TouchableOpacity>
                    </View>

                    <TouchableOpacity
                      onPress={() =>
                        removeFromCart(item.product.id, item.selectedVariant)
                      }>
                      <Icon
                        name="trash-can-outline"
                        size={20}
                        color={COLORS.textMuted}
                      />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}
          />
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.textPrimary,
  },
  clearText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.flashRed,
  },
  emptyBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  emptyIcon: {
    width: 88,
    height: 88,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  emptyTitle: {
    fontSize: 19,
    fontWeight: '900',
    color: COLORS.textPrimary,
  },
  emptySub: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: SPACING.lg,
  },
  shopBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: RADIUS.full,
  },
  shopBtnText: {
    color: COLORS.textOnPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
  listContent: {
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  cartCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    gap: SPACING.md,
    ...SHADOWS.card,
  },
  thumb: {
    width: 88,
    height: 88,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.background,
  },
  itemInfo: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  itemVariant: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  itemPrice: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.primary,
    marginTop: 4,
  },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 4,
    paddingVertical: 2,
    gap: 10,
  },
  stepBtn: {
    padding: 4,
  },
  qtyText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  summaryCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    marginTop: SPACING.xs,
    ...SHADOWS.card,
  },
  promoLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  promoRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  promoInput: {
    flex: 1,
    height: 42,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
  applyBtn: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 18,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyBtnText: {
    color: COLORS.textOnDark,
    fontWeight: '800',
    fontSize: 13,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.borderLight,
    marginVertical: SPACING.md,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  rowLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  rowVal: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  savingsVal: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.flashRed,
  },
  freeVal: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.success,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.textPrimary,
  },
  totalVal: {
    fontSize: 20,
    fontWeight: '900',
    color: COLORS.primary,
  },
  checkoutBtn: {
    marginTop: SPACING.md,
    backgroundColor: COLORS.primary,
    height: 50,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkoutText: {
    color: COLORS.textOnPrimary,
    fontSize: 15,
    fontWeight: '900',
  },
});

