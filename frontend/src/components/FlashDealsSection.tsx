import React, { memo, useEffect, useState } from 'react';
import {
  FlatList,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme/tokens';
import { Product } from '../types/store';

interface FlashDealsSectionProps {
  deals: Product[];
  onPressProduct: (product: Product) => void;
}

const formatTime = (totalSeconds: number) => {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  return {
    hrs: String(hrs).padStart(2, '0'),
    mins: String(mins).padStart(2, '0'),
    secs: String(secs).padStart(2, '0'),
  };
};

export const FlashDealsSection: React.FC<FlashDealsSectionProps> = memo(
  ({ deals, onPressProduct }) => {
    const [secondsLeft, setSecondsLeft] = useState(5 * 3600 + 42 * 60 + 18);

    useEffect(() => {
      const timer = setInterval(() => {
        setSecondsLeft(prev => (prev > 0 ? prev - 1 : 5 * 3600));
      }, 1000);
      return () => clearInterval(timer);
    }, []);

    const { hrs, mins, secs } = formatTime(secondsLeft);

    return (
      <View style={styles.section}>
        <View style={styles.header}>
          <View style={styles.titleRow}>
            <Icon name="lightning-bolt" size={20} color={COLORS.flashRed} />
            <Text style={styles.heading}>Flash Deals</Text>
          </View>
          <View style={styles.timerRow}>
            <Text style={styles.endsIn}>Ends in</Text>
            <View style={styles.timeBox}>
              <Text style={styles.timeText}>{hrs}</Text>
            </View>
            <Text style={styles.colon}>:</Text>
            <View style={styles.timeBox}>
              <Text style={styles.timeText}>{mins}</Text>
            </View>
            <Text style={styles.colon}>:</Text>
            <View style={styles.timeBox}>
              <Text style={styles.timeText}>{secs}</Text>
            </View>
          </View>
        </View>

        <FlatList
          data={deals}
          keyExtractor={item => item.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => {
            const discount = Math.round(
              ((item.originalPrice - item.price) / item.originalPrice) * 100,
            );
            const stockPct =
              item.stockLeft && item.totalStock
                ? Math.max(12, Math.round((item.stockLeft / item.totalStock) * 100))
                : 35;

            return (
              <TouchableOpacity
                activeOpacity={0.9}
                onPress={() => onPressProduct(item)}
                style={styles.dealCard}>
                <View style={styles.imgBox}>
                  <Image
                    source={{ uri: item.image }}
                    style={styles.img}
                    resizeMode="cover"
                  />
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>-{discount}%</Text>
                  </View>
                </View>
                <View style={styles.info}>
                  <Text numberOfLines={1} style={styles.title}>
                    {item.title}
                  </Text>
                  <View style={styles.prices}>
                    <Text style={styles.price}>${item.price}</Text>
                    <Text style={styles.orig}>${item.originalPrice}</Text>
                  </View>
                  <View style={styles.stockTrack}>
                    <View
                      style={[styles.stockFill, { width: `${stockPct}%` }]}
                    />
                  </View>
                  <Text style={styles.stockLabel}>
                    {item.stockLeft ?? 6} left!
                  </Text>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      </View>
    );
  },
);

const styles = StyleSheet.create({
  section: {
    marginTop: SPACING.xs,
    marginBottom: SPACING.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  heading: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.textPrimary,
  },
  timerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  endsIn: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
    marginRight: 2,
  },
  timeBox: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
  },
  timeText: {
    color: COLORS.textOnDark,
    fontSize: 11,
    fontWeight: '800',
  },
  colon: {
    fontWeight: '900',
    color: COLORS.secondary,
  },
  listContent: {
    paddingHorizontal: SPACING.lg,
    gap: SPACING.md,
  },
  dealCard: {
    width: 146,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.card,
  },
  imgBox: {
    height: 112,
    backgroundColor: COLORS.background,
    position: 'relative',
  },
  img: {
    width: '100%',
    height: '100%',
  },
  badge: {
    position: 'absolute',
    top: 6,
    left: 6,
    backgroundColor: COLORS.flashRed,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeText: {
    color: COLORS.textOnPrimary,
    fontSize: 10,
    fontWeight: '900',
  },
  info: {
    padding: SPACING.sm,
  },
  title: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  prices: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginTop: 4,
  },
  price: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.flashRed,
  },
  orig: {
    fontSize: 11,
    color: COLORS.textMuted,
    textDecorationLine: 'line-through',
  },
  stockTrack: {
    height: 5,
    backgroundColor: '#FFE4E6',
    borderRadius: RADIUS.full,
    marginTop: 6,
    overflow: 'hidden',
  },
  stockFill: {
    height: '100%',
    backgroundColor: COLORS.flashRed,
    borderRadius: RADIUS.full,
  },
  stockLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.flashRed,
    marginTop: 3,
  },
});

