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
import { PROMO_BANNERS } from '../data/mockCatalog';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme/tokens';
import { BannerSlide, CategoryId } from '../types/store';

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

