import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { useStore } from '../state/StoreContext';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme/tokens';

export const ToastBanner: React.FC = memo(() => {
  const { toastMessage } = useStore();
  if (!toastMessage) {
    return null;
  }

  return (
    <View pointerEvents="none" style={styles.wrapper}>
      <View style={styles.pill}>
        <Icon name="check-circle" size={16} color={COLORS.success} />
        <Text numberOfLines={1} style={styles.text}>
          {toastMessage}
        </Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    bottom: 84,
    left: SPACING.lg,
    right: SPACING.lg,
    alignItems: 'center',
    zIndex: 100,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADIUS.full,
    ...SHADOWS.elevated,
  },
  text: {
    color: COLORS.textOnDark,
    fontSize: 13,
    fontWeight: '700',
  },
});

