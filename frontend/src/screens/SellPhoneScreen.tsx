import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { useStore } from '../state/StoreContext';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme/tokens';
import { PhoneCondition } from '../types/store';

interface SellPhoneScreenProps {
  onClose: () => void;
  onSuccess: (wentToAuction: boolean) => void;
}

const IPHONE_MODELS = [
  'iPhone 16 Pro Max',
  'iPhone 16 Pro',
  'iPhone 16',
  'iPhone 15 Pro Max',
  'iPhone 15',
  'iPhone 14 Pro',
];

const STORAGES = ['128GB', '256GB', '512GB', '1TB'];
const COLORS_LIST = [
  'Desert Titanium',
  'Natural Titanium',
  'Black',
  'White',
  'Ultramarine',
];

export const SellPhoneScreen: React.FC<SellPhoneScreenProps> = ({
  onClose,
  onSuccess,
}) => {
  const insets = useSafeAreaInsets();
  const { addListing, showToast } = useStore();

  const [condition, setCondition] = useState<PhoneCondition>('second_hand');
  const [model, setModel] = useState('iPhone 15 Pro Max');
  const [storage, setStorage] = useState('256GB');
  const [colorFinish, setColorFinish] = useState('Natural Titanium');
  const [batteryHealth, setBatteryHealth] = useState('92');
  const [imei, setImei] = useState('');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [isSundayAuction, setIsSundayAuction] = useState(false);

  const cleanImei = imei.replace(/\D/g, '');
  const isImeiValid = cleanImei.length === 15;

  const handleSubmit = () => {
    if (!isImeiValid) {
      showToast('Please enter a valid 15-digit IMEI number');
      return;
    }
    const numericPrice = Number(price);
    if (!numericPrice || numericPrice <= 0) {
      showToast('Enter a valid price in USD');
      return;
    }
    const bh =
      condition === 'brand_new'
        ? 100
        : Math.min(100, Math.max(50, Number(batteryHealth) || 88));

    addListing({
      model,
      condition,
      storage,
      colorFinish,
      batteryHealth: bh,
      imei: cleanImei,
      price: numericPrice,
      description: description.trim(),
      isSundayAuction,
    });
    onSuccess(isSundayAuction);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View
        style={[styles.header, { paddingTop: Math.max(insets.top, 12) }]}>
        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
          <Icon name="close" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>Sell Your iPhone</Text>
          <Text style={styles.headerSub}>
            C2C Marketplace • IMEI Verified
          </Text>
        </View>
        <View style={{ width: 34 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {/* Condition Toggle */}
        <View style={styles.card}>
          <Text style={styles.label}>1. Phone Condition</Text>
          <View style={styles.conditionRow}>
            <TouchableOpacity
              onPress={() => setCondition('brand_new')}
              style={[
                styles.condBtn,
                condition === 'brand_new' && styles.condBtnActive,
              ]}>
              <Icon
                name="seal-variant"
                size={18}
                color={
                  condition === 'brand_new'
                    ? COLORS.primary
                    : COLORS.textSecondary
                }
              />
              <Text
                style={[
                  styles.condText,
                  condition === 'brand_new' && styles.condTextActive,
                ]}>
                Brand New (Sealed)
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setCondition('second_hand')}
              style={[
                styles.condBtn,
                condition === 'second_hand' && styles.condBtnActive,
              ]}>
              <Icon
                name="recycle"
                size={18}
                color={
                  condition === 'second_hand'
                    ? COLORS.primary
                    : COLORS.textSecondary
                }
              />
              <Text
                style={[
                  styles.condText,
                  condition === 'second_hand' && styles.condTextActive,
                ]}>
                Second-Hand (Used)
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Model & Specs */}
        <View style={styles.card}>
          <Text style={styles.label}>2. Select iPhone Model</Text>
          <View style={styles.chipsWrap}>
            {IPHONE_MODELS.map(m => (
              <TouchableOpacity
                key={m}
                onPress={() => setModel(m)}
                style={[styles.chip, model === m && styles.chipActive]}>
                <Text
                  style={[
                    styles.chipText,
                    model === m && styles.chipTextActive,
                  ]}>
                  {m}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[styles.label, { marginTop: SPACING.md }]}>Storage</Text>
          <View style={styles.chipsWrap}>
            {STORAGES.map(s => (
              <TouchableOpacity
                key={s}
                onPress={() => setStorage(s)}
                style={[styles.chip, storage === s && styles.chipActive]}>
                <Text
                  style={[
                    styles.chipText,
                    storage === s && styles.chipTextActive,
                  ]}>
                  {s}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[styles.label, { marginTop: SPACING.md }]}>
            Color / Finish
          </Text>
          <View style={styles.chipsWrap}>
            {COLORS_LIST.map(c => (
              <TouchableOpacity
                key={c}
                onPress={() => setColorFinish(c)}
                style={[styles.chip, colorFinish === c && styles.chipActive]}>
                <Text
                  style={[
                    styles.chipText,
                    colorFinish === c && styles.chipTextActive,
                  ]}>
                  {c}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {condition === 'second_hand' && (
            <View style={{ marginTop: SPACING.md }}>
              <Text style={styles.label}>Battery Health (%)</Text>
              <TextInput
                value={batteryHealth}
                onChangeText={setBatteryHealth}
                keyboardType="numeric"
                maxLength={3}
                placeholder="e.g. 92"
                placeholderTextColor={COLORS.textMuted}
                style={styles.input}
              />
            </View>
          )}
        </View>

        {/* IMEI Verification */}
        <View style={styles.card}>
          <View style={styles.imeiHead}>
            <Text style={styles.label}>3. IMEI Number (15 Digits)</Text>
            <View
              style={[
                styles.imeiBadge,
                {
                  backgroundColor: isImeiValid
                    ? COLORS.successLight
                    : COLORS.background,
                },
              ]}>
              <Icon
                name={isImeiValid ? 'shield-check' : 'shield-outline'}
                size={14}
                color={isImeiValid ? COLORS.success : COLORS.textMuted}
              />
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: '800',
                  color: isImeiValid ? COLORS.success : COLORS.textMuted,
                }}>
                {isImeiValid
                  ? 'IMEI Valid'
                  : `${cleanImei.length}/15 digits`}
              </Text>
            </View>
          </View>
          <TextInput
            value={imei}
            onChangeText={t => setImei(t.replace(/\D/g, ''))}
            keyboardType="numeric"
            maxLength={15}
            placeholder="Dial *#06# to get your 15-digit IMEI"
            placeholderTextColor={COLORS.textMuted}
            style={styles.input}
          />
          <Text style={styles.helperText}>
            Your full IMEI is kept private and verified before listing goes live.
          </Text>
        </View>

        {/* Sunday Night Live Bid Option + Price */}
        <View style={styles.card}>
          <View style={styles.auctionBanner}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <View style={styles.auctionTitleRow}>
                <Icon name="gavel" size={16} color={COLORS.accent} />
                <Text style={styles.auctionTitle}>
                  Sunday Night Live Bidding
                </Text>
              </View>
              <Text style={styles.auctionSub}>
                Let live buyers bid on your iPhone every Sunday at 9:00 PM!
              </Text>
            </View>
            <Switch
              value={isSundayAuction}
              onValueChange={setIsSundayAuction}
              trackColor={{ false: COLORS.border, true: COLORS.primary }}
              thumbColor="#FFFFFF"
            />
          </View>

          <Text style={[styles.label, { marginTop: SPACING.md }]}>
            {isSundayAuction ? 'Starting Bid Price ($)' : 'Selling Price ($)'}
          </Text>
          <TextInput
            value={price}
            onChangeText={t => setPrice(t.replace(/[^0-9]/g, ''))}
            keyboardType="numeric"
            placeholder={isSundayAuction ? 'e.g. 650' : 'e.g. 850'}
            placeholderTextColor={COLORS.textMuted}
            style={styles.input}
          />

          <Text style={[styles.label, { marginTop: SPACING.md }]}>
            Condition Notes &amp; Box Details
          </Text>
          <TextInput
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={3}
            placeholder="Original box, cable, Face ID / True Tone working..."
            placeholderTextColor={COLORS.textMuted}
            style={[styles.input, styles.textArea]}
          />
        </View>

        <TouchableOpacity
          activeOpacity={0.9}
          onPress={handleSubmit}
          style={styles.submitBtn}>
          <Icon
            name={isSundayAuction ? 'gavel' : 'check-circle'}
            size={20}
            color={COLORS.textOnPrimary}
          />
          <Text style={styles.submitText}>
            {isSundayAuction
              ? 'Submit to Sunday Live Auction'
              : 'Publish iPhone Listing'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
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
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  headerSub: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  scrollContent: {
    padding: SPACING.lg,
    gap: SPACING.md,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    ...SHADOWS.card,
  },
  label: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  conditionRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  condBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  condBtnActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  condText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  condTextActive: {
    color: COLORS.primary,
    fontWeight: '800',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: {
    backgroundColor: COLORS.secondary,
    borderColor: COLORS.secondary,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  chipTextActive: {
    color: COLORS.textOnDark,
  },
  imeiHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  imeiBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  input: {
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    height: 44,
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  textArea: {
    height: 86,
    paddingTop: 12,
    textAlignVertical: 'top',
  },
  helperText: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 6,
  },
  auctionBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.secondary,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
  },
  auctionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  auctionTitle: {
    color: COLORS.textOnDark,
    fontSize: 14,
    fontWeight: '900',
  },
  auctionSub: {
    color: '#CBD5E1',
    fontSize: 11,
    marginTop: 3,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    height: 52,
    borderRadius: RADIUS.md,
    ...SHADOWS.elevated,
  },
  submitText: {
    color: COLORS.textOnPrimary,
    fontSize: 15,
    fontWeight: '900',
  },
});

