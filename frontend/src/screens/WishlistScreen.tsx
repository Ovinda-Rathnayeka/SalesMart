import React, { useMemo } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../state/StoreContext';
import { COLORS, SPACING } from '../theme/tokens';
import { Product } from '../types/store';

interface WishlistScreenProps {
  onOpenProduct: (product: Product) => void;
}

export const WishlistScreen: React.FC<WishlistScreenProps> = ({
  onOpenProduct,
}) => {
  const insets = useSafeAreaInsets();
  const { wishlist, products } = useStore();

  const savedProducts = useMemo(
    () => products.filter(p => wishlist.includes(p.id)),
    [wishlist, products],
  );

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.header,
          { paddingTop: Math.max(insets.top, 12) },
        ]}>
        <Text style={styles.title}>Saved Phones</Text>
        <Text style={styles.subtitle}>{savedProducts.length} items saved</Text>
      </View>

      {savedProducts.length === 0 ? (
        <View style={styles.emptyBox}>
          <Icon name="heart-outline" size={48} color={COLORS.textMuted} />
          <Text style={styles.emptyTitle}>No saved items yet</Text>
          <Text style={styles.emptySub}>
            Tap the heart icon on any device to track prices and deals.
          </Text>
        </View>
      ) : (
        <FlatList
          data={savedProducts}
          keyExtractor={item => item.id}
          numColumns={2}
          columnWrapperStyle={styles.columnWrapper}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <View style={styles.gridItem}>
              <ProductCard product={item} onPress={onOpenProduct} />
            </View>
          )}
        />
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
  subtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  emptyBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: SPACING.md,
  },
  emptySub: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },
  listContent: {
    paddingTop: SPACING.md,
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

