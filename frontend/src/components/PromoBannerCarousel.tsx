import React, { memo, useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme/tokens';
import { BannerSlide, CategoryId } from '../types/store';

const PROMO_BANNERS: BannerSlide[] = [
  {
    id: 'b1',
    tag: 'SALESMART SRI LANKA',
    title: 'Buy & Sell Phones',
    subtitle: 'ඔබේ දුරකථනය විශ්වාසයෙන් විකුණන්න හෝ මිලදී ගන්න',
    cta: 'Explore Phones',
    bgColor: '#0F172A',
    accentColor: '#16A34A',
    image:
      'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=600&q=80',
    targetCategory: 'all',
  },
  {
    id: 'b2',
    tag: 'BRAND NEW & USED',
    title: 'Best Deals Near You',
    subtitle: 'ලංකාවේ ඕනෑම නගරයකින් හොඳම මිලට Smartphones',
    cta: 'Browse Deals',
    bgColor: '#14532D',
    accentColor: '#22C55E',
    image:
      'https://images.unsplash.com/photo-1603891128711-11b4b03bb138?auto=format&fit=crop&w=600&q=80',
    targetCategory: 'brand_new',
  },
  {
    id: 'b3',
    tag: 'POST YOUR AD FREE',
    title: 'Sell in 60 Seconds',
    subtitle: 'තත්පර 60න් ඔබේ දුරකථන දැන්වීම නොමිලේ පළ කරන්න',
    cta: 'View Listings',
    bgColor: '#1E293B',
    accentColor: '#10B981',
    image:
      'https://images.unsplash.com/photo-1695048133142-1a20484d2569?auto=format&fit=crop&w=600&q=80',
    targetCategory: 'second_hand',
  },
];

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = SCREEN_WIDTH - SPACING.lg * 2;

interface PromoBannerCarouselProps {
  onSelectCategory: (category: CategoryId) => void;
}

export const PromoBannerCarousel: React.FC<PromoBannerCarouselProps> = memo(
  ({ onSelectCategory }) => {
    const [activeIndex, setActiveIndex] = useState(0);
    const listRef = useRef<FlatList<BannerSlide>>(null);

    const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offsetX = e.nativeEvent.contentOffset.x;
      const idx = Math.round(offsetX / (CARD_WIDTH + SPACING.md));
      if (idx !== activeIndex && idx >= 0 && idx < PROMO_BANNERS.length) {
        setActiveIndex(idx);
      }
    };

    return (
      <View style={styles.wrapper}>
        <FlatList
          ref={listRef}
          data={PROMO_BANNERS}
          keyExtractor={item => item.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={CARD_WIDTH + SPACING.md}
          decelerationRate="fast"
          contentContainerStyle={styles.listContent}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          renderItem={({ item }) => (
            <TouchableOpacity
              activeOpacity={0.92}
              onPress={() => onSelectCategory(item.targetCategory)}
              style={[styles.banner, { backgroundColor: item.bgColor }]}>
              <View style={styles.leftContent}>
                <View
                  style={[
                    styles.tagPill,
                    { backgroundColor: item.accentColor },
                  ]}>
                  <Text style={styles.tagText}>{item.tag}</Text>
                </View>
                <Text style={styles.title}>{item.title}</Text>
                <Text numberOfLines={2} style={styles.subtitle}>
                  {item.subtitle}
                </Text>
                <View style={styles.ctaBtn}>
                  <Text style={styles.ctaText}>{item.cta} →</Text>
                </View>
              </View>
              <Image
                source={{ uri: item.image }}
                style={styles.bannerImage}
                resizeMode="cover"
              />
            </TouchableOpacity>
          )}
        />

        <View style={styles.dotsRow}>
          {PROMO_BANNERS.map((b, i) => (
            <View
              key={b.id}
              style={[
                styles.dot,
                i === activeIndex ? styles.dotActive : styles.dotInactive,
              ]}
            />
          ))}
        </View>
      </View>
    );
  },
);

const styles = StyleSheet.create({
  wrapper: {
    marginTop: SPACING.md,
  },
  listContent: {
    paddingHorizontal: SPACING.lg,
    gap: SPACING.md,
  },
  banner: {
    width: CARD_WIDTH,
    height: 168,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    overflow: 'hidden',
    ...SHADOWS.elevated,
  },
  leftContent: {
    flex: 1,
    paddingRight: SPACING.md,
    justifyContent: 'space-between',
    height: '100%',
  },
  tagPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.sm,
  },
  tagText: {
    color: COLORS.secondary,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  title: {
    color: COLORS.textOnDark,
    fontSize: 20,
    fontWeight: '900',
    lineHeight: 24,
  },
  subtitle: {
    color: '#CBD5E1',
    fontSize: 11,
    lineHeight: 15,
  },
  ctaBtn: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.surface,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  ctaText: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '800',
  },
  bannerImage: {
    width: 116,
    height: 132,
    borderRadius: RADIUS.lg,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginTop: 10,
    marginBottom: SPACING.md,
  },
  dot: {
    height: 6,
    borderRadius: RADIUS.full,
  },
  dotActive: {
    width: 20,
    backgroundColor: COLORS.primary,
  },
  dotInactive: {
    width: 6,
    backgroundColor: COLORS.border,
  },
});

