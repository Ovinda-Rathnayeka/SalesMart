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
import { api } from '../services/api';
import { useStore } from '../state/StoreContext';
import { COLORS, RADIUS, SPACING } from '../theme/tokens';

interface InboxScreenProps {
  onBack: () => void;
  onOpenChat: (conversationId: string) => void;
}

export const InboxScreen: React.FC<InboxScreenProps> = ({
  onBack,
  onOpenChat,
}) => {
  const insets = useSafeAreaInsets();
  const { conversations, authToken, showToast } = useStore();

  const handleDelete = (convId: string) => {
    if (!authToken || !/^\d+$/.test(convId)) return;
    api
      .deleteConversation(convId, authToken)
      .then(() => showToast('Chat deleted'))
      .catch(() => showToast('Failed to delete chat'));
  };

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top, 10) }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Icon name="arrow-left" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.title}>Messages</Text>
      </View>

      <FlatList
        data={conversations}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Icon name="message-outline" size={44} color={COLORS.textMuted} />
            <Text style={styles.emptyText}>No conversations yet</Text>
          </View>
        }
        renderItem={({ item }) => {
          const lastMsg = item.messages[item.messages.length - 1]?.text || '';
          return (
            <TouchableOpacity
              onPress={() => onOpenChat(item.id)}
              style={styles.row}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {item.peerName.slice(0, 2).toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.peerName}>{item.peerName}</Text>
                <Text numberOfLines={1} style={styles.context}>
                  {item.contextTitle}
                </Text>
                {!!lastMsg && (
                  <Text numberOfLines={1} style={styles.lastMsg}>
                    {lastMsg}
                  </Text>
                )}
              </View>
              <TouchableOpacity
                onPress={() => handleDelete(item.id)}
                style={styles.delBtn}>
                <Icon name="trash-can-outline" size={20} color="#DC2626" />
              </TouchableOpacity>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 10,
  },
  backBtn: { padding: 4 },
  title: { fontSize: 18, fontWeight: '800', color: COLORS.textPrimary },
  list: { padding: SPACING.md, gap: 10 },
  empty: { alignItems: 'center', paddingVertical: 60, gap: 10 },
  emptyText: { fontSize: 14, color: COLORS.textSecondary, fontWeight: '600' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },
  peerName: { fontSize: 15, fontWeight: '800', color: COLORS.textPrimary },
  context: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  lastMsg: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  delBtn: { padding: 6 },
});
