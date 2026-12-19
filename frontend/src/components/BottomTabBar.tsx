import React, { memo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { useStore } from '../state/StoreContext';
import { COLORS, RADIUS, SHADOWS } from '../theme/tokens';

export type TabKey = 'home' | 'explore' | 'live_bid' | 'requests' | 'messages';

interface BottomTabBarProps {
  activeTab: TabKey;
  onChangeTab: (tab: TabKey) => void;
  onPressSell: () => void;
}

type IconName = React.ComponentProps<typeof Icon>['name'];

const LEFT_TABS: { key: TabKey; label: string; icon: IconName; activeIcon: IconName }[] = [
  { key: 'home', label: 'Home', icon: 'home-outline', activeIcon: 'home' },
  {
    key: 'explore',
    label: 'Explore',
    icon: 'compass-outline',
    activeIcon: 'compass',
  },
  {
    key: 'live_bid',
    label: 'Live Bid',
    icon: 'gavel',
    activeIcon: 'gavel',
  },
];

const RIGHT_TABS: { key: TabKey; label: string; icon: IconName; activeIcon: IconName }[] = [
  {
    key: 'requests',
    label: 'Requests',
    icon: 'bullhorn-outline',
    activeIcon: 'bullhorn',
  },
  {
    key: 'messages',
    label: 'Chats',
    icon: 'message-text-outline',
    activeIcon: 'message-text',
  },
];

export const BottomTabBar: React.FC<BottomTabBarProps> = memo(
  ({ activeTab, onChangeTab, onPressSell }) => {
    const insets = useSafeAreaInsets();
    const { buyerRequests, conversations, liveAuctions } = useStore();

    const renderTab = (tab: {
      key: TabKey;
      label: string;
      icon: IconName;
      activeIcon: IconName;
    }) => {
      const isActive = activeTab === tab.key;
      const badgeCount =
        tab.key === 'requests'
          ? buyerRequests.length
          : tab.key === 'messages'
          ? conversations.length
          : 0;
      const isLive = tab.key === 'live_bid' && liveAuctions.length > 0;

      return (
        <TouchableOpacity
          key={tab.key}
          activeOpacity={0.8}
          onPress={() => onChangeTab(tab.key)}
          style={styles.tabBtn}>
          <View style={[styles.iconWrap, isActive && styles.iconWrapActive]}>
            <Icon
              name={isActive ? tab.activeIcon : tab.icon}
              size={22}
              color={
                isActive
                  ? COLORS.primary
                  : tab.key === 'live_bid'
                  ? COLORS.flashRed
                  : COLORS.textSecondary
              }
            />
            {badgeCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {badgeCount > 99 ? '99+' : badgeCount}
                </Text>
              </View>
            )}
            {isLive && <View style={styles.liveDot} />}
          </View>
          <Text
            style={[
              styles.label,
              isActive && styles.labelActive,
              !isActive && tab.key === 'live_bid' && { color: COLORS.flashRed },
            ]}>
            {tab.label}
          </Text>
        </TouchableOpacity>
      );
    };

    return (
      <View
        style={[
          styles.container,
          { paddingBottom: Math.max(insets.bottom, 8) },
        ]}>
        {LEFT_TABS.map(renderTab)}

        {/* Center Plus (+) Sell iPhone Button */}
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={onPressSell}
          style={styles.centerSlot}>
          <View style={styles.plusBtn}>
            <Icon name="plus" size={28} color={COLORS.textOnPrimary} />
          </View>
          <Text style={styles.sellLabel}>Sell</Text>
        </TouchableOpacity>

        {RIGHT_TABS.map(renderTab)}
      </View>
    );
  },
);

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 6,
    ...SHADOWS.elevated,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 2,
  },
  iconWrap: {
    position: 'relative',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  iconWrapActive: {
    backgroundColor: COLORS.primaryLight,
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: 2,
    minWidth: 16,
    height: 16,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.flashRed,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    color: COLORS.textOnPrimary,
    fontSize: 9,
    fontWeight: '900',
  },
  liveDot: {
    position: 'absolute',
    top: 3,
    right: 6,
    width: 7,
    height: 7,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.flashRed,
  },
  label: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  labelActive: {
    color: COLORS.primary,
    fontWeight: '800',
  },
  centerSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -22,
  },
  plusBtn: {
    width: 52,
    height: 52,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: COLORS.surface,
    ...SHADOWS.elevated,
  },
  sellLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primary,
    marginTop: 2,
  },
});
