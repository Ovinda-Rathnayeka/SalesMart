import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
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
import { RequestCategory } from '../types/store';

type FilterTab = 'all' | RequestCategory;

interface RequestsScreenProps {
  onOpenChat: (peerName: string, contextTitle: string) => void;
  onRequireAuth?: () => void;
}

const SL_DISTRICTS = [
  'Colombo', 'Gampaha', 'Kalutara', 'Kandy', 'Matale', 'Nuwara Eliya',
  'Galle', 'Matara', 'Hambantota', 'Kurunegala', 'Puttalam', 'Ratnapura',
  'Kegalle', 'Badulla', 'Monaragala', 'Anuradhapura', 'Polonnaruwa',
  'Batticaloa', 'Ampara', 'Trincomalee', 'Jaffna', 'Kilinochchi',
  'Mannar', 'Vavuniya', 'Mullaitivu',
];

export const RequestsScreen: React.FC<RequestsScreenProps> = ({
  onOpenChat,
  onRequireAuth,
}) => {
  const insets = useSafeAreaInsets();
  const { buyerRequests, addBuyerRequest, currentUser, showToast } = useStore();

  const [filter, setFilter] = useState<FilterTab>('all');
  const [modalOpen, setModalOpen] = useState(false);

  // New request form state
  const [reqCategory, setReqCategory] = useState<RequestCategory>('part');
  const [title, setTitle] = useState('');
  const [budget, setBudget] = useState('');
  const [conditionPref, setConditionPref] = useState<'Brand New' | 'Used'>('Used');
  const [location, setLocation] = useState('Colombo');
  const [locationDropdownOpen, setLocationDropdownOpen] = useState(false);
  const [notes, setNotes] = useState('');

  const filteredRequests = useMemo(() => {
    if (filter === 'all') {
      return buyerRequests;
    }
    return buyerRequests.filter(r => r.category === filter);
  }, [buyerRequests, filter]);

  const handleSubmit = () => {
    if (!title.trim()) {
      showToast('Enter the phone or spare part you need');
      return;
    }
    const numBudget = budget.trim() ? Number(budget.replace(/,/g, '')) : 0;
    if (Number.isNaN(numBudget) || numBudget < 0) {
      showToast('Enter a valid target budget (Rs.)');
      return;
    }
    addBuyerRequest({
      title: title.trim(),
      category: reqCategory,
      budget: numBudget,
      conditionPref: conditionPref.trim(),
      location: location.trim(),
      notes: notes.trim(),
    });
    setTitle('');
    setBudget('');
    setNotes('');
    setModalOpen(false);
  };

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.header,
          { paddingTop: Math.max(insets.top, 14) },
        ]}>
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>Buyer Requests</Text>
            <Text style={styles.headerSub}>
              Post what you need • Resellers send offers
            </Text>
          </View>
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={() => {
              if (!currentUser) {
                showToast('Please sign in to post a request');
                if (onRequireAuth) onRequireAuth();
                return;
              }
              setModalOpen(true);
            }}
            style={styles.postBtn}>
            <Icon name="plus" size={16} color={COLORS.secondary} />
            <Text style={styles.postBtnText}>Post Request</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.filterRow}>
          {(
            [
              ['all', 'All Requests'],
              ['phone', 'Phones'],
              ['part', 'Spare Parts'],
            ] as [FilterTab, string][]
          ).map(([id, label]) => {
            const active = filter === id;
            return (
              <TouchableOpacity
                key={id}
                onPress={() => setFilter(id)}
                style={[styles.filterPill, active && styles.filterPillActive]}>
                <Text
                  style={[
                    styles.filterText,
                    active && styles.filterTextActive,
                  ]}>
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <FlatList
        data={filteredRequests}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          const isPart = item.category === 'part';
          return (
            <View style={styles.card}>
              <View style={styles.cardTop}>
                <View
                  style={[
                    styles.typeBadge,
                    {
                      backgroundColor: isPart
                        ? '#FFFBEB'
                        : COLORS.infoLight,
                    },
                  ]}>
                  <Icon
                    name={isPart ? 'camera-iris' : 'cellphone'}
                    size={12}
                    color={isPart ? '#D97706' : COLORS.info}
                  />
                  <Text
                    style={{
                      fontSize: 10,
                      fontWeight: '800',
                      color: isPart ? '#D97706' : COLORS.info,
                    }}>
                    {isPart ? 'SPARE PART' : 'iPHONE WANTED'}
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  {(item as any).isNew && (
                    <View
                      style={{
                        backgroundColor: '#DC2626',
                        paddingHorizontal: 6,
                        paddingVertical: 2,
                        borderRadius: 4,
                      }}>
                      <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '800' }}>
                        NEW
                      </Text>
                    </View>
                  )}
                  <Text style={styles.timeText}>
                    {item.timeAgo}
                  </Text>
                </View>
              </View>

              <Text style={styles.reqTitle}>{item.title}</Text>
              {item.notes ? (
                <Text style={styles.reqNotes}>{item.notes}</Text>
              ) : null}

              <View style={styles.metaBar}>
                {Number(item.budget) > 0 && (
                  <View>
                    <Text style={styles.budgetLabel}>Price</Text>
                    <Text style={styles.budgetVal}>
                      Rs. {Number(item.budget).toLocaleString()}
                    </Text>
                  </View>
                )}
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.condText}>{item.conditionPref}</Text>
                  <Text style={styles.buyerText}>
                    {item.buyerName} • {item.location}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                activeOpacity={0.88}
                onPress={() => onOpenChat(item.buyerName, item.title)}
                style={styles.offerBtn}>
                <Icon
                  name="message-text-outline"
                  size={17}
                  color={COLORS.textOnPrimary}
                />
                <Text style={styles.offerBtnText}>Message</Text>
              </TouchableOpacity>
            </View>
          );
        }}
      />

      {/* Post Request Modal */}
      <Modal
        visible={modalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setModalOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>Post Buyer Request</Text>
              <TouchableOpacity onPress={() => setModalOpen(false)}>
                <Icon name="close" size={22} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <View style={styles.typeRow}>
              <TouchableOpacity
                onPress={() => setReqCategory('phone')}
                style={[
                  styles.typeBtn,
                  reqCategory === 'phone' && styles.typeBtnActive,
                ]}>
                <Icon
                  name="cellphone"
                  size={17}
                  color={
                    reqCategory === 'phone'
                      ? COLORS.primary
                      : COLORS.textSecondary
                  }
                />
                <Text
                  style={[
                    styles.typeBtnText,
                    reqCategory === 'phone' && styles.typeBtnTextActive,
                  ]}>
                  Need Phone
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setReqCategory('part')}
                style={[
                  styles.typeBtn,
                  reqCategory === 'part' && styles.typeBtnActive,
                ]}>
                <Icon
                  name="wrench-outline"
                  size={17}
                  color={
                    reqCategory === 'part'
                      ? COLORS.primary
                      : COLORS.textSecondary
                  }
                />
                <Text
                  style={[
                    styles.typeBtnText,
                    reqCategory === 'part' && styles.typeBtnTextActive,
                  ]}>
                  Need Spare Part
                </Text>
              </TouchableOpacity>
            </View>

            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder={
                reqCategory === 'part'
                  ? 'e.g. Samsung S24 / iPhone 12 Pro Back Camera'
                  : 'e.g. Samsung S24 Ultra / iPhone 15 Pro 256GB'
              }
              placeholderTextColor={COLORS.textMuted}
              style={styles.input}
            />

            <View style={styles.rowInputs}>
              <TextInput
                value={budget}
                onChangeText={t => {
                  const digits = t.replace(/\D/g, '');
                  setBudget(digits ? Number(digits).toLocaleString('en-US') : '');
                }}
                keyboardType="numeric"
                placeholder="Budget (Rs.)"
                placeholderTextColor={COLORS.textMuted}
                style={[styles.input, { flex: 1 }]}
              />
              <TouchableOpacity
                onPress={() => setLocationDropdownOpen(true)}
                style={[
                  styles.input,
                  {
                    flex: 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  },
                ]}>
                <Text style={{ fontSize: 13, color: COLORS.textPrimary, fontWeight: '600' }}>
                  {location}
                </Text>
                <Icon name="chevron-down" size={18} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={{ flexDirection: 'row', gap: 8 }}>
              {(['Brand New', 'Used'] as const).map(cond => {
                const active = conditionPref === cond;
                return (
                  <TouchableOpacity
                    key={cond}
                    onPress={() => setConditionPref(cond)}
                    style={[
                      styles.typeBtn,
                      active && styles.typeBtnActive,
                    ]}>
                    <Text
                      style={[
                        styles.typeBtnText,
                        active && styles.typeBtnTextActive,
                      ]}>
                      {cond}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TextInput
              value={notes}
              onChangeText={setNotes}
              multiline
              numberOfLines={3}
              placeholder="Extra details for resellers..."
              placeholderTextColor={COLORS.textMuted}
              style={[styles.input, styles.textArea]}
            />

            <TouchableOpacity
              activeOpacity={0.9}
              onPress={handleSubmit}
              style={styles.submitBtn}>
              <Text style={styles.submitText}>Publish Request</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      <Modal
        visible={locationDropdownOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setLocationDropdownOpen(false)}>
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setLocationDropdownOpen(false)}
          style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { maxHeight: '70%' }]}>
            <Text style={styles.modalTitle}>Select District</Text>
            <FlatList
              data={SL_DISTRICTS}
              keyExtractor={item => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => {
                    setLocation(item);
                    setLocationDropdownOpen(false);
                  }}
                  style={{
                    paddingVertical: 12,
                    borderBottomWidth: 1,
                    borderBottomColor: COLORS.borderLight,
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                  }}>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: COLORS.textPrimary }}>
                    {item}
                  </Text>
                  {location === item && (
                    <Icon name="check" size={18} color={COLORS.primary} />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>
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
    paddingBottom: SPACING.md,
    borderBottomLeftRadius: RADIUS.xl,
    borderBottomRightRadius: RADIUS.xl,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  headerTitle: {
    fontSize: 21,
    fontWeight: '900',
    color: COLORS.textOnDark,
  },
  headerSub: {
    fontSize: 11,
    color: '#CBD5E1',
    marginTop: 2,
  },
  postBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.accent,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
  },
  postBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: COLORS.secondary,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: SPACING.md,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  filterPillActive: {
    backgroundColor: COLORS.primary,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#CBD5E1',
  },
  filterTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  listContent: {
    padding: SPACING.lg,
    gap: SPACING.md,
    paddingBottom: 30,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    ...SHADOWS.card,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  timeText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  reqTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.textPrimary,
  },
  reqNotes: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
    lineHeight: 17,
  },
  metaBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginTop: SPACING.md,
  },
  budgetLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  budgetVal: {
    fontSize: 20,
    fontWeight: '900',
    color: COLORS.primary,
  },
  condText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  buyerText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  offerBtn: {
    marginTop: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    height: 44,
    borderRadius: RADIUS.md,
  },
  offerBtnText: {
    color: COLORS.textOnPrimary,
    fontSize: 13,
    fontWeight: '900',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  modalHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.textPrimary,
  },
  typeRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  typeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  typeBtnActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  typeBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  typeBtnTextActive: {
    color: COLORS.primary,
    fontWeight: '800',
  },
  rowInputs: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  input: {
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    height: 44,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  textArea: {
    height: 78,
    paddingTop: 10,
    textAlignVertical: 'top',
  },
  submitBtn: {
    backgroundColor: COLORS.primary,
    height: 48,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitText: {
    color: COLORS.textOnPrimary,
    fontSize: 15,
    fontWeight: '900',
  },
});

