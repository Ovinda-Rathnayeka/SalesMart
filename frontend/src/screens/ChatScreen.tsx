import React, { useEffect, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { api } from '../services/api';
import { useStore } from '../state/StoreContext';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme/tokens';

interface ChatScreenProps {
  conversationId: string;
  onBack: () => void;
  onOpenProduct?: (productId: string) => void;
}

const QUICK_REPLIES = [
  'I have this in stock!',
  'Is this still available?',
  'Can we meet today?',
  'What is your best price?',
];

export const ChatScreen: React.FC<ChatScreenProps> = ({
  conversationId,
  onBack,
  onOpenProduct,
}) => {
  const insets = useSafeAreaInsets();
  const { conversations, sendChatMessage, authToken, currentUser, showToast, products } = useStore();
  const [draft, setDraft] = useState('');
  const [liveMessages, setLiveMessages] = useState<any[] | null>(null);
  const [selectedMsg, setSelectedMsg] = useState<any | null>(null);

  const conversation = conversations.find(c => c.id === conversationId);
  const matchedAd = conversation
    ? products.find(
        p => p.title.toLowerCase() === conversation.contextTitle.toLowerCase(),
      )
    : undefined;

  useEffect(() => {
    if (!authToken || !/^\d+$/.test(conversationId)) return;
    let active = true;
    const fetchMsgs = () => {
      api
        .getMessages(conversationId, authToken)
        .then(res => {
          if (!active || !res?.messages) return;
          setLiveMessages(
            res.messages.map((m: any) => ({
              id: String(m.message_id),
              sender:
                currentUser && Number(m.sender_id) === Number(currentUser.user_id)
                  ? 'me'
                  : 'peer',
              text: m.text,
              reaction: m.reaction || null,
              deletedForEveryone: Boolean(m.deleted_for_everyone),
              isDelivered: Boolean(m.is_delivered),
              isRead: Boolean(m.is_read),
              timestamp: m.created_at
                ? new Date(m.created_at).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : 'Now',
            })),
          );
        })
        .catch(() => {});
    };
    fetchMsgs();
    const timer = setInterval(fetchMsgs, 2500);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [authToken, conversationId, currentUser]);

  const handleSend = (textToSend?: string) => {
    const val = (textToSend ?? draft).trim();
    if (!val || !conversation) {
      return;
    }
    sendChatMessage(conversation.id, val);
    if (!textToSend) {
      setDraft('');
    }
  };

  if (!conversation) {
    return null;
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* Header */}
      <View
        style={[
          styles.header,
          { paddingTop: Math.max(insets.top, 10) },
        ]}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Icon name="arrow-left" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {conversation.peerName.slice(0, 2).toUpperCase()}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <View style={styles.nameRow}>
            <Text style={styles.peerName}>{conversation.peerName}</Text>
            <Icon name="check-decagram" size={15} color={COLORS.info} />
          </View>
          <Text numberOfLines={1} style={styles.contextSub}>
            Re: {conversation.contextTitle}
            {matchedAd ? ` • Rs. ${matchedAd.price.toLocaleString()}` : ''}
          </Text>
        </View>
        {matchedAd && onOpenProduct && (
          <TouchableOpacity
            onPress={() => onOpenProduct(matchedAd.id)}
            style={{
              backgroundColor: COLORS.primary,
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: RADIUS.sm,
            }}>
            <Text style={{ fontSize: 12, fontWeight: '800', color: '#FFFFFF' }}>
              Ad
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Context Banner */}
      <View style={styles.contextBar}>
        <Icon name="shield-check" size={15} color={COLORS.success} />
        <Text numberOfLines={1} style={styles.contextBarText}>
          SalesMart In-App Chat • Keep deals safe inside the app
        </Text>
      </View>

      {/* Messages */}
      <FlatList
        data={liveMessages ?? conversation.messages}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.messagesList}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          const isMe = item.sender === 'me';
          return (
            <TouchableOpacity
              activeOpacity={0.85}
              onLongPress={() => setSelectedMsg(item)}
              style={[
                styles.bubbleWrap,
                isMe ? styles.bubbleWrapMe : styles.bubbleWrapPeer,
              ]}>
              <View
                style={[
                  styles.bubble,
                  isMe ? styles.bubbleMe : styles.bubblePeer,
                ]}>
                <Text
                  style={[
                    styles.msgText,
                    isMe ? styles.msgTextMe : styles.msgTextPeer,
                    item.deletedForEveryone && { fontStyle: 'italic', opacity: 0.7 },
                  ]}>
                  {item.text}
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 4 }}>
                  <Text
                    style={[
                      styles.timeText,
                      isMe ? styles.timeTextMe : styles.timeTextPeer,
                    ]}>
                    {item.timestamp}
                  </Text>
                  {isMe && (
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '800',
                        color: item.isRead ? '#0F172A' : 'rgba(255,255,255,0.75)',
                      }}>
                      {item.isRead || item.isDelivered ? '✓✓' : '✓'}
                    </Text>
                  )}
                </View>
                {!!item.reaction && (
                  <View
                    style={{
                      position: 'absolute',
                      bottom: -10,
                      right: isMe ? 8 : undefined,
                      left: isMe ? undefined : 8,
                      backgroundColor: COLORS.surface,
                      borderRadius: 12,
                      paddingHorizontal: 6,
                      paddingVertical: 1,
                      borderWidth: 1,
                      borderColor: COLORS.border,
                    }}>
                    <Text style={{ fontSize: 12 }}>{item.reaction}</Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>
          );
        }}
      />

      {/* Message Long-Press Actions (Reactions + Delete) */}
      <Modal
        visible={selectedMsg !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedMsg(null)}>
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setSelectedMsg(null)}
          style={{
            flex: 1,
            backgroundColor: 'rgba(15, 23, 42, 0.45)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 24,
          }}>
          <View
            style={{
              backgroundColor: COLORS.surface,
              borderRadius: RADIUS.lg,
              padding: 16,
              width: '100%',
              maxWidth: 320,
              gap: 12,
            }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
              {['❤️', '👍', '😂', '😮', '😢'].map(emoji => (
                <TouchableOpacity
                  key={emoji}
                  onPress={() => {
                    if (!selectedMsg) return;
                    const nextReaction = selectedMsg.reaction === emoji ? null : emoji;
                    setLiveMessages(prev =>
                      prev
                        ? prev.map(m =>
                            m.id === selectedMsg.id ? { ...m, reaction: nextReaction } : m,
                          )
                        : prev,
                    );
                    if (authToken && /^\d+$/.test(selectedMsg.id)) {
                      api.reactToMessage(selectedMsg.id, nextReaction, authToken).catch(() => {});
                    }
                    setSelectedMsg(null);
                  }}
                  style={{ padding: 6 }}>
                  <Text style={{ fontSize: 24 }}>{emoji}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={{ height: 1, backgroundColor: COLORS.border }} />
            <TouchableOpacity
              onPress={() => {
                if (!selectedMsg) return;
                setLiveMessages(prev =>
                  prev ? prev.filter(m => m.id !== selectedMsg.id) : prev,
                );
                if (authToken && /^\d+$/.test(selectedMsg.id)) {
                  api.deleteMessage(selectedMsg.id, 'me', authToken).catch(() => {});
                }
                showToast('Deleted for you');
                setSelectedMsg(null);
              }}
              style={{ paddingVertical: 8 }}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.textPrimary }}>
                Delete for Me
              </Text>
            </TouchableOpacity>
            {selectedMsg?.sender === 'me' && (
              <TouchableOpacity
                onPress={() => {
                  if (!selectedMsg) return;
                  setLiveMessages(prev =>
                    prev
                      ? prev.map(m =>
                          m.id === selectedMsg.id
                            ? { ...m, text: 'This message was deleted', deletedForEveryone: true }
                            : m,
                        )
                      : prev,
                  );
                  if (authToken && /^\d+$/.test(selectedMsg.id)) {
                    api.deleteMessage(selectedMsg.id, 'everyone', authToken).catch(() => {});
                  }
                  showToast('Deleted for everyone');
                  setSelectedMsg(null);
                }}
                style={{ paddingVertical: 8 }}>
                <Text style={{ fontSize: 14, fontWeight: '700', color: '#DC2626' }}>
                  Delete for Everyone
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Quick Replies */}
      <View style={styles.quickWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.quickRow}>
          {QUICK_REPLIES.map(reply => (
            <TouchableOpacity
              key={reply}
              onPress={() => handleSend(reply)}
              style={styles.quickChip}>
              <Text style={styles.quickText}>{reply}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Input Bar */}
      <View
        style={[
          styles.inputBar,
          { paddingBottom: Math.max(insets.bottom, 10) },
        ]}>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder={`Message ${conversation.peerName}...`}
          placeholderTextColor={COLORS.textMuted}
          style={styles.input}
          returnKeyType="send"
          onSubmitEditing={() => handleSend()}
        />
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => handleSend()}
          style={styles.sendBtn}>
          <Icon name="send" size={19} color={COLORS.textOnPrimary} />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: SPACING.sm,
  },
  backBtn: {
    padding: 4,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: COLORS.textOnDark,
    fontSize: 14,
    fontWeight: '900',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  peerName: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.textPrimary,
  },
  contextSub: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.primary,
    marginTop: 1,
  },
  contextBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.successLight,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 7,
  },
  contextBarText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.success,
  },
  messagesList: {
    padding: SPACING.lg,
    gap: SPACING.sm,
  },
  bubbleWrap: {
    flexDirection: 'row',
  },
  bubbleWrapMe: {
    justifyContent: 'flex-end',
  },
  bubbleWrapPeer: {
    justifyContent: 'flex-start',
  },
  bubble: {
    maxWidth: '80%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADIUS.lg,
    ...SHADOWS.card,
  },
  bubbleMe: {
    backgroundColor: COLORS.primary,
    borderBottomRightRadius: 4,
  },
  bubblePeer: {
    backgroundColor: COLORS.surface,
    borderBottomLeftRadius: 4,
  },
  msgText: {
    fontSize: 14,
    lineHeight: 19,
  },
  msgTextMe: {
    color: COLORS.textOnPrimary,
    fontWeight: '600',
  },
  msgTextPeer: {
    color: COLORS.textPrimary,
  },
  timeText: {
    fontSize: 10,
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  timeTextMe: {
    color: 'rgba(255,255,255,0.75)',
  },
  timeTextPeer: {
    color: COLORS.textMuted,
  },
  quickWrap: {
    paddingVertical: 6,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  quickRow: {
    paddingHorizontal: SPACING.md,
    gap: 8,
  },
  quickChip: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  quickText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingTop: 8,
    gap: SPACING.sm,
  },
  input: {
    flex: 1,
    height: 44,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.background,
    paddingHorizontal: 16,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

