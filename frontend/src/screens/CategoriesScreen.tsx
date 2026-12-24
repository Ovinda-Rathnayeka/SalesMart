import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { ProductCard } from '../components/ProductCard';
import { api } from '../services/api';
import { useStore } from '../state/StoreContext';
import { COLORS, RADIUS, SPACING } from '../theme/tokens';
import { Product } from '../types/store';

type SortOption = 'latest' | 'popular' | 'price_asc' | 'price_desc' | 'rating';
type ConditionFilter = 'all' | 'brand_new' | 'second_hand';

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
  const [selectedBrand, setSelectedBrand] = useState<string>('');
  const [selectedModel, setSelectedModel] = useState<string>('');
  const [cityQuery, setCityQuery] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [sortBy, setSortBy] = useState<SortOption>('latest');

  const [brandModalOpen, setBrandModalOpen] = useState(false);
  const [brandSearch, setBrandSearch] = useState('');
  const [brandOptions, setBrandOptions] = useState<string[]>([]);

  const [modelModalOpen, setModelModalOpen] = useState(false);
  const [modelSearch, setModelSearch] = useState('');
  const [modelOptions, setModelOptions] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    api
      .getPhoneBrands(brandSearch.trim() || undefined)
      .then(res => {
        if (active && res.brands) {
          setBrandOptions(res.brands.map(b => b.name));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [brandSearch]);

  useEffect(() => {
    let active = true;
    api
      .getPhoneModels(selectedBrand, modelSearch.trim(), 80)
      .then(res => {
        if (active && res.models) {
          setModelOptions(res.models.map(m => m.name));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [selectedBrand, modelSearch]);

  const hasFilters =
    condition !== 'all' ||
    Boolean(selectedBrand) ||
    Boolean(selectedModel) ||
    Boolean(cityQuery.trim()) ||
    Boolean(searchQuery.trim()) ||
    Boolean(minPrice.trim()) ||
    Boolean(maxPrice.trim());

  const resetFilters = () => {
    setCondition('all');
    setSelectedBrand('');
    setSelectedModel('');
    setCityQuery('');
    setSearchQuery('');
    setMinPrice('');
    setMaxPrice('');
    setSortBy('latest');
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const cityQ = cityQuery.trim().toLowerCase();
    const minP = Number(minPrice.replace(/\D/g, '')) || 0;
    const maxP = Number(maxPrice.replace(/\D/g, '')) || 0;

    const base = products.filter(p => {
      if (condition !== 'all' && p.condition !== condition) {
        return false;
      }
      if (
        selectedBrand &&
        p.brand.toLowerCase() !== selectedBrand.toLowerCase()
      ) {
        return false;
      }
      if (selectedModel) {
        const titleLower = p.title.toLowerCase();
        const modelLower = selectedModel.toLowerCase();
        if (!titleLower.includes(modelLower)) {
          return false;
        }
      }
      if (cityQ) {
        const sellerCity = (p.sellerCity || '').toLowerCase();
        if (!sellerCity.includes(cityQ)) {
          return false;
        }
      }
      if (q) {
        const tokens = q.split(/\s+/).filter(Boolean);
        const haystack =
          `${p.brand} ${p.title} ${p.storage} ${p.colorFinish} ${p.sellerCity || ''}`.toLowerCase();
        if (!tokens.every(t => haystack.includes(t))) {
          return false;
        }
      }
      if (minP > 0 && p.price < minP) {
        return false;
      }
      if (maxP > 0 && p.price > maxP) {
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
  }, [products, condition, selectedBrand, selectedModel, cityQuery, searchQuery, minPrice, maxPrice, sortBy]);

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

        {/* Accurate Search + City Filter */}
        <View style={styles.searchRow}>
          <View style={[styles.searchInputWrap, { flex: 1.3 }]}>
            <Icon name="magnify" size={16} color={COLORS.primary} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search exact model, storage..."
              placeholderTextColor={COLORS.textMuted}
              style={styles.searchInput}
            />
          </View>
          <View style={[styles.searchInputWrap, { flex: 1 }]}>
            <Icon name="map-marker-outline" size={16} color={COLORS.primary} />
            <TextInput
              value={cityQuery}
              onChangeText={setCityQuery}
              placeholder="City (e.g. Colombo)"
              placeholderTextColor={COLORS.textMuted}
              style={styles.searchInput}
            />
          </View>
        </View>

        {/* DB Brand & Model Dropdowns */}
        <View style={styles.dropdownRow}>
          <TouchableOpacity
            onPress={() => setBrandModalOpen(true)}
            style={[
              styles.dropdownBtn,
              Boolean(selectedBrand) && styles.dropdownBtnActive,
            ]}>
            <Text
              numberOfLines={1}
              style={[
                styles.dropdownBtnText,
                Boolean(selectedBrand) && styles.dropdownBtnTextActive,
              ]}>
              {selectedBrand || 'All Brands'}
            </Text>
            <Icon
              name="chevron-down"
              size={16}
              color={selectedBrand ? COLORS.primary : COLORS.textSecondary}
            />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setModelModalOpen(true)}
            style={[
              styles.dropdownBtn,
              Boolean(selectedModel) && styles.dropdownBtnActive,
            ]}>
            <Text
              numberOfLines={1}
              style={[
                styles.dropdownBtnText,
                Boolean(selectedModel) && styles.dropdownBtnTextActive,
              ]}>
              {selectedModel || 'All Models'}
            </Text>
            <Icon
              name="chevron-down"
              size={16}
              color={selectedModel ? COLORS.primary : COLORS.textSecondary}
            />
          </TouchableOpacity>
        </View>

        {/* Price Search (Min / Max Rs.) */}
        <View style={styles.searchRow}>
          <View style={[styles.searchInputWrap, { flex: 1 }]}>
            <Text style={{ fontSize: 11, fontWeight: '800', color: COLORS.primary }}>Rs.</Text>
            <TextInput
              value={minPrice}
              onChangeText={t => setMinPrice(t.replace(/\D/g, ''))}
              keyboardType="numeric"
              placeholder="Min Price"
              placeholderTextColor={COLORS.textMuted}
              style={styles.searchInput}
            />
          </View>
          <View style={[styles.searchInputWrap, { flex: 1 }]}>
            <Text style={{ fontSize: 11, fontWeight: '800', color: COLORS.primary }}>Rs.</Text>
            <TextInput
              value={maxPrice}
              onChangeText={t => setMaxPrice(t.replace(/\D/g, ''))}
              keyboardType="numeric"
              placeholder="Max Price"
              placeholderTextColor={COLORS.textMuted}
              style={styles.searchInput}
            />
          </View>
        </View>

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
          numColumns={3}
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

      {/* Brand Picker Modal */}
      <Modal
        visible={brandModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setBrandModalOpen(false)}>
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setBrandModalOpen(false)}
          style={styles.modalOverlay}>
          <View
            style={styles.modalSheet}
            onStartShouldSetResponder={() => true}>
            <Text style={styles.modalTitle}>Select Brand</Text>
            <TextInput
              value={brandSearch}
              onChangeText={setBrandSearch}
              placeholder="Search brand..."
              placeholderTextColor={COLORS.textMuted}
              style={styles.modalSearch}
            />
            <FlatList
              data={['', ...brandOptions]}
              keyExtractor={item => item || '__all__'}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => {
                    setSelectedBrand(item);
                    setSelectedModel('');
                    setModelSearch('');
                    setBrandModalOpen(false);
                  }}
                  style={styles.modalItem}>
                  <Text
                    style={[
                      styles.modalItemText,
                      selectedBrand === item && {
                        color: COLORS.primary,
                        fontWeight: '900',
                      },
                    ]}>
                    {item || 'All Brands'}
                  </Text>
                  {selectedBrand === item && (
                    <Icon name="check" size={18} color={COLORS.primary} />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Model Picker Modal */}
      <Modal
        visible={modelModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setModelModalOpen(false)}>
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setModelModalOpen(false)}
          style={styles.modalOverlay}>
          <View
            style={styles.modalSheet}
            onStartShouldSetResponder={() => true}>
            <Text style={styles.modalTitle}>
              Select {selectedBrand || 'Phone'} Model
            </Text>
            <TextInput
              value={modelSearch}
              onChangeText={setModelSearch}
              placeholder={`Search ${selectedBrand || 'phone'} model...`}
              placeholderTextColor={COLORS.textMuted}
              style={styles.modalSearch}
            />
            <FlatList
              data={['', ...modelOptions]}
              keyExtractor={item => item || '__all_models__'}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => {
                    setSelectedModel(item);
                    setModelModalOpen(false);
                  }}
                  style={styles.modalItem}>
                  <Text
                    style={[
                      styles.modalItemText,
                      selectedModel === item && {
                        color: COLORS.primary,
                        fontWeight: '900',
                      },
                    ]}>
                    {item || 'All Models'}
                  </Text>
                  {selectedModel === item && (
                    <Icon name="check" size={18} color={COLORS.primary} />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>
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
  searchRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.sm,
  },
  searchInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 6,
  },
  searchInput: {
    flex: 1,
    fontSize: 12,
    color: COLORS.textPrimary,
    padding: 0,
  },
  dropdownRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.sm,
  },
  dropdownBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
  },
  dropdownBtnActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  dropdownBtnText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  dropdownBtnTextActive: {
    color: COLORS.primary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  modalSheet: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    maxHeight: '72%',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  modalSearch: {
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    fontSize: 13,
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  modalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  modalItemText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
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
