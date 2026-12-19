import React, { useMemo } from 'react';
import {
  Image,
  ScrollView,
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

type IconName = React.ComponentProps<typeof Icon>['name'];

interface AccountScreenProps {
  onOpenAds: (status: AdStatus) => void;
}

const MENU_ITEMS: { label: string; icon: IconName; value: string }[] = [
  { label: 'Warranty Vault', icon: 'shield-check-outline', value: '2 devices' },
  { label: 'Payment Methods', icon: 'wallet-outline', value: 'Visa ••42' },
  { label: '24/7 Tech Support', icon: 'headset', value: 'Online' },
];

export const AccountScreen: React.FC<AccountScreenProps> = ({ onOpenAds }) => {
  const insets = useSafeAreaInsets();
  const { userAds, showToast } = useStore();

  const counts = useMemo(
    () => ({
      active: userAds.filter(a => a.status === 'active').length,
      deactive: userAds.filter(a => a.status === 'deactive').length,
      deleted: userAds.filter(a => a.status === 'deleted').length,
    }),
    [userAds],
  );

  const AD_BOXES: {
    status: AdStatus;
    label: string;
    count: number;
    icon: IconName;
    color: string;
    bgColor: string;
  }[] = [
    {
      status: 'active',
      label: 'My Ads',
      count: counts.active,
      icon: 'tag-check-outline',
      color: COLORS.primary,
      bgColor: COLORS.primaryLight,
    },
    {
      status: 'deactive',
      label: 'Deactive Ads',
      count: counts.deactive,
      icon: 'pause-circle-outline',
      color: '#D97706',
      bgColor: '#FFFBEB',
    },
    {
      status: 'deleted',
      label: 'Deleted Ads',
      count: counts.deleted,
      icon: 'trash-can-outline',
      color: COLORS.flashRed,
      bgColor: '#FFF1F2',
    },
  ];

  return (
    <ScrollView
      style={styles.container}
      showsVerticalScrollIndicator={false}>
      <View
        style={[
          styles.hero,
          { paddingTop: Math.max(insets.top, 16) },
        ]}>
        <View style={styles.profileRow}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>DM</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.name}>Tech Member</Text>
            <View style={styles.tierPill}>
              <Icon name="crown" size={13} color={COLORS.accent} />
              <Text style={styles.tierText}>SalesMart VIP</Text>
            </View>
          </View>
        </View>
      </View>

      {/* 3 Ad Status Boxes */}
      <View style={styles.adsRow}>
        {AD_BOXES.map(box => (
          <TouchableOpacity
            key={box.status}
            activeOpacity={0.88}
            onPress={() => onOpenAds(box.status)}
            style={styles.adBox}>
            <View
              style={[styles.adIconWrap, { backgroundColor: box.bgColor }]}>
              <Icon name={box.icon} size={22} color={box.color} />
            </View>
            <Text style={[styles.adCount, { color: box.color }]}>
              {box.count}
            </Text>
            <Text style={styles.adLabel}>{box.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.card}>
        {MENU_ITEMS.map((item, idx) => (
          <TouchableOpacity
            key={item.label}
            onPress={() => showToast(`${item.label} (Frontend preview)`)}
            style={[
              styles.menuRow,
              idx === MENU_ITEMS.length - 1 && styles.menuRowLast,
            ]}>
            <View style={styles.menuLeft}>
              <Icon name={item.icon} size={21} color={COLORS.secondary} />
              <Text style={styles.menuLabel}>{item.label}</Text>
            </View>
            <View style={styles.menuRight}>
              <Text style={styles.menuValue}>{item.value}</Text>
              <Icon name="chevron-right" size={18} color={COLORS.textMuted} />
            </View>
          </TouchableOpacity>
        ))}
      </View>
      <View style={styles.brandFooter}>
        <Image
          source={require('../../assets/icon.png')}
          style={styles.footerLogo}
          resizeMode="cover"
        />
        <Text style={styles.footerBrand}>SalesMart</Text>
        <Text style={styles.footerPowered}>Powered by Team Infinix</Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  hero: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xl,
    borderBottomLeftRadius: RADIUS.xl,
    borderBottomRightRadius: RADIUS.xl,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: COLORS.textOnPrimary,
    fontSize: 20,
    fontWeight: '900',
  },
  profileInfo: {
    flex: 1,
  },
  name: {
    fontSize: 20,
    fontWeight: '900',
    color: COLORS.textOnDark,
  },
  tierPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
    marginTop: 4,
  },
  tierText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.accent,
  },
  adsRow: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
    marginTop: SPACING.md,
    gap: SPACING.sm,
  },
  adBox: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.sm,
    alignItems: 'center',
    ...SHADOWS.card,
  },
  adIconWrap: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  adCount: {
    fontSize: 22,
    fontWeight: '900',
  },
  adLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginTop: 2,
    textAlign: 'center',
  },
  card: {
    backgroundColor: COLORS.surface,
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.md,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    ...SHADOWS.card,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  menuRowLast: {
    borderBottomWidth: 0,
  },
  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  menuLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  menuRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  menuValue: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  brandFooter: {
    alignItems: 'center',
    paddingVertical: SPACING.xl,
    gap: 4,
  },
  footerLogo: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.md,
    marginBottom: 4,
  },
  footerBrand: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.textPrimary,
  },
  footerPowered: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
  },
});
