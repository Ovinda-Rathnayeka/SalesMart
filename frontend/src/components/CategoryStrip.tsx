import React, { memo } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme/tokens';
import { CategoryId } from '../types/store';

const CATEGORIES: {
  id: CategoryId;
  name: string;
  icon: React.ComponentProps<typeof Icon>['name'];
  color: string;
  bgColor: string;
}[] = [
  { id: 'all', name: 'All Phones', icon: 'cellphone', color: COLORS.primary, bgColor: COLORS.primaryLight },
  { id: 'brand_new', name: 'Brand New', icon: 'new-box', color: '#059669', bgColor: '#ECFDF5' },
  { id: 'second_hand', name: 'Used', icon: 'cellphone-check', color: '#2563EB', bgColor: '#EFF6FF' },
];

interface CategoryStripProps {
  selectedCategory: CategoryId;
  onSelect: (id: CategoryId) => void;
}

export const CategoryStrip: React.FC<CategoryStripProps> = memo(
  ({ selectedCategory, onSelect }) => {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.container}>
        {CATEGORIES.map(cat => {
          const isActive = cat.id === selectedCategory;
          return (
            <TouchableOpacity
              key={cat.id}
              activeOpacity={0.85}
              onPress={() => onSelect(cat.id)}
              style={[
                styles.pill,
                isActive && styles.pillActive,
              ]}>
              <View
                style={[
                  styles.iconBox,
                  {
                    backgroundColor: isActive
                      ? 'rgba(255,255,255,0.22)'
                      : cat.bgColor,
                  },
                ]}>
                <Icon
                  name={cat.icon}
                  size={18}
                  color={isActive ? COLORS.textOnPrimary : cat.color}
                />
              </View>
              <Text
                style={[styles.label, isActive && styles.labelActive]}>
                {cat.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    );
  },
);

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    gap: SPACING.sm,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    paddingRight: 12,
    paddingLeft: 6,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
    ...SHADOWS.card,
  },
  pillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  iconBox: {
    width: 30,
    height: 30,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  labelActive: {
    color: COLORS.textOnPrimary,
  },
});

