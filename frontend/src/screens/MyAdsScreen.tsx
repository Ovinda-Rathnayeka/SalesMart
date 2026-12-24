import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { useStore } from '../state/StoreContext';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme/tokens';
import { AdStatus, UserAd } from '../types/store';

interface MyAdsScreenProps {
  initialStatus?: AdStatus;
  onBack: () => void;
  onEditAd?: (ad: UserAd) => void;
}

const STATUS_TABS: { id: AdStatus; label: string }[] = [
  { id: 'active', label: 'Live Ads' },
  { id: 'pending', label: 'Pending' },
  { id: 'deactive', label: 'Deactive' },
];

const DEACTIVATE_REASONS = [
  'Deactivate Temporarily',
  'Sold in This App',
  'Sold Elsewhere',
];

export const MyAdsScreen: React.FC<MyAdsScreenProps> = ({
  initialStatus = 'active',
  onBack,
  onEditAd,
}) => {
  const insets = useSafeAreaInsets();
  const { userAds, updateAdStatus } = useStore();
  const [status, setStatus] = useState<AdStatus>(initialStatus);
  const [deactivateTarget, setDeactivateTarget] = useState<UserAd | null>(null);

  const filteredAds = useMemo(
    () =>
      userAds.filter(ad =>
        status === 'deactive'
          ? ad.status === 'deactive' || ad.status === 'rejected'
          : ad.status === status,
      ),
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
                ? 'live ads'
                : status === 'pending'
                ? 'pending approval'
                : 'deactive ads'}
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
                  <Text style={styles.price}>
                    Rs. {Number(item.price || 0).toLocaleString()}
                  </Text>
                  <Text style={styles.posted}>{item.postedAt}</Text>
                </View>

                <View style={styles.actionsRow}>
                  {(item.status === 'active' || item.status === 'pending') && (
                    <>
                      <TouchableOpacity
                        onPress={() => onEditAd && onEditAd(item)}
                        style={styles.activateBtn}>
                        <Text style={styles.activateText}>Edit</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => setDeactivateTarget(item)}
                        style={styles.deactiveBtn}>
                        <Text style={styles.deactiveText}>Deactivate</Text>
                      </TouchableOpacity>
                    </>
                  )}
                  {(item.status === 'deactive' || item.status === 'rejected') && (
                    <>
                      <TouchableOpacity
                        onPress={() => onEditAd && onEditAd(item)}
                        style={styles.activateBtn}>
                        <Text style={styles.activateText}>Publish</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => updateAdStatus(item.id, 'deleted')}
                        style={styles.deleteBtn}>
                        <Text style={styles.deleteText}>Delete</Text>
                      </TouchableOpacity>
                    </>
                  )}
                </View>
                {item.expiresAt && (
                  <Text style={{ fontSize: 10, color: COLORS.textMuted, marginTop: 4 }}>
                    Auto-deactivates: {new Date(item.expiresAt).toLocaleDateString()}
                  </Text>
                )}
                {item.deactiveReason && (
                  <Text style={{ fontSize: 10, color: '#D97706', fontWeight: '700', marginTop: 2 }}>
                    Reason: {item.deactiveReason}
                  </Text>
                )}
              </View>
            </View>
          )}
        />
      )}

      <Modal
        visible={deactivateTarget !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setDeactivateTarget(null)}>
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setDeactivateTarget(null)}
          style={{
            flex: 1,
            backgroundColor: 'rgba(15, 23, 42, 0.5)',
            justifyContent: 'center',
            padding: SPACING.lg,
          }}>
          <View
            style={{
              backgroundColor: COLORS.surface,
              borderRadius: RADIUS.lg,
              padding: SPACING.lg,
              gap: 8,
            }}>
            <Text style={{ fontSize: 16, fontWeight: '900', color: COLORS.textPrimary }}>
              Deactivate Ad
            </Text>
            <Text style={{ fontSize: 12, color: COLORS.textSecondary, marginBottom: 4 }}>
              Select a reason for {deactivateTarget?.title}:
            </Text>
            {DEACTIVATE_REASONS.map(reason => (
              <TouchableOpacity
                key={reason}
                onPress={() => {
                  if (deactivateTarget) {
                    updateAdStatus(deactivateTarget.id, 'deactive', reason);
                  }
                  setDeactivateTarget(null);
                }}
                style={{
                  paddingVertical: 12,
                  paddingHorizontal: SPACING.md,
                  borderRadius: RADIUS.md,
                  backgroundColor: COLORS.background,
                  borderWidth: 1,
                  borderColor: COLORS.border,
                }}>
                <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.textPrimary }}>
                  {reason}
                </Text>
              </TouchableOpacity>
            ))}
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

