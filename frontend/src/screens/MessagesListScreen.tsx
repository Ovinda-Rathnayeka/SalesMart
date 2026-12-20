import React from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { useStore } from '../state/StoreContext';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme/tokens';

interface MessagesListScreenProps {
  onSelectConversation: (conversationId: string) => void;
  onBack?: () => void;
}

export const MessagesListScreen: React.FC<MessagesListScreenProps> = ({
  onSelectConversation,
  onBack,
}) => {
  const insets = useSafeAreaInsets();
  const { conversations } = useStore();

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.header,
          { paddingTop: Math.max(insets.top, 14) },
        ]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          {onBack && (
            <TouchableOpacity
              onPress={onBack}
              activeOpacity={0.8}
              style={{
                width: 34,
                height: 34,
                borderRadius: RADIUS.full,
                backgroundColor: COLORS.background,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Icon name="arrow-left" size={20} color={COLORS.textPrimary} />
            </TouchableOpacity>
          )}
          <View>
            <Text style={styles.title}>Messages</Text>
            <Text style={styles.subtitle}>
              Direct in-app chats with buyers &amp; sellers
            </Text>
          </View>
        </View>
      </View>

      {conversations.length === 0 ? (
        <View style={styles.emptyBox}>
          <Icon
            name="message-text-outline"
            size={48}
            color={COLORS.textMuted}
          />
          <Text style={styles.emptyTitle}>No messages yet</Text>
          <Text style={styles.emptySub}>
            Tap Message on any iPhone or Buyer Request to start chatting.
          </Text>
        </View>
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => {
            const lastMsg = item.messages[item.messages.length - 1];
            return (
              <TouchableOpacity
                activeOpacity={0.88}
                onPress={() => onSelectConversation(item.id)}
                style={styles.chatRow}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {item.peerName.slice(0, 2).toUpperCase()}
                  </Text>
                </View>

                <View style={styles.chatBody}>
                  <View style={styles.rowTop}>
                    <View style={styles.nameRow}>
                      <Text style={styles.peerName}>{item.peerName}</Text>
                      <Icon
                        name="check-decagram"
                        size={14}
                        color={COLORS.info}
                      />
                    </View>
                    <Text style={styles.timeText}>
                      {lastMsg?.timestamp || ''}
                    </Text>
                  </View>

                  <Text numberOfLines={1} style={styles.contextText}>
                    Re: {item.contextTitle}
                  </Text>
                  <Text numberOfLines={1} style={styles.previewText}>
                    {lastMsg?.sender === 'me' ? 'You: ' : ''}
                    {lastMsg?.text || ''}
                  </Text>
                </View>

                <Icon
                  name="chevron-right"
                  size={20}
                  color={COLORS.textMuted}
                />
              </TouchableOpacity>
            );
          }}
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
  title: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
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
    textAlign: 'center',
    marginTop: 4,
  },
  listContent: {
    padding: SPACING.lg,
    gap: SPACING.sm,
  },
  chatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    gap: SPACING.md,
    ...SHADOWS.card,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: COLORS.textOnDark,
    fontSize: 15,
    fontWeight: '900',
  },
  chatBody: {
    flex: 1,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  peerName: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.textPrimary,
  },
  timeText: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  contextText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
    marginTop: 2,
  },
  previewText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
});

