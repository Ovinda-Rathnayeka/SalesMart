import React, { useMemo, useState } from 'react';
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
import { useStore } from '../state/StoreContext';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme/tokens';
import { AdStatus } from '../types/store';

interface MyAdsScreenProps {
  initialStatus?: AdStatus;
  onBack: () => void;
}

const STATUS_TABS: { id: AdStatus; label: string }[] = [
  { id: 'active', label: 'My Ads' },
  { id: 'deactive', label: 'Deactive Ads' },
  { id: 'deleted', label: 'Deleted Ads' },
];

export const MyAdsScreen: React.FC<MyAdsScreenProps> = ({
  initialStatus = 'active',
  onBack,
}) => {
  const insets = useSafeAreaInsets();
  const { userAds, updateAdStatus } = useStore();
  const [status, setStatus] = useState<AdStatus>(initialStatus);

  const filteredAds = useMemo(
    () => userAds.filter(ad => ad.status === status),
    [userAds, status],
  );

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.header,
          { paddingTop: Math.max(insets.top, 12) },
        ]}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={onBack} style={styles.backBtn}>
            <Icon name="arrow-left" size={22} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <View>
            <Text style={styles.title}>Manage Ads</Text>
            <Text style={styles.subtitle}>
              {filteredAds.length}{' '}
              {status === 'active'
                ? 'active ads'
                : status === 'deactive'
                ? 'deactive ads'
                : 'deleted ads'}
            </Text>
          </View>
        </View>

        <View style={styles.tabsRow}>
          {STATUS_TABS.map(tab => {
            const active = tab.id === status;
            const count = userAds.filter(a => a.status === tab.id).length;
            return (
              <TouchableOpacity
                key={tab.id}
                onPress={() => setStatus(tab.id)}
                style={[styles.tabPill, active && styles.tabPillActive]}>
                <Text
                  style={[styles.tabText, active && styles.tabTextActive]}>
                  {tab.label} ({count})
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {filteredAds.length === 0 ? (
        <View style={styles.emptyBox}>
          <Icon name="tag-off-outline" size={48} color={COLORS.textMuted} />
          <Text style={styles.emptyTitle}>No ads here</Text>
          <Text style={styles.emptySub}>
            Use the + Sell button to post a new iPhone ad.
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredAds}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <View style={styles.adCard}>
              <Image source={{ uri: item.image }} style={styles.thumb} />
              <View style={styles.info}>
                <Text numberOfLines={1} style={styles.adTitle}>
                  {item.title}
                </Text>
                <Text style={styles.meta}>
                  {item.colorFinish} • IMEI {item.imeiMasked}
                </Text>
                <View style={styles.priceRow}>
                  <Text style={styles.price}>${item.price}</Text>
                  <Text style={styles.posted}>{item.postedAt}</Text>
                </View>

                <View style={styles.actionsRow}>
                  {item.status === 'active' && (
                    <>
                      <TouchableOpacity
                        onPress={() => updateAdStatus(item.id, 'deactive')}
                        style={styles.deactiveBtn}>
                        <Text style={styles.deactiveText}>Deactivate</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => updateAdStatus(item.id, 'deleted')}
                        style={styles.deleteBtn}>
                        <Text style={styles.deleteText}>Delete</Text>
                      </TouchableOpacity>
                    </>
                  )}
                  {item.status === 'deactive' && (
                    <>
                      <TouchableOpacity
                        onPress={() => updateAdStatus(item.id, 'active')}
                        style={styles.activateBtn}>
                        <Text style={styles.activateText}>Activate</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => updateAdStatus(item.id, 'deleted')}
                        style={styles.deleteBtn}>
                        <Text style={styles.deleteText}>Delete</Text>
                      </TouchableOpacity>
                    </>
                  )}
                  {item.status === 'deleted' && (
                    <TouchableOpacity
                      onPress={() => updateAdStatus(item.id, 'active')}
                      style={styles.activateBtn}>
                      <Text style={styles.activateText}>Restore Ad</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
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
  },
  tabsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: SPACING.md,
  },
  tabPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.background,
    alignItems: 'center',
  },
  tabPillActive: {
    backgroundColor: COLORS.primary,
  },
  tabText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  tabTextActive: {
    color: COLORS.textOnPrimary,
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
    marginTop: 4,
  },
  listContent: {
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  adCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    gap: SPACING.md,
    ...SHADOWS.card,
  },
  thumb: {
    width: 86,
    height: 96,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.background,
  },
  info: {
    flex: 1,
  },
  adTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  meta: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  price: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.primary,
  },
  posted: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  deactiveBtn: {
    flex: 1,
    backgroundColor: '#FFFBEB',
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
  },
  deactiveText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#D97706',
  },
  activateBtn: {
    flex: 1,
    backgroundColor: COLORS.successLight,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
  },
  activateText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.success,
  },
  deleteBtn: {
    flex: 1,
    backgroundColor: '#FFF1F2',
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
  },
  deleteText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.flashRed,
  },
});

