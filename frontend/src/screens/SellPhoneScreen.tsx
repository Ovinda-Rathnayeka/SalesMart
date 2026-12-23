import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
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
import * as ImagePicker from 'expo-image-picker';
import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { SL_PROVINCES } from '../data/slLocations';
import { api } from '../services/api';
import { useStore } from '../state/StoreContext';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme/tokens';
import { PhoneCondition } from '../types/store';

interface SellPhoneScreenProps {
  onClose: () => void;
  onSuccess: (wentToAuction: boolean) => void;
}

const STORAGES = ['64GB', '128GB', '256GB', '512GB', '1TB'];
const COLORS_LIST = [
  'Desert Titanium',
  'Natural Titanium',
  'Black',
  'White',
  'Ultramarine',
];

const WARRANTY_OPTIONS = [
  'None',
  '7 Days',
  '14 Days',
  '1 Month',
  '6 Months',
  '1 Year',
  '2 Years',
];

const MAX_PHOTOS = 5;

export const SellPhoneScreen: React.FC<SellPhoneScreenProps> = ({
  onClose,
  onSuccess,
}) => {
  const insets = useSafeAreaInsets();
  const { addListing, showToast, currentUser } = useStore();

  // 1. Brand, Model, IMEI
  const [brandId, setBrandId] = useState<number | null>(null);
  const [brandName, setBrandName] = useState('');
  const [brandFocused, setBrandFocused] = useState(false);
  const [brandLookupError, setBrandLookupError] = useState(false);
  const [brandSuggestions, setBrandSuggestions] = useState<
    { brand_id: number | null; name: string }[]
  >([]);
  const [modelId, setModelId] = useState<number | null>(null);
  const [model, setModel] = useState('');
  const [modelFocused, setModelFocused] = useState(false);
  const [modelSuggestions, setModelSuggestions] = useState<
    { model_id: number | null; name: string }[]
  >([]);
  const [imei, setImei] = useState('');

  useEffect(() => {
    let active = true;
    const q = brandName.trim();
    if (!q) {
      setBrandSuggestions([]);
      setBrandLookupError(false);
      return;
    }
    const timer = setTimeout(() => {
      api
        .getPhoneBrands(q)
        .then(res => {
          if (active) {
            setBrandLookupError(false);
            const list = (res.brands || []).map(b => ({
              brand_id: b.brand_id,
              name: b.name,
            }));
            setBrandSuggestions(list);
            const exact = list.find(
              b => b.name.toLowerCase() === q.toLowerCase(),
            );
            if (exact) {
              setBrandId(exact.brand_id);
            }
          }
        })
        .catch(() => {
          if (active) {
            setBrandSuggestions([]);
            setBrandLookupError(true);
          }
        });
    }, 150);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [brandName]);

  useEffect(() => {
    let active = true;
    const bq = brandName.trim();
    if (!bq) {
      setModelSuggestions([]);
      return;
    }
    const timer = setTimeout(() => {
      api
        .getPhoneModels(bq, model.trim(), 20)
        .then(res => {
          if (active) {
            const list = (res.models || []).map(m => ({
              model_id: m.model_id,
              name: m.name,
            }));
            setModelSuggestions(list);
            const exact = list.find(
              m => m.name.toLowerCase() === model.trim().toLowerCase(),
            );
            if (exact) {
              setModelId(exact.model_id);
            }
          }
        })
        .catch(() => {
          if (active) setModelSuggestions([]);
        });
    }, 150);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [brandName, model]);

  // 2. Title, RAM, Storage, Color, Description
  const [title, setTitle] = useState('');
  const [ramGb, setRamGb] = useState('8');
  const [storage, setStorage] = useState('256GB');
  const [colorFinish, setColorFinish] = useState('');
  const [description, setDescription] = useState('');

  // 3. Price
  const [price, setPrice] = useState('');
  const [negotiable, setNegotiable] = useState(true);

  // Contact Phone Numbers (select 1 or 2)
  const [availablePhones, setAvailablePhones] = useState<string[]>(() =>
    currentUser?.phone ? [currentUser.phone] : [],
  );
  const [selectedPhones, setSelectedPhones] = useState<string[]>(() =>
    currentUser?.phone ? [currentUser.phone] : [],
  );
  const [extraPhone, setExtraPhone] = useState('');

  const needsLocation =
    !currentUser?.city?.trim() || !currentUser?.address?.trim();
  const [adProvince, setAdProvince] = useState(currentUser?.province || '');
  const [adDistrict, setAdDistrict] = useState(currentUser?.district || '');
  const [adCity, setAdCity] = useState(currentUser?.city || '');
  const [locPicker, setLocPicker] = useState<
    'province' | 'district' | 'city' | null
  >(null);

  const locDistricts = useMemo(() => {
    const p = SL_PROVINCES.find(item => item.name === adProvince);
    return p ? p.districts : SL_PROVINCES.flatMap(item => item.districts);
  }, [adProvince]);

  const locCities = useMemo(() => {
    const d = locDistricts.find(item => item.name === adDistrict);
    return d ? d.cities : [];
  }, [locDistricts, adDistrict]);

  const locPickerOptions = useMemo(() => {
    if (locPicker === 'province') return SL_PROVINCES.map(p => p.name);
    if (locPicker === 'district') return locDistricts.map(d => d.name);
    if (locPicker === 'city') return locCities;
    return [];
  }, [locPicker, locDistricts, locCities]);

  const togglePhoneSelection = (num: string) => {
    setSelectedPhones(prev => {
      if (prev.includes(num)) {
        return prev.filter(p => p !== num);
      }
      if (prev.length >= 2) {
        showToast('You can select up to 2 phone numbers');
        return prev;
      }
      return [...prev, num];
    });
  };

  const handleAddExtraPhone = () => {
    const cleaned = extraPhone.trim();
    if (cleaned.length < 9) {
      showToast('Enter a valid phone number');
      return;
    }
    if (!availablePhones.includes(cleaned)) {
      setAvailablePhones(prev => [...prev, cleaned]);
    }
    if (!selectedPhones.includes(cleaned) && selectedPhones.length < 2) {
      setSelectedPhones(prev => [...prev, cleaned]);
    }
    setExtraPhone('');
  };

  // 4. Condition (at bottom) & Device Check
  const [condition, setCondition] = useState<PhoneCondition>('second_hand');
  const [batteryHealth, setBatteryHealth] = useState('92');
  const [frontCamReplaced, setFrontCamReplaced] = useState(false);
  const [backCamReplaced, setBackCamReplaced] = useState(false);
  const [backGlassReplaced, setBackGlassReplaced] = useState(false);
  const [displayReplaced, setDisplayReplaced] = useState(false);
  const [batteryReplaced, setBatteryReplaced] = useState(false);
  const [faceIdNotWorking, setFaceIdNotWorking] = useState(false);

  // 5. Warranty Dropdown
  const [warranty, setWarranty] = useState('7 Days');
  const [warrantyDropdownOpen, setWarrantyDropdownOpen] = useState(false);

  // 6. Photos (Up to 5)
  const [photos, setPhotos] = useState<string[]>([]);

  const cleanImei = imei.replace(/\D/g, '');
  const isImeiValid = cleanImei.length === 15;

  const handlePickPhotos = async () => {
    const remaining = MAX_PHOTOS - photos.length;
    if (remaining <= 0) {
      showToast('Maximum 5 photos allowed');
      return;
    }

    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      showToast('Please allow gallery permission to add photos');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: remaining,
      quality: 0.8,
    });

    if (!result.canceled && result.assets.length > 0) {
      const pickedUris = result.assets.map(a => a.uri);
      setPhotos(prev => [...prev, ...pickedUris].slice(0, MAX_PHOTOS));
    }
  };

  const removePhoto = (index: number) => {
    setPhotos(prev => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = () => {
    if (!brandName.trim()) {
      showToast('Please enter or select a brand name');
      return;
    }
    if (!model.trim()) {
      showToast('Please enter or select a phone model');
      return;
    }
    if (!isImeiValid) {
      showToast('Please enter a valid 15-digit IMEI number');
      return;
    }
    const numericPrice = Number(price);
    if (!numericPrice || numericPrice <= 0) {
      showToast('Enter a valid price in Rs.');
      return;
    }

    const bh =
      condition === 'brand_new'
        ? 100
        : Math.min(100, Math.max(50, Number(batteryHealth) || 88));

    addListing({
      brandId,
      modelId,
      brandName: brandName.trim(),
      model: model.trim(),
      title: title.trim() || undefined,
      condition,
      storage,
      ramGb: Number(ramGb) || undefined,
      colorFinish: colorFinish.trim() || 'Standard',
      batteryHealth: bh,
      imei: cleanImei,
      price: numericPrice,
      negotiable,
      warranty,
      frontCamReplaced,
      backCamReplaced,
      backGlassReplaced,
      displayReplaced,
      batteryReplaced,
      faceIdWorking: !faceIdNotWorking,
      description: description.trim(),
      photos,
      contactPhones: selectedPhones,
      isSundayAuction: false,
    });
    onSuccess(false);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* Header */}
      <View
        style={[styles.header, { paddingTop: Math.max(insets.top, 12) }]}>
        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
          <Icon name="close" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>Post Your Ad</Text>
          <Text style={styles.headerSub}>
            SalesMart • Post Your Phone
          </Text>
        </View>
        <View style={{ width: 34 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        {/* 1. Brand Name (Autocomplete Suggestions) + Model + IMEI */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>1. Device Identity</Text>

          <Text style={styles.label}>Brand Name (Search or Type New)</Text>
          <TextInput
            value={brandName}
            onFocus={() => setBrandFocused(true)}
            onBlur={() => setTimeout(() => setBrandFocused(false), 180)}
            onChangeText={t => {
              setBrandName(t);
              setBrandId(null);
              setModelId(null);
              setBrandFocused(true);
            }}
            placeholder="Search brand (e.g. Samsung, Apple)"
            placeholderTextColor={COLORS.textMuted}
            style={styles.input}
          />
          {brandFocused &&
            brandName.trim().length > 0 &&
            brandSuggestions.length > 0 && (
              <View style={styles.suggestionBox}>
              {brandSuggestions.slice(0, 6).map(b => (
                <TouchableOpacity
                  key={`${b.brand_id ?? 'f'}-${b.name}`}
                  onPress={() => {
                    setBrandId(b.brand_id);
                    setBrandName(b.name);
                    setModelId(null);
                    setModel('');
                    setBrandFocused(false);
                  }}
                  style={styles.suggestionItem}>
                  <Icon
                    name="magnify"
                    size={15}
                    color={COLORS.textMuted}
                  />
                  <Text style={styles.suggestionText}>{b.name}</Text>
                  {brandName.trim().toLowerCase() === b.name.toLowerCase() && (
                    <Icon name="check" size={16} color={COLORS.primary} />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          )}
          {brandFocused &&
            brandName.trim().length > 0 &&
            brandSuggestions.length === 0 && (
              <Text style={styles.newEntryHint}>
                {brandLookupError
                  ? 'Backend catalog endpoint not reachable — restart/update backend server'
                  : `"${brandName.trim()}" will be saved as a new brand`}
              </Text>
            )}

          <Text style={[styles.label, { marginTop: SPACING.md }]}>
            Model (Search {brandName.trim() || 'Phone'} or Type New)
          </Text>
          <TextInput
            value={model}
            onFocus={() => setModelFocused(true)}
            onBlur={() => setTimeout(() => setModelFocused(false), 180)}
            onChangeText={t => {
              setModel(t);
              setModelId(null);
              setModelFocused(true);
            }}
            placeholder={`Search ${brandName.trim() || 'phone'} model...`}
            placeholderTextColor={COLORS.textMuted}
            style={styles.input}
          />
          {modelFocused &&
            model.trim().length > 0 &&
            modelSuggestions.length > 0 && (
              <View style={styles.suggestionBox}>
              {modelSuggestions.slice(0, 6).map(m => (
                <TouchableOpacity
                  key={`${m.model_id ?? 'f'}-${m.name}`}
                  onPress={() => {
                    setModelId(m.model_id);
                    setModel(m.name);
                    setModelFocused(false);
                  }}
                  style={styles.suggestionItem}>
                  <Icon
                    name="cellphone"
                    size={15}
                    color={COLORS.textMuted}
                  />
                  <Text style={styles.suggestionText}>{m.name}</Text>
                  {model.trim().toLowerCase() === m.name.toLowerCase() && (
                    <Icon name="check" size={16} color={COLORS.primary} />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          )}
          {modelFocused &&
            model.trim().length > 0 &&
            modelSuggestions.length === 0 && (
              <Text style={styles.newEntryHint}>
                &ldquo;{model.trim()}&rdquo; will be saved under{' '}
                {brandName.trim() || 'this brand'}
              </Text>
            )}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.quickChipsRow}>
            {modelSuggestions.slice(0, 10).map(m => (
              <TouchableOpacity
                key={`${m.model_id ?? 'f'}-${m.name}`}
                onPress={() => {
                  setModel(m.name);
                  setModelId(m.model_id);
                  setModelFocused(false);
                }}
                style={[
                  styles.chip,
                  model.trim().toLowerCase() === m.name.toLowerCase() &&
                    styles.chipActive,
                ]}>
                <Text
                  style={[
                    styles.chipText,
                    model.trim().toLowerCase() === m.name.toLowerCase() &&
                      styles.chipTextActive,
                  ]}>
                  {m.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={styles.imeiHead}>
            <Text style={styles.label}>IMEI Number (15 Digits)</Text>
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
            placeholder="Dial *#06# to get 15-digit IMEI"
            placeholderTextColor={COLORS.textMuted}
            style={styles.input}
          />
        </View>

        {/* 2. Title + RAM / Storage / Color / Description */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>2. Specs &amp; Details</Text>

          <Text style={styles.label}>Ad Title</Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder={`${model} ${storage} (${
              condition === 'brand_new' ? 'Brand New' : 'Used'
            })`}
            placeholderTextColor={COLORS.textMuted}
            style={styles.input}
          />

          <View style={styles.row2}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>RAM (GB)</Text>
              <TextInput
                value={ramGb}
                onChangeText={t => setRamGb(t.replace(/\D/g, ''))}
                keyboardType="numeric"
                maxLength={2}
                placeholder="e.g. 8"
                placeholderTextColor={COLORS.textMuted}
                style={styles.input}
              />
            </View>
            <View style={{ flex: 1.5 }}>
              <Text style={styles.label}>Storage</Text>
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
            </View>
          </View>

          <Text style={[styles.label, { marginTop: SPACING.md }]}>Color</Text>
          <TextInput
            value={colorFinish}
            onChangeText={setColorFinish}
            placeholder="e.g. Black, Natural Titanium, White"
            placeholderTextColor={COLORS.textMuted}
            style={styles.input}
          />

          <Text style={[styles.label, { marginTop: SPACING.md }]}>
            Description
          </Text>
          <TextInput
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={3}
            placeholder="Full box, original cable, clean condition, Face ID / True Tone working..."
            placeholderTextColor={COLORS.textMuted}
            style={[styles.input, styles.textArea]}
          />
        </View>

        {/* 3. Price & Negotiable */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>3. Pricing</Text>
          <Text style={styles.label}>Selling Price (Rs.)</Text>
          <View style={styles.priceRow}>
            <TextInput
              value={price}
              onChangeText={t => setPrice(t.replace(/[^0-9]/g, ''))}
              keyboardType="numeric"
              placeholder="e.g. 185000"
              placeholderTextColor={COLORS.textMuted}
              style={[styles.input, { flex: 1 }]}
            />
            <TouchableOpacity
              onPress={() => setNegotiable(v => !v)}
              style={[styles.negBtn, negotiable && styles.negBtnActive]}>
              <Icon
                name={negotiable ? 'check-circle' : 'circle-outline'}
                size={16}
                color={negotiable ? COLORS.success : COLORS.textMuted}
              />
              <Text
                style={[
                  styles.negText,
                  negotiable && { color: COLORS.success },
                ]}>
                Negotiable
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 4. Phone Condition & Warranty Dropdown */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>4. Condition &amp; Warranty</Text>

          <Text style={styles.label}>Phone Condition</Text>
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

          {condition === 'second_hand' && (
            <View style={{ marginTop: SPACING.md }}>
              <Text style={styles.label}>Battery Health (%)</Text>
              <TextInput
                value={batteryHealth}
                onChangeText={t => setBatteryHealth(t.replace(/\D/g, ''))}
                keyboardType="numeric"
                maxLength={3}
                placeholder="e.g. 92"
                placeholderTextColor={COLORS.textMuted}
                style={styles.input}
              />

              <Text style={[styles.label, { marginTop: SPACING.md }]}>
                Device Check (Tap if Replaced / Issue)
              </Text>
              <View style={styles.checkGrid}>
                {[
                  {
                    label: 'Front Cam Replaced',
                    val: frontCamReplaced,
                    toggle: () => setFrontCamReplaced(v => !v),
                  },
                  {
                    label: 'Back Cam Replaced',
                    val: backCamReplaced,
                    toggle: () => setBackCamReplaced(v => !v),
                  },
                  {
                    label: 'Back Glass Replaced',
                    val: backGlassReplaced,
                    toggle: () => setBackGlassReplaced(v => !v),
                  },
                  {
                    label: 'Display Replaced',
                    val: displayReplaced,
                    toggle: () => setDisplayReplaced(v => !v),
                  },
                  {
                    label: 'Battery Replaced',
                    val: batteryReplaced,
                    toggle: () => setBatteryReplaced(v => !v),
                  },
                  {
                    label: 'Face ID Not Working',
                    val: faceIdNotWorking,
                    toggle: () => setFaceIdNotWorking(v => !v),
                  },
                ].map(item => (
                  <TouchableOpacity
                    key={item.label}
                    activeOpacity={0.85}
                    onPress={item.toggle}
                    style={[
                      styles.checkBox,
                      item.val && styles.checkBoxActive,
                    ]}>
                    <Icon
                      name={
                        item.val
                          ? 'checkbox-marked'
                          : 'checkbox-blank-outline'
                      }
                      size={17}
                      color={item.val ? COLORS.flashRed : COLORS.textMuted}
                    />
                    <Text
                      style={[
                        styles.checkText,
                        item.val && styles.checkTextActive,
                      ]}>
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          <Text style={[styles.label, { marginTop: SPACING.md }]}>
            Warranty
          </Text>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => setWarrantyDropdownOpen(true)}
            style={styles.dropdownBox}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Icon
                name="shield-check-outline"
                size={18}
                color={COLORS.primary}
              />
              <Text style={styles.dropdownBoxText}>{warranty}</Text>
            </View>
            <Icon name="chevron-down" size={20} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* 5. Photos (Up to 5 Photos at the bottom) */}
        <View style={styles.card}>
          <View style={styles.photosHead}>
            <Text style={styles.sectionTitle}>5. Phone Photos</Text>
            <Text style={styles.photoCount}>
              {photos.length}/{MAX_PHOTOS} added
            </Text>
          </View>
          <Text style={styles.helperText}>
            Add up to 5 clear photos (front, back, sides &amp; battery health screen)
          </Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.photosRow}>
            {photos.map((uri, idx) => (
              <View key={`${uri}-${idx}`} style={styles.photoThumbWrap}>
                <Image source={{ uri }} style={styles.photoThumb} />
                <TouchableOpacity
                  onPress={() => removePhoto(idx)}
                  style={styles.removePhotoBtn}>
                  <Icon name="close" size={13} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            ))}

            {photos.length < MAX_PHOTOS && (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handlePickPhotos}
                style={styles.addPhotoSlot}>
                <Icon
                  name="camera-plus-outline"
                  size={26}
                  color={COLORS.primary}
                />
                <Text style={styles.addPhotoText}>Add Photo</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        </View>

        {/* 6. Location (Only if not filled in Profile) */}
        {needsLocation && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>6. Location</Text>
            <Text style={styles.label}>Province</Text>
            <TouchableOpacity
              onPress={() => setLocPicker('province')}
              style={styles.dropdownBox}>
              <Text style={styles.dropdownBoxText}>
                {adProvince || 'Select Province'}
              </Text>
              <Icon name="chevron-down" size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>

            <Text style={[styles.label, { marginTop: SPACING.sm }]}>District</Text>
            <TouchableOpacity
              onPress={() => setLocPicker('district')}
              style={styles.dropdownBox}>
              <Text style={styles.dropdownBoxText}>
                {adDistrict || 'Select District'}
              </Text>
              <Icon name="chevron-down" size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>

            <Text style={[styles.label, { marginTop: SPACING.sm }]}>Main City</Text>
            <TouchableOpacity
              onPress={() => {
                if (!adDistrict) {
                  showToast('Please select a district first');
                  return;
                }
                setLocPicker('city');
              }}
              style={styles.dropdownBox}>
              <Text style={styles.dropdownBoxText}>
                {adCity || 'Select City'}
              </Text>
              <Icon name="chevron-down" size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>
        )}

        {/* Contact Phone Numbers (Select 1 or 2) */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>6. Contact Numbers (Select 1 or 2)</Text>
          {availablePhones.length > 0 && (
            <View style={styles.checkGrid}>
              {availablePhones.map(num => {
                const active = selectedPhones.includes(num);
                return (
                  <TouchableOpacity
                    key={num}
                    activeOpacity={0.85}
                    onPress={() => togglePhoneSelection(num)}
                    style={[styles.checkBox, active && styles.checkBoxActive]}>
                    <Icon
                      name={active ? 'checkbox-marked' : 'checkbox-blank-outline'}
                      size={17}
                      color={active ? COLORS.primary : COLORS.textMuted}
                    />
                    <Text
                      style={[
                        styles.checkText,
                        active && { color: COLORS.primary },
                      ]}>
                      {num}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
          <View style={[styles.comboBox, { marginTop: SPACING.sm }]}>
            <TextInput
              value={extraPhone}
              onChangeText={setExtraPhone}
              keyboardType="phone-pad"
              placeholder="Add another phone number..."
              placeholderTextColor={COLORS.textMuted}
              style={styles.comboInput}
            />
            <TouchableOpacity
              onPress={handleAddExtraPhone}
              style={styles.dropdownTrigger}>
              <Text style={styles.dropdownTriggerText}>Add</Text>
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity
          activeOpacity={0.9}
          onPress={handleSubmit}
          style={styles.submitBtn}>
          <Icon
            name="check-circle"
            size={20}
            color={COLORS.textOnPrimary}
          />
          <Text style={styles.submitText}>Publish Phone Ad</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Location Picker Modal */}
      <Modal
        visible={locPicker !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setLocPicker(null)}>
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setLocPicker(null)}
          style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { maxHeight: '70%' }]}>
            <Text style={styles.modalTitle}>
              {locPicker === 'province'
                ? 'Select Province'
                : locPicker === 'district'
                ? 'Select District'
                : 'Select City'}
            </Text>
            <FlatList
              data={locPickerOptions}
              keyExtractor={item => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => {
                    if (locPicker === 'province') {
                      setAdProvince(item);
                      setAdDistrict('');
                      setAdCity('');
                    } else if (locPicker === 'district') {
                      setAdDistrict(item);
                      setAdCity('');
                    } else if (locPicker === 'city') {
                      setAdCity(item);
                    }
                    setLocPicker(null);
                  }}
                  style={styles.modalItem}>
                  <Text style={styles.modalItemText}>{item}</Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Warranty Picker Modal */}
      <Modal
        visible={warrantyDropdownOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setWarrantyDropdownOpen(false)}>
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setWarrantyDropdownOpen(false)}
          style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Select Warranty</Text>
            {WARRANTY_OPTIONS.map(w => (
              <TouchableOpacity
                key={w}
                onPress={() => {
                  setWarranty(w);
                  setWarrantyDropdownOpen(false);
                }}
                style={styles.modalItem}>
                <Text
                  style={[
                    styles.modalItemText,
                    warranty === w && { color: COLORS.primary, fontWeight: '900' },
                  ]}>
                  {w}
                </Text>
                {warranty === w && (
                  <Icon name="check" size={18} color={COLORS.primary} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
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
    paddingBottom: 44,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    ...SHADOWS.card,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.primary,
    marginBottom: SPACING.md,
  },
  label: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  suggestionBox: {
    marginTop: 6,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  suggestionText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  newEntryHint: {
    marginTop: 5,
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.primary,
  },
  comboBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  comboInput: {
    flex: 1,
    paddingHorizontal: 14,
    height: 44,
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: COLORS.primaryLight,
    height: 44,
    paddingHorizontal: 12,
    borderLeftWidth: 1,
    borderLeftColor: COLORS.border,
  },
  dropdownTriggerText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
  },
  quickChipsRow: {
    gap: 8,
    paddingVertical: SPACING.sm,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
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
    marginTop: SPACING.sm,
    marginBottom: 6,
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
  row2: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.md,
    alignItems: 'flex-start',
  },
  priceRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    alignItems: 'center',
  },
  negBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 44,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  negBtnActive: {
    borderColor: COLORS.success,
    backgroundColor: COLORS.successLight,
  },
  negText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textSecondary,
  },
  auctionBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.secondary,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    marginTop: SPACING.md,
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
  checkGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  checkBox: {
    width: '48.5%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  checkBoxActive: {
    borderColor: COLORS.flashRed,
    backgroundColor: '#FFF1F2',
  },
  checkText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
    flex: 1,
  },
  checkTextActive: {
    color: COLORS.flashRed,
    fontWeight: '800',
  },
  dropdownBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    height: 46,
  },
  dropdownBoxText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  photosHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  photoCount: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
  },
  helperText: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginBottom: SPACING.md,
  },
  photosRow: {
    gap: SPACING.sm,
    paddingVertical: 4,
  },
  photoThumbWrap: {
    position: 'relative',
  },
  photoThumb: {
    width: 84,
    height: 84,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.background,
  },
  removePhotoBtn: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 22,
    height: 22,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.flashRed,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPhotoSlot: {
    width: 84,
    height: 84,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  addPhotoText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primary,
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(11, 17, 32, 0.5)',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  modalSheet: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    ...SHADOWS.elevated,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  modalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  modalItemText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
});
