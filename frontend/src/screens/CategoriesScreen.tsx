import React, { useMemo, useState } from 'react';
import {
  FlatList,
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
import { COLORS, RADIUS, SPACING } from '../theme/tokens';
import { Product } from '../types/store';

type SortOption = 'latest' | 'popular' | 'price_asc' | 'price_desc' | 'rating';
type ConditionFilter = 'all' | 'brand_new' | 'second_hand';
type SeriesFilter = 'all' | '16' | '15' | '14' | '13' | '12';
type PriceFilter = 'all' | 'under_500' | '500_850' | 'over_850';

interface CategoriesScreenProps {
  onOpenProduct: (product: Product) => void;
  onBack?: () => void;
}

const SORT_OPTIONS: { id: SortOption; label: string }[] = [
  { id: 'latest', label: 'Latest Added' },
  { id: 'popular', label: 'Popular' },
  { id: 'price_asc', label: 'Price: Low' },
  { id: 'price_desc', label: 'Price: High' },
  { id: 'rating', label: 'Top Rated' },
];

const CONDITION_FILTERS: { id: ConditionFilter; label: string }[] = [
  { id: 'all', label: 'All Conditions' },
  { id: 'brand_new', label: 'Brand New' },
  { id: 'second_hand', label: 'Second-Hand' },
];

const SERIES_FILTERS: { id: SeriesFilter; label: string }[] = [
  { id: 'all', label: 'All Models' },
  { id: '16', label: 'iPhone 16' },
  { id: '15', label: 'iPhone 15' },
  { id: '14', label: 'iPhone 14' },
  { id: '13', label: 'iPhone 13' },
  { id: '12', label: 'iPhone 12' },
];

const PRICE_FILTERS: { id: PriceFilter; label: string }[] = [
  { id: 'all', label: 'Any Price' },
  { id: 'under_500', label: 'Under $500' },
  { id: '500_850', label: '$500 – $850' },
  { id: 'over_850', label: '$850+' },
];

export const CategoriesScreen: React.FC<CategoriesScreenProps> = ({
  onOpenProduct,
  onBack,
}) => {
  const insets = useSafeAreaInsets();
  const { products } = useStore();

  const [condition, setCondition] = useState<ConditionFilter>('all');
  const [series, setSeries] = useState<SeriesFilter>('all');
  const [priceRange, setPriceRange] = useState<PriceFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('latest');

  const hasFilters =
    condition !== 'all' || series !== 'all' || priceRange !== 'all';

  const resetFilters = () => {
    setCondition('all');
    setSeries('all');
    setPriceRange('all');
    setSortBy('latest');
  };

  const filteredProducts = useMemo(() => {
    const base = products.filter(p => {
      if (condition !== 'all' && p.condition !== condition) {
        return false;
      }
      if (series !== 'all' && !p.title.includes(`iPhone ${series}`)) {
        return false;
      }
      if (priceRange === 'under_500' && p.price >= 500) {
        return false;
      }
      if (priceRange === '500_850' && (p.price < 500 || p.price > 850)) {
        return false;
      }
      if (priceRange === 'over_850' && p.price <= 850) {
        return false;
      }
      return true;
    });

    switch (sortBy) {
      case 'price_asc':
        return [...base].sort((a, b) => a.price - b.price);
      case 'price_desc':
        return [...base].sort((a, b) => b.price - a.price);
      case 'rating':
        return [...base].sort((a, b) => b.rating - a.rating);
      case 'popular':
        return [...base].sort((a, b) => b.soldCount - a.soldCount);
      default:
        // Latest added: user-listed items (p-...) appear first, then reverse catalog
        return [...base].sort((a, b) => {
          const aNew = a.id.startsWith('p-') ? 1 : 0;
          const bNew = b.id.startsWith('p-') ? 1 : 0;
          if (aNew !== bNew) {
            return bNew - aNew;
          }
          return b.id.localeCompare(a.id);
        });
    }
  }, [products, condition, series, priceRange, sortBy]);

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.header,
          { paddingTop: Math.max(insets.top, 12) },
        ]}>
        <View style={styles.headerTop}>
          {onBack && (
            <TouchableOpacity onPress={onBack} style={styles.backBtn}>
              <Icon name="arrow-left" size={22} color={COLORS.textPrimary} />
            </TouchableOpacity>
          )}
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Explore All iPhones</Text>
            <Text style={styles.subtitle}>
              {filteredProducts.length} verified smartphones available
            </Text>
          </View>
          {hasFilters && (
            <TouchableOpacity onPress={resetFilters} style={styles.resetBtn}>
              <Text style={styles.resetText}>Reset</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Filters Section */}
      <View style={styles.filtersContainer}>
        {/* Condition */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}>
          {CONDITION_FILTERS.map(f => {
            const active = f.id === condition;
            return (
              <TouchableOpacity
                key={f.id}
                onPress={() => setCondition(f.id)}
                style={[styles.filterChip, active && styles.filterChipPrimary]}>
                <Text
                  style={[
                    styles.filterText,
                    active && styles.filterTextActive,
                  ]}>
                  {f.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Series / Model */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}>
          {SERIES_FILTERS.map(f => {
            const active = f.id === series;
            return (
              <TouchableOpacity
                key={f.id}
                onPress={() => setSeries(f.id)}
                style={[styles.filterChip, active && styles.filterChipActive]}>
                <Text
                  style={[
                    styles.filterText,
                    active && styles.filterTextActive,
                  ]}>
                  {f.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Price Range */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}>
          {PRICE_FILTERS.map(f => {
            const active = f.id === priceRange;
            return (
              <TouchableOpacity
                key={f.id}
                onPress={() => setPriceRange(f.id)}
                style={[styles.filterChip, active && styles.filterChipActive]}>
                <Text
                  style={[
                    styles.filterText,
                    active && styles.filterTextActive,
                  ]}>
                  {f.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Sort */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}>
          {SORT_OPTIONS.map(opt => {
            const active = opt.id === sortBy;
            return (
              <TouchableOpacity
                key={opt.id}
                onPress={() => setSortBy(opt.id)}
                style={[styles.sortChip, active && styles.sortChipActive]}>
                <Icon
                  name="sort"
                  size={12}
                  color={active ? COLORS.primary : COLORS.textSecondary}
                />
                <Text
                  style={[styles.sortText, active && styles.sortTextActive]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {filteredProducts.length === 0 ? (
        <View style={styles.emptyBox}>
          <Icon name="cellphone-off" size={46} color={COLORS.textMuted} />
          <Text style={styles.emptyTitle}>No matching iPhones</Text>
          <Text style={styles.emptySub}>
            Try resetting your condition, model, or price filters.
          </Text>
          <TouchableOpacity onPress={resetFilters} style={styles.emptyBtn}>
            <Text style={styles.emptyBtnText}>Clear All Filters</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredProducts}
          keyExtractor={item => item.id}
          numColumns={2}
          columnWrapperStyle={styles.columnWrapper}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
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
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  backBtn: {
    padding: 4,
  },
  title: {
    fontSize: 20,
    fontWeight: '900',
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  resetBtn: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  resetText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
  },
  filtersContainer: {
    backgroundColor: COLORS.surface,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
    gap: 8,
    marginBottom: SPACING.md,
  },
  filterRow: {
    paddingHorizontal: SPACING.lg,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterChipPrimary: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterChipActive: {
    backgroundColor: COLORS.secondary,
    borderColor: COLORS.secondary,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  sortChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.background,
  },
  sortChipActive: {
    backgroundColor: COLORS.primaryLight,
  },
  sortText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  sortTextActive: {
    color: COLORS.primary,
    fontWeight: '800',
  },
  emptyBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  emptyTitle: {
    fontSize: 17,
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
  emptyBtn: {
    marginTop: SPACING.md,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: RADIUS.full,
  },
  emptyBtnText: {
    color: COLORS.textOnPrimary,
    fontWeight: '800',
    fontSize: 13,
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
