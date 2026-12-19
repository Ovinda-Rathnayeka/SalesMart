import React, { useEffect, useState } from 'react';
import {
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
import { LiveAuctionItem } from '../types/store';

const formatCountdown = (sec: number) => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

const AuctionCard: React.FC<{
  item: LiveAuctionItem;
  elapsedTick: number;
  onBid: (id: string, amount: number) => void;
}> = ({ item, elapsedTick, onBid }) => {
  const [customBid, setCustomBid] = useState('');
  const remaining = Math.max(0, item.secondsRemaining - elapsedTick);

  const handleCustomBid = () => {
    const val = Number(customBid);
    if (val > item.currentBid) {
      onBid(item.id, val);
      setCustomBid('');
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <Image source={{ uri: item.image }} style={styles.img} resizeMode="cover" />
        <View style={styles.topInfo}>
          <View style={styles.badgesRow}>
            <View
              style={[
                styles.condPill,
                {
                  backgroundColor:
                    item.condition === 'brand_new'
                      ? COLORS.successLight
                      : COLORS.infoLight,
                },
              ]}>
              <Text
                style={{
                  fontSize: 10,
                  fontWeight: '800',
                  color:
                    item.condition === 'brand_new'
                      ? COLORS.success
                      : COLORS.info,
                }}>
                {item.condition === 'brand_new'
                  ? 'BRAND NEW'
                  : `USED • ${item.batteryHealth}% BH`}
              </Text>
            </View>
            <View style={styles.timerPill}>
              <Icon name="clock-fast" size={12} color={COLORS.flashRed} />
              <Text style={styles.timerText}>{formatCountdown(remaining)}</Text>
            </View>
          </View>

          <Text style={styles.title}>{item.title}</Text>
          <Text style={styles.meta}>
            {item.colorFinish} • IMEI {item.imeiMasked}
          </Text>
          <Text style={styles.seller}>
            Seller: {item.sellerName} • {item.watchers} watching
          </Text>
        </View>
      </View>

      {/* Current Highest Bid */}
      <View style={styles.bidStatsBar}>
        <View>
          <Text style={styles.bidStatLabel}>Current Highest Bid</Text>
          <Text style={styles.bidStatPrice}>${item.currentBid}</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={styles.bidStatLabel}>Total Bids</Text>
          <Text style={styles.bidCountVal}>{item.bidCount} bids</Text>
        </View>
      </View>

      {/* Live Bid Feed */}
      {item.bids.length > 0 && (
        <View style={styles.feedBox}>
          {item.bids.slice(0, 3).map((b, idx) => (
            <View key={b.id} style={styles.feedRow}>
              <Text
                style={[
                  styles.feedBidder,
                  b.isYou && { color: COLORS.primary, fontWeight: '900' },
                ]}>
                {idx === 0 ? '🔥 ' : ''}
                {b.bidder}
              </Text>
              <Text style={styles.feedAmount}>${b.amount}</Text>
              <Text style={styles.feedTime}>{b.timeAgo}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Quick Bid Buttons */}
      <View style={styles.quickRow}>
        {[10, 25, 50].map(inc => (
          <TouchableOpacity
            key={inc}
            activeOpacity={0.85}
            onPress={() => onBid(item.id, item.currentBid + inc)}
            style={styles.quickBtn}>
            <Text style={styles.quickBtnText}>+${inc}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Custom Bid */}
      <View style={styles.customRow}>
        <TextInput
          value={customBid}
          onChangeText={t => setCustomBid(t.replace(/[^0-9]/g, ''))}
          keyboardType="numeric"
          placeholder={`Min $${item.currentBid + 5}`}
          placeholderTextColor={COLORS.textMuted}
          style={styles.customInput}
        />
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={handleCustomBid}
          style={styles.placeBidBtn}>
          <Icon name="gavel" size={16} color={COLORS.textOnPrimary} />
          <Text style={styles.placeBidText}>Place Live Bid</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export const LiveBidScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { liveAuctions, placeBid } = useStore();
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setElapsed(prev => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.header,
          { paddingTop: Math.max(insets.top, 14) },
        ]}>
        <View style={styles.liveRow}>
          <View style={styles.liveBadge}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>LIVE NOW</Text>
          </View>
          <Text style={styles.sundayText}>SUNDAY NIGHT AUCTION</Text>
        </View>
        <Text style={styles.headerTitle}>Live iPhone Bidding</Text>
        <Text style={styles.headerSub}>
          Bid in real time on verified user-listed iPhones
        </Text>
      </View>

      <FlatList
        data={liveAuctions}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <AuctionCard
            item={item}
            elapsedTick={elapsed}
            onBid={placeBid}
          />
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.lg,
    borderBottomLeftRadius: RADIUS.xl,
    borderBottomRightRadius: RADIUS.xl,
  },
  liveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.flashRed,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.sm,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: RADIUS.full,
    backgroundColor: '#FFFFFF',
  },
  liveText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
  },
  sundayText: {
    color: COLORS.accent,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.textOnDark,
  },
  headerSub: {
    fontSize: 12,
    color: '#CBD5E1',
    marginTop: 2,
  },
  listContent: {
    padding: SPACING.lg,
    gap: SPACING.md,
    paddingBottom: 30,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    ...SHADOWS.card,
  },
  cardTop: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  img: {
    width: 92,
    height: 92,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.background,
  },
  topInfo: {
    flex: 1,
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  condPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  timerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFE4E6',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  timerText: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.flashRed,
  },
  title: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.textPrimary,
  },
  meta: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  seller: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
    marginTop: 3,
  },
  bidStatsBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginTop: SPACING.md,
  },
  bidStatLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  bidStatPrice: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.primary,
  },
  bidCountVal: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  feedBox: {
    marginTop: SPACING.sm,
    backgroundColor: '#F8FAFC',
    borderRadius: RADIUS.sm,
    padding: SPACING.sm,
    gap: 4,
  },
  feedRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  feedBidder: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  feedAmount: {
    fontSize: 12,
    fontWeight: '900',
    color: COLORS.success,
    marginRight: 12,
  },
  feedTime: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  quickRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  quickBtn: {
    flex: 1,
    backgroundColor: COLORS.primaryLight,
    borderWidth: 1,
    borderColor: COLORS.primary,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
  },
  quickBtnText: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.primary,
  },
  customRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.sm,
  },
  customInput: {
    flex: 1,
    height: 42,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
  placeBidBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    borderRadius: RADIUS.md,
    justifyContent: 'center',
  },
  placeBidText: {
    color: COLORS.textOnPrimary,
    fontSize: 13,
    fontWeight: '900',
  },
});

