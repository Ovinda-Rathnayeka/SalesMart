import React, { useMemo, useState } from 'react';
import {
  Image,
  Modal,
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
import { AdStatus } from '../types/store';

type IconName = React.ComponentProps<typeof Icon>['name'];

interface AccountScreenProps {
  onOpenAds: (status: AdStatus) => void;
  initialOpenAuth?: boolean;
  onOpenAuth?: () => void;
  onOpenPersonalDetails?: () => void;
}

const MENU_ITEMS: { label: string; icon: IconName; value: string; action?: 'personal' }[] = [
  { label: 'Personal Details', icon: 'account-details-outline', value: 'Edit', action: 'personal' },
  { label: '24/7 Tech Support', icon: 'headset', value: 'Online' },
];

export const AccountScreen: React.FC<AccountScreenProps> = ({
  onOpenAds,
  initialOpenAuth = false,
  onOpenAuth,
  onOpenPersonalDetails,
}) => {
  const insets = useSafeAreaInsets();
  const {
    currentUser,
    authToken,
    loginUser,
    registerUser,
    logoutUser,
    updateUserProfile,
    userAds,
    myRequests,
    showToast,
  } = useStore();

  const [reqModalStatus, setReqModalStatus] = useState<'open' | 'pending' | 'rejected' | null>(null);
  const [editingReq, setEditingReq] = useState<any | null>(null);
  const [editReqTitle, setEditReqTitle] = useState('');
  const [editReqBudget, setEditReqBudget] = useState('');
  const [editReqCondition, setEditReqCondition] = useState('');
  const [editReqLocation, setEditReqLocation] = useState('');
  const [editReqNotes, setEditReqNotes] = useState('');
  const [savingReq, setSavingReq] = useState(false);

  const [authModalOpen, setAuthModalOpen] = useState(initialOpenAuth);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [submitting, setSubmitting] = useState(false);

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editFirstName, setEditFirstName] = useState('');
  const [editLastName, setEditLastName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editCity, setEditCity] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const profileCompletion = useMemo(() => {
    if (!currentUser) return 0;
    const fields = [
      currentUser.firstname,
      currentUser.lastname,
      currentUser.email,
      currentUser.phone,
      currentUser.address,
      currentUser.province,
      currentUser.district,
      currentUser.city,
      currentUser.nic,
    ];
    const filled = fields.filter(f => Boolean(f && String(f).trim())).length;
    return Math.round((filled / fields.length) * 100);
  }, [currentUser]);

  const openEditProfile = () => {
    if (!currentUser) {
      if (onOpenAuth) {
        onOpenAuth();
      } else {
        setAuthMode('login');
        setAuthModalOpen(true);
      }
      return;
    }
    if (onOpenPersonalDetails) {
      onOpenPersonalDetails();
      return;
    }
    setEditFirstName(currentUser.firstname || '');
    setEditLastName(currentUser.lastname || '');
    setEditPhone(currentUser.phone || '');
    setEditAddress(currentUser.address || '');
    setEditCity(currentUser.city || '');
    setEditModalOpen(true);
  };

  const handleSaveProfile = async () => {
    if (!editFirstName.trim() || !editLastName.trim() || !editPhone.trim()) {
      showToast('First name, last name, and phone are required');
      return;
    }
    setSavingProfile(true);
    const ok = await updateUserProfile({
      firstname: editFirstName.trim(),
      lastname: editLastName.trim(),
      phone: editPhone.trim(),
      address: editAddress.trim(),
      city: editCity.trim(),
    });
    setSavingProfile(false);
    if (ok) {
      setEditModalOpen(false);
    }
  };

  // Auth inputs
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [firstname, setFirstname] = useState('');
  const [lastname, setLastname] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [nic, setNic] = useState('');

  const counts = useMemo(
    () => ({
      active: userAds.filter(a => a.status === 'active').length,
      pending: userAds.filter(a => a.status === 'pending').length,
      deactive: userAds.filter(
        a => a.status === 'deactive' || a.status === 'rejected',
      ).length,
    }),
    [userAds],
  );

  const AD_BOXES: {
    status: AdStatus;
    label: string;
    count: number;
    icon: IconName;
    color: string;
    bgColor: string;
  }[] = [
    {
      status: 'active',
      label: 'Live Ads',
      count: counts.active,
      icon: 'tag-check-outline',
      color: COLORS.primary,
      bgColor: COLORS.primaryLight,
    },
    {
      status: 'pending',
      label: 'Pending',
      count: counts.pending,
      icon: 'clock-outline',
      color: '#D97706',
      bgColor: '#FFFBEB',
    },
    {
      status: 'deactive',
      label: 'Deactive Ads',
      count: counts.deactive,
      icon: 'pause-circle-outline',
      color: '#64748B',
      bgColor: '#F1F5F9',
    },
  ];

  const handleAuthSubmit = async () => {
    setSubmitting(true);
    let ok = false;
    if (authMode === 'login') {
      ok = await loginUser(identifier, password);
    } else {
      ok = await registerUser({
        username,
        firstname,
        lastname,
        email,
        phone,
        password,
        nic: nic || undefined,
        user_type: 'reseller',
      });
    }
    setSubmitting(false);
    if (ok) {
      setAuthModalOpen(false);
      setPassword('');
    }
  };

  const openEditRequest = (r: any) => {
    setEditingReq(r);
    setEditReqTitle(r.title || '');
    setEditReqBudget(String(r.budget ?? 0));
    setEditReqCondition(r.condition_pref || r.conditionPref || 'Any Clean Condition');
    setEditReqLocation(r.location || 'Colombo');
    setEditReqNotes(r.notes || '');
  };

  if (editingReq) {
    return (
      <View style={[styles.container, { paddingTop: Math.max(insets.top, 14) }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: SPACING.md, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: COLORS.border, backgroundColor: COLORS.surface, gap: 10 }}>
          <TouchableOpacity onPress={() => setEditingReq(null)} style={{ padding: 4 }}>
            <Icon name="arrow-left" size={22} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <Text style={{ fontSize: 17, fontWeight: '800', color: COLORS.textPrimary }}>
            Edit Buyer Request
          </Text>
        </View>
        <ScrollView contentContainerStyle={{ padding: SPACING.md, gap: 12 }}>
          <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.textSecondary }}>Phone / Part Needed</Text>
          <TextInput
            value={editReqTitle}
            onChangeText={setEditReqTitle}
            placeholder="e.g. iPhone 13 Pro 256GB"
            style={styles.input}
          />
          <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.textSecondary }}>Target Budget (Rs.)</Text>
          <TextInput
            value={editReqBudget}
            onChangeText={setEditReqBudget}
            keyboardType="numeric"
            placeholder="0"
            style={styles.input}
          />
          <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.textSecondary }}>Condition</Text>
          <TextInput
            value={editReqCondition}
            onChangeText={setEditReqCondition}
            placeholder="Brand New / Used"
            style={styles.input}
          />
          <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.textSecondary }}>Location</Text>
          <TextInput
            value={editReqLocation}
            onChangeText={setEditReqLocation}
            placeholder="Colombo"
            style={styles.input}
          />
          <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.textSecondary }}>Notes</Text>
          <TextInput
            value={editReqNotes}
            onChangeText={setEditReqNotes}
            placeholder="Additional details..."
            multiline
            style={[styles.input, { minHeight: 80, textAlignVertical: 'top' }]}
          />
          <TouchableOpacity
            disabled={savingReq}
            onPress={() => {
              if (!editReqTitle.trim()) {
                showToast('Enter the phone or part you need');
                return;
              }
              const numBudget = editReqBudget.trim() ? Number(editReqBudget.replace(/,/g, '')) : 0;
              if (Number.isNaN(numBudget) || numBudget < 0) {
                showToast('Enter a valid target budget');
                return;
              }
              if (!authToken) return;
              setSavingReq(true);
              api
                .updateRequest(
                  editingReq.request_id,
                  {
                    title: editReqTitle.trim(),
                    category: editingReq.category || 'phone',
                    budget: numBudget,
                    condition_pref: editReqCondition.trim() || 'Any Clean Condition',
                    location: editReqLocation.trim() || 'Colombo',
                    notes: editReqNotes.trim(),
                  },
                  authToken,
                )
                .then(() => {
                  showToast('Request updated & sent for admin approval');
                  setEditingReq(null);
                  setReqModalStatus('pending');
                })
                .catch((err: any) => showToast(err?.message || 'Failed to update request'))
                .finally(() => setSavingReq(false));
            }}
            style={[styles.submitBtn, { marginTop: 8, opacity: savingReq ? 0.6 : 1 }]}>
            <Text style={styles.submitText}>
              {savingReq ? 'Saving...' : 'Save & Send for Approval'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  if (reqModalStatus !== null) {
    const filteredReqs = myRequests.filter(r => r.status === reqModalStatus);
    return (
      <View style={[styles.container, { paddingTop: Math.max(insets.top, 14) }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: SPACING.md, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: COLORS.border, backgroundColor: COLORS.surface, gap: 10 }}>
          <TouchableOpacity onPress={() => setReqModalStatus(null)} style={{ padding: 4 }}>
            <Icon name="arrow-left" size={22} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <Text style={{ fontSize: 17, fontWeight: '800', color: COLORS.textPrimary }}>
            {reqModalStatus === 'open'
              ? 'Live Buyer Requests'
              : reqModalStatus === 'pending'
              ? 'Pending Buyer Requests'
              : 'Rejected Buyer Requests'}
          </Text>
        </View>
        <ScrollView contentContainerStyle={{ padding: SPACING.md, gap: 10 }}>
          {filteredReqs.length === 0 ? (
            <Text style={{ color: COLORS.textSecondary, textAlign: 'center', paddingVertical: 30 }}>
              No requests in this category.
            </Text>
          ) : (
            filteredReqs.map((r, idx) => {
              const daysLeft = r.expires_at
                ? Math.max(0, Math.ceil((new Date(r.expires_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
                : null;
              return (
                <View
                  key={`${r.request_id ?? idx}`}
                  style={{
                    backgroundColor: COLORS.surface,
                    borderRadius: RADIUS.md,
                    padding: SPACING.md,
                    borderWidth: 1,
                    borderColor: COLORS.border,
                    gap: 4,
                  }}>
                  <Text style={{ fontSize: 15, fontWeight: '800', color: COLORS.textPrimary }}>
                    {r.title}
                  </Text>
                  <Text style={{ fontSize: 12, color: COLORS.textSecondary }}>
                    Rs. {Number(r.budget || 0).toLocaleString()} • {r.location} • {r.condition_pref || r.conditionPref}
                  </Text>
                  {daysLeft !== null && r.status === 'open' && (
                    <Text style={{ fontSize: 11, color: COLORS.primary, fontWeight: '700' }}>
                      {daysLeft} days left
                    </Text>
                  )}
                  {r.reject_reason && (
                    <Text style={{ fontSize: 11, color: '#DC2626', fontWeight: '700' }}>
                      Reason: {r.reject_reason}
                    </Text>
                  )}
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
                    {r.request_id && authToken && (
                      <TouchableOpacity
                        onPress={() => openEditRequest(r)}
                        style={{
                          backgroundColor: '#EFF6FF',
                          paddingHorizontal: 12,
                          paddingVertical: 6,
                          borderRadius: RADIUS.sm,
                        }}>
                        <Text style={{ fontSize: 12, fontWeight: '800', color: '#2563EB' }}>
                          Edit
                        </Text>
                      </TouchableOpacity>
                    )}
                    {(r.status === 'open' || r.status === 'pending') && r.request_id && authToken && (
                      <TouchableOpacity
                        onPress={() => {
                          api.updateRequestStatus(r.request_id, 'closed', authToken)
                            .then(() => {
                              showToast('Request deactivated');
                              setReqModalStatus(null);
                            })
                            .catch(() => showToast('Failed to deactivate'));
                        }}
                        style={{
                          backgroundColor: '#FEE2E2',
                          paddingHorizontal: 12,
                          paddingVertical: 6,
                          borderRadius: RADIUS.sm,
                        }}>
                        <Text style={{ fontSize: 12, fontWeight: '800', color: '#DC2626' }}>
                          Deactivate
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      showsVerticalScrollIndicator={false}>
      <View
        style={[
          styles.hero,
          { paddingTop: Math.max(insets.top, 16) },
        ]}>
        <View style={styles.profileRow}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {currentUser
                ? `${currentUser.firstname[0] || ''}${
                    currentUser.lastname[0] || ''
                  }`.toUpperCase()
                : 'SM'}
            </Text>
          </View>
          <View style={styles.profileInfo}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={styles.name}>
                {currentUser
                  ? `${currentUser.firstname} ${currentUser.lastname}`
                  : 'Guest Member'}
              </Text>
              {currentUser && profileCompletion === 100 && (
                <Icon name="check-decagram" size={18} color="#22C55E" />
              )}
            </View>
            <View style={styles.tierPill}>
              <Text style={styles.tierText}>
                {currentUser ? `@${currentUser.username}` : 'SalesMart'}
              </Text>
            </View>
            {currentUser && (
              <View style={{ marginTop: 6, gap: 3 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                  <Icon name="email-outline" size={12} color="#94A3B8" />
                  <Text style={{ fontSize: 11, color: '#E2E8F0', fontWeight: '600' }}>
                    {currentUser.email}
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                  <Icon name="phone-outline" size={12} color="#94A3B8" />
                  <Text style={{ fontSize: 11, color: '#E2E8F0', fontWeight: '600' }}>
                    {currentUser.phone}
                  </Text>
                </View>
              </View>
            )}
          </View>

          {currentUser ? (
            <TouchableOpacity onPress={logoutUser} style={styles.authBtn}>
              <Text style={styles.authBtnText}>Logout</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              onPress={() => {
                if (onOpenAuth) {
                  onOpenAuth();
                } else {
                  setAuthMode('login');
                  setAuthModalOpen(true);
                }
              }}
              style={styles.authBtn}>
              <Text style={styles.authBtnText}>Sign In</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Profile Completion Card (hidden once 100% complete) */}
      {(!currentUser || profileCompletion < 100) && (
        <View style={styles.completionCard}>
        <View style={styles.completionHead}>
          <View style={{ flex: 1 }}>
            <Text style={styles.completionTitle}>Profile Completion</Text>
            <Text style={styles.completionSub}>
              {currentUser
                ? profileCompletion === 100
                  ? 'Your profile is 100% complete!'
                  : 'Fill your address & city to complete your profile'
                : 'Sign in to view and complete your profile'}
            </Text>
          </View>
          <View style={styles.percentPill}>
            <Text style={styles.percentText}>{profileCompletion}%</Text>
          </View>
        </View>

        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${profileCompletion}%` },
            ]}
          />
        </View>

        <TouchableOpacity
          activeOpacity={0.88}
          onPress={openEditProfile}
          style={styles.editProfileBtn}>
          <Icon name="account-edit-outline" size={17} color={COLORS.primary} />
          <Text style={styles.editProfileText}>
            {currentUser ? 'Edit / Complete Profile' : 'Sign In to Edit Profile'}
          </Text>
        </TouchableOpacity>
      </View>
      )}

      {/* 3 Ad Status Boxes */}
      <View style={styles.adsRow}>
        {AD_BOXES.map(box => (
          <TouchableOpacity
            key={box.status}
            activeOpacity={0.88}
            onPress={() => onOpenAds(box.status)}
            style={styles.adBox}>
            <View
              style={[styles.adIconWrap, { backgroundColor: box.bgColor }]}>
              <Icon name={box.icon} size={22} color={box.color} />
            </View>
            <Text style={[styles.adCount, { color: box.color }]}>
              {box.count}
            </Text>
            <Text style={styles.adLabel}>{box.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* My Requests Status */}
      {currentUser && (
        <View style={styles.completionCard}>
          <Text style={styles.completionTitle}>My Buyer Requests</Text>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
            <TouchableOpacity
              onPress={() => setReqModalStatus('open')}
              style={[styles.percentPill, { flex: 1, alignItems: 'center' }]}>
              <Text style={styles.percentText}>
                Live: {myRequests.filter(r => r.status === 'open').length}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setReqModalStatus('pending')}
              style={[styles.percentPill, { flex: 1, alignItems: 'center', backgroundColor: '#FFFBEB' }]}>
              <Text style={[styles.percentText, { color: '#D97706' }]}>
                Pending: {myRequests.filter(r => r.status === 'pending').length}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setReqModalStatus('rejected')}
              style={[styles.percentPill, { flex: 1, alignItems: 'center', backgroundColor: '#FEF2F2' }]}>
              <Text style={[styles.percentText, { color: '#DC2626' }]}>
                Rejected: {myRequests.filter(r => r.status === 'rejected').length}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <View style={styles.card}>
        {MENU_ITEMS.map((item, idx) => (
          <TouchableOpacity
            key={item.label}
            onPress={() => {
              if (item.action === 'personal') {
                openEditProfile();
              } else {
                showToast(`${item.label} (Active)`);
              }
            }}
            style={[
              styles.menuRow,
              idx === MENU_ITEMS.length - 1 && styles.menuRowLast,
            ]}>
            <View style={styles.menuLeft}>
              <Icon name={item.icon} size={21} color={COLORS.secondary} />
              <Text style={styles.menuLabel}>{item.label}</Text>
            </View>
            <View style={styles.menuRight}>
              <Text style={styles.menuValue}>{item.value}</Text>
              <Icon name="chevron-right" size={18} color={COLORS.textMuted} />
            </View>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.brandFooter}>
        <Image
          source={require('../../assets/icon.png')}
          style={styles.footerLogo}
          resizeMode="cover"
        />
        <Text style={styles.footerBrand}>SalesMart</Text>
        <Text style={styles.footerPowered}>Powered by Team Infinix</Text>
      </View>

      {/* Edit Profile Modal */}
      <Modal
        visible={editModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setEditModalOpen(false)}>
        <View style={styles.modalBackdrop}>
          <ScrollView contentContainerStyle={styles.modalCard}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>Complete Your Profile</Text>
              <TouchableOpacity onPress={() => setEditModalOpen(false)}>
                <Icon name="close" size={22} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <TextInput
              value={editFirstName}
              onChangeText={setEditFirstName}
              placeholder="First Name"
              placeholderTextColor={COLORS.textMuted}
              style={styles.input}
            />
            <TextInput
              value={editLastName}
              onChangeText={setEditLastName}
              placeholder="Last Name"
              placeholderTextColor={COLORS.textMuted}
              style={styles.input}
            />
            <TextInput
              value={editPhone}
              onChangeText={setEditPhone}
              keyboardType="phone-pad"
              placeholder="Phone Number"
              placeholderTextColor={COLORS.textMuted}
              style={styles.input}
            />
            <TextInput
              value={editAddress}
              onChangeText={setEditAddress}
              placeholder="Address (Street / Area)"
              placeholderTextColor={COLORS.textMuted}
              style={styles.input}
            />
            <TextInput
              value={editCity}
              onChangeText={setEditCity}
              placeholder="City (e.g. Colombo, Kandy, Galle)"
              placeholderTextColor={COLORS.textMuted}
              style={styles.input}
            />

            <TouchableOpacity
              disabled={savingProfile}
              onPress={handleSaveProfile}
              style={styles.submitBtn}>
              <Text style={styles.submitText}>
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>

      {/* Login / Register Modal */}
      <Modal
        visible={authModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setAuthModalOpen(false)}>
        <View style={styles.modalBackdrop}>
          <ScrollView contentContainerStyle={styles.modalCard}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>
                {authMode === 'login' ? 'Sign In to SalesMart' : 'Create Account'}
              </Text>
              <TouchableOpacity onPress={() => setAuthModalOpen(false)}>
                <Icon name="close" size={22} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <View style={styles.modeRow}>
              <TouchableOpacity
                onPress={() => setAuthMode('login')}
                style={[
                  styles.modeBtn,
                  authMode === 'login' && styles.modeBtnActive,
                ]}>
                <Text
                  style={[
                    styles.modeText,
                    authMode === 'login' && styles.modeTextActive,
                  ]}>
                  Sign In
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setAuthMode('register')}
                style={[
                  styles.modeBtn,
                  authMode === 'register' && styles.modeBtnActive,
                ]}>
                <Text
                  style={[
                    styles.modeText,
                    authMode === 'register' && styles.modeTextActive,
                  ]}>
                  Register
                </Text>
              </TouchableOpacity>
            </View>

            {authMode === 'login' ? (
              <>
                <TextInput
                  value={identifier}
                  onChangeText={setIdentifier}
                  autoCapitalize="none"
                  placeholder="Email or Username"
                  placeholderTextColor={COLORS.textMuted}
                  style={styles.input}
                />
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  placeholder="Password"
                  placeholderTextColor={COLORS.textMuted}
                  style={styles.input}
                />
              </>
            ) : (
              <>
                <TextInput
                  value={username}
                  onChangeText={setUsername}
                  autoCapitalize="none"
                  placeholder="Username (e.g. kasun_lk)"
                  placeholderTextColor={COLORS.textMuted}
                  style={styles.input}
                />
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TextInput
                    value={firstname}
                    onChangeText={setFirstname}
                    placeholder="First Name"
                    placeholderTextColor={COLORS.textMuted}
                    style={[styles.input, { flex: 1 }]}
                  />
                  <TextInput
                    value={lastname}
                    onChangeText={setLastname}
                    placeholder="Last Name"
                    placeholderTextColor={COLORS.textMuted}
                    style={[styles.input, { flex: 1 }]}
                  />
                </View>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  placeholder="Email"
                  placeholderTextColor={COLORS.textMuted}
                  style={styles.input}
                />
                <TextInput
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  placeholder="Phone (e.g. 0771234567)"
                  placeholderTextColor={COLORS.textMuted}
                  style={styles.input}
                />
                <TextInput
                  value={nic}
                  onChangeText={setNic}
                  placeholder="NIC (Optional)"
                  placeholderTextColor={COLORS.textMuted}
                  style={styles.input}
                />
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  placeholder="Password (min 6 chars)"
                  placeholderTextColor={COLORS.textMuted}
                  style={styles.input}
                />
              </>
            )}

            <TouchableOpacity
              disabled={submitting}
              onPress={handleAuthSubmit}
              style={styles.submitBtn}>
              <Text style={styles.submitText}>
                {submitting
                  ? 'Please wait...'
                  : authMode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  hero: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xl,
    borderBottomLeftRadius: RADIUS.xl,
    borderBottomRightRadius: RADIUS.xl,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: COLORS.textOnPrimary,
    fontSize: 20,
    fontWeight: '900',
  },
  profileInfo: {
    flex: 1,
  },
  name: {
    fontSize: 19,
    fontWeight: '900',
    color: COLORS.textOnDark,
  },
  tierPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
    marginTop: 4,
  },
  tierText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.accent,
  },
  authBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
  },
  authBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
  },
  completionCard: {
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.card,
  },
  completionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  completionTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.textPrimary,
  },
  completionSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  percentPill: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  percentText: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.primary,
  },
  progressTrack: {
    height: 8,
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.full,
    overflow: 'hidden',
    marginTop: SPACING.sm,
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.full,
  },
  editProfileBtn: {
    marginTop: SPACING.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primaryLight,
  },
  editProfileText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.primary,
  },
  adsRow: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
    marginTop: SPACING.md,
    gap: SPACING.sm,
  },
  adBox: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.sm,
    alignItems: 'center',
    ...SHADOWS.card,
  },
  adIconWrap: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  adCount: {
    fontSize: 22,
    fontWeight: '900',
  },
  adLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginTop: 2,
    textAlign: 'center',
  },
  card: {
    backgroundColor: COLORS.surface,
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.md,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    ...SHADOWS.card,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  menuRowLast: {
    borderBottomWidth: 0,
  },
  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  menuLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  menuRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  menuValue: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  brandFooter: {
    alignItems: 'center',
    paddingVertical: SPACING.xl,
    gap: 4,
  },
  footerLogo: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.md,
    marginBottom: 4,
  },
  footerBrand: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.textPrimary,
  },
  footerPowered: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(11, 17, 32, 0.55)',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    gap: SPACING.md,
    ...SHADOWS.elevated,
  },
  modalHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.textPrimary,
  },
  modeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.background,
    alignItems: 'center',
  },
  modeBtnActive: {
    backgroundColor: COLORS.secondary,
  },
  modeText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  modeTextActive: {
    color: '#FFFFFF',
  },
  input: {
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    height: 44,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  submitBtn: {
    backgroundColor: COLORS.primary,
    height: 48,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
  },
});
