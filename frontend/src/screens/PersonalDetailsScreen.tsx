import React, { useMemo, useState } from 'react';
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
import { SL_PROVINCES } from '../data/slLocations';
import { useStore } from '../state/StoreContext';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme/tokens';

interface PersonalDetailsScreenProps {
  onBack: () => void;
}

type PickerType = 'province' | 'district' | 'city' | null;

export const PersonalDetailsScreen: React.FC<PersonalDetailsScreenProps> = ({
  onBack,
}) => {
  const insets = useSafeAreaInsets();
  const { currentUser, updateUserProfile, showToast } = useStore();

  const [firstname, setFirstname] = useState(currentUser?.firstname || '');
  const [lastname, setLastname] = useState(currentUser?.lastname || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [nic, setNic] = useState(currentUser?.nic || '');
  const [address, setAddress] = useState(currentUser?.address || '');
  const [province, setProvince] = useState(currentUser?.province || '');
  const [district, setDistrict] = useState(currentUser?.district || '');
  const [city, setCity] = useState(currentUser?.city || '');
  const [saving, setSaving] = useState(false);
  const [picker, setPicker] = useState<PickerType>(null);

  const districts = useMemo(() => {
    const p = SL_PROVINCES.find(item => item.name === province);
    return p ? p.districts : SL_PROVINCES.flatMap(item => item.districts);
  }, [province]);

  const cities = useMemo(() => {
    const d = districts.find(item => item.name === district);
    return d ? d.cities : [];
  }, [districts, district]);

  const pickerOptions = useMemo(() => {
    if (picker === 'province') return SL_PROVINCES.map(p => p.name);
    if (picker === 'district') return districts.map(d => d.name);
    if (picker === 'city') return cities;
    return [];
  }, [picker, districts, cities]);

  const handleSave = async () => {
    if (!firstname.trim() || !lastname.trim() || !phone.trim()) {
      showToast('First name, last name, and phone are required');
      return;
    }
    setSaving(true);
    const ok = await updateUserProfile({
      firstname: firstname.trim(),
      lastname: lastname.trim(),
      phone: phone.trim(),
      nic: nic.trim(),
      address: address.trim(),
      province: province.trim(),
      district: district.trim(),
      city: city.trim(),
    });
    setSaving(false);
    if (ok) {
      onBack();
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 24}>
      <View
        style={[
          styles.header,
          { paddingTop: Math.max(insets.top, 12) },
        ]}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Icon name="arrow-left" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Personal Details</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Basic Information</Text>

          <Text style={styles.label}>First Name</Text>
          <TextInput
            value={firstname}
            onChangeText={setFirstname}
            placeholder="First name"
            placeholderTextColor={COLORS.textMuted}
            style={styles.input}
          />

          <Text style={styles.label}>Last Name</Text>
          <TextInput
            value={lastname}
            onChangeText={setLastname}
            placeholder="Last name"
            placeholderTextColor={COLORS.textMuted}
            style={styles.input}
          />

          <Text style={styles.label}>Phone Number</Text>
          <TextInput
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            placeholder="077 123 4567"
            placeholderTextColor={COLORS.textMuted}
            style={styles.input}
          />

          <Text style={styles.label}>NIC Number</Text>
          <TextInput
            value={nic}
            onChangeText={setNic}
            placeholder="e.g. 200012345678 or 951234567V"
            placeholderTextColor={COLORS.textMuted}
            style={styles.input}
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Location &amp; Address</Text>

          <Text style={styles.label}>Province (9 Provinces)</Text>
          <TouchableOpacity
            onPress={() => setPicker('province')}
            style={styles.selectBtn}>
            <Text
              style={[
                styles.selectText,
                !province && { color: COLORS.textMuted },
              ]}>
              {province || 'Select Province'}
            </Text>
            <Icon name="chevron-down" size={20} color={COLORS.textSecondary} />
          </TouchableOpacity>

          <Text style={styles.label}>District (25 Districts)</Text>
          <TouchableOpacity
            onPress={() => setPicker('district')}
            style={styles.selectBtn}>
            <Text
              style={[
                styles.selectText,
                !district && { color: COLORS.textMuted },
              ]}>
              {district || 'Select District'}
            </Text>
            <Icon name="chevron-down" size={20} color={COLORS.textSecondary} />
          </TouchableOpacity>

          <Text style={styles.label}>Main City</Text>
          <TouchableOpacity
            onPress={() => {
              if (!district) {
                showToast('Please select a district first');
                return;
              }
              setPicker('city');
            }}
            style={styles.selectBtn}>
            <Text
              style={[styles.selectText, !city && { color: COLORS.textMuted }]}>
              {city || 'Select City'}
            </Text>
            <Icon name="chevron-down" size={20} color={COLORS.textSecondary} />
          </TouchableOpacity>

          <Text style={styles.label}>Street Address</Text>
          <TextInput
            value={address}
            onChangeText={setAddress}
            placeholder="House No, Street, Area"
            placeholderTextColor={COLORS.textMuted}
            style={styles.input}
          />
        </View>

        <TouchableOpacity
          disabled={saving}
          onPress={handleSave}
          activeOpacity={0.9}
          style={styles.saveBtn}>
          <Text style={styles.saveBtnText}>
            {saving ? 'Saving...' : 'Save Personal Details'}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal
        visible={picker !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setPicker(null)}>
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setPicker(null)}
          style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>
              {picker === 'province'
                ? 'Select Province'
                : picker === 'district'
                ? 'Select District'
                : 'Select City'}
            </Text>
            <FlatList
              data={pickerOptions}
              keyExtractor={item => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => {
                    if (picker === 'province') {
                      setProvince(item);
                      setDistrict('');
                      setCity('');
                    } else if (picker === 'district') {
                      setDistrict(item);
                      setCity('');
                    } else if (picker === 'city') {
                      setCity(item);
                    }
                    setPicker(null);
                  }}
                  style={styles.modalItem}>
                  <Text style={styles.modalItemText}>{item}</Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 18, fontWeight: '900', color: COLORS.textPrimary },
  scrollContent: { padding: SPACING.lg, gap: SPACING.md, paddingBottom: 120 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    gap: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.card,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  label: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  input: {
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    paddingVertical: 11,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  selectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    paddingVertical: 12,
  },
  selectText: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  saveBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    paddingVertical: 15,
    alignItems: 'center',
    ...SHADOWS.card,
  },
  saveBtnText: { color: COLORS.textOnPrimary, fontSize: 15, fontWeight: '900' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  modalSheet: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    maxHeight: '70%',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  modalItem: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  modalItemText: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
});

