import React, { useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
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
import { useStore } from '../state/StoreContext';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme/tokens';

interface ChatScreenProps {
  conversationId: string;
  onBack: () => void;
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
}) => {
  const insets = useSafeAreaInsets();
  const { conversations, sendChatMessage } = useStore();
  const [draft, setDraft] = useState('');

  const conversation = conversations.find(c => c.id === conversationId);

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
          </Text>
        </View>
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
        data={conversation.messages}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.messagesList}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          const isMe = item.sender === 'me';
          return (
            <View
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
                  ]}>
                  {item.text}
                </Text>
                <Text
                  style={[
                    styles.timeText,
                    isMe ? styles.timeTextMe : styles.timeTextPeer,
                  ]}>
                  {item.timestamp}
                </Text>
              </View>
            </View>
          );
        }}
      />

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

