import React, { useEffect, useState } from 'react';
import {
  Image,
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
import { api } from '../services/api';
import { useStore } from '../state/StoreContext';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme/tokens';

interface AuthScreenProps {
  initialMode?: 'login' | 'register';
  onBack: () => void;
  onSuccess: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  initialMode = 'login',
  onBack,
  onSuccess,
}) => {
  const insets = useSafeAreaInsets();
  const { loginUser, registerUser, showToast } = useStore();

  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [submitting, setSubmitting] = useState(false);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [username, setUsername] = useState('');
  const [firstname, setFirstname] = useState('');
  const [lastname, setLastname] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  const [usernameAvail, setUsernameAvail] = useState<boolean | null>(null);
  const [emailAvail, setEmailAvail] = useState<boolean | null>(null);
  const [phoneAvail, setPhoneAvail] = useState<boolean | null>(null);

  const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>_\-+=[\]\\/;'`~]/.test(
    password,
  );
  const isPasswordValid = password.length >= 6 && hasSpecialChar;
  const passwordsMatch =
    confirmPassword.length > 0 && password === confirmPassword;

  useEffect(() => {
    if (mode !== 'register') return;
    const u = username.trim();
    if (u.length < 3) {
      setUsernameAvail(null);
      return;
    }
    const t = setTimeout(() => {
      api
        .checkAvailability({ username: u })
        .then(r => setUsernameAvail(r.usernameAvailable))
        .catch(() => setUsernameAvail(null));
    }, 300);
    return () => clearTimeout(t);
  }, [username, mode]);

  useEffect(() => {
    if (mode !== 'register') return;
    const e = email.trim();
    if (!e.includes('@')) {
      setEmailAvail(null);
      return;
    }
    const t = setTimeout(() => {
      api
        .checkAvailability({ email: e })
        .then(r => setEmailAvail(r.emailAvailable))
        .catch(() => setEmailAvail(null));
    }, 300);
    return () => clearTimeout(t);
  }, [email, mode]);

  useEffect(() => {
    if (mode !== 'register') return;
    const p = phone.trim();
    if (p.length < 9) {
      setPhoneAvail(null);
      return;
    }
    const t = setTimeout(() => {
      api
        .checkAvailability({ phone: p })
        .then(r => setPhoneAvail(r.phoneAvailable))
        .catch(() => setPhoneAvail(null));
    }, 300);
    return () => clearTimeout(t);
  }, [phone, mode]);

  const [otpStep, setOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [resendTimer, setResendTimer] = useState(0);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const t = setTimeout(() => setResendTimer(s => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendTimer]);

  const handleSendOtp = async () => {
    if (
      !username.trim() ||
      !firstname.trim() ||
      !lastname.trim() ||
      !email.trim() ||
      !phone.trim() ||
      !isPasswordValid
    ) {
      showToast('Password must be 6+ chars with a special character');
      return;
    }
    if (!passwordsMatch) {
      showToast('Passwords do not match');
      return;
    }
    if (usernameAvail === false || emailAvail === false || phoneAvail === false) {
      showToast('Username, email, or phone is already registered');
      return;
    }
    setSubmitting(true);
    try {
      await api.sendOtp({ email: email.trim() });
      setOtpStep(true);
      setResendTimer(60);
      showToast('OTP sent to your email');
    } catch (err: any) {
      showToast(err.message || 'Failed to send OTP');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async () => {
    if (mode === 'login') {
      if (!identifier.trim() || !password) {
        showToast('Enter your email/username and password');
        return;
      }
      setSubmitting(true);
      const ok = await loginUser(identifier.trim(), password);
      setSubmitting(false);
      if (ok) onSuccess();
      return;
    }

    if (!otpStep) {
      await handleSendOtp();
      return;
    }

    if (otpCode.trim().length !== 6) {
      showToast('Enter the 6-digit OTP code');
      return;
    }

    setSubmitting(true);
    try {
      await api.verifyOtp({ email: email.trim() }, otpCode.trim());
      const ok = await registerUser({
        username: username.trim(),
        firstname: firstname.trim(),
        lastname: lastname.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
      });
      if (ok) onSuccess();
    } catch (err: any) {
      showToast(err.message || 'Invalid OTP');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(insets.top, 16),
            paddingBottom: Math.max(insets.bottom, 24),
          },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Icon name="arrow-left" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>

        {/* SalesMart Brand Header */}
        <View style={styles.brandHeader}>
          <Image
            source={require('../../assets/icon.png')}
            style={styles.logo}
            resizeMode="cover"
          />
          <Text style={styles.brandName}>SalesMart</Text>
          <Text style={styles.brandTagline}>
            {mode === 'login'
              ? 'Sign in to your SalesMart account'
              : 'Create your SalesMart account'}
          </Text>
        </View>

        {/* Mode Switcher */}
        <View style={styles.modeRow}>
          <TouchableOpacity
            onPress={() => {
              setMode('login');
              setOtpStep(false);
            }}
            style={[styles.modeBtn, mode === 'login' && styles.modeBtnActive]}>
            <Text
              style={[
                styles.modeText,
                mode === 'login' && styles.modeTextActive,
              ]}>
              Sign In
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setMode('register')}
            style={[
              styles.modeBtn,
              mode === 'register' && styles.modeBtnActive,
            ]}>
            <Text
              style={[
                styles.modeText,
                mode === 'register' && styles.modeTextActive,
              ]}>
              Create Account
            </Text>
          </TouchableOpacity>
        </View>

        {/* Form Card */}
        <View style={styles.formCard}>
          {mode === 'login' ? (
            <>
              <Text style={styles.label}>Email, Username or Phone</Text>
              <TextInput
                value={identifier}
                onChangeText={setIdentifier}
                placeholder="e.g. sahan@gmail.com"
                placeholderTextColor={COLORS.textMuted}
                autoCapitalize="none"
                style={styles.input}
              />
              <Text style={styles.label}>Password</Text>
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Enter your password"
                placeholderTextColor={COLORS.textMuted}
                secureTextEntry
                style={styles.input}
              />
            </>
          ) : otpStep ? (
            <>
              <Text style={styles.label}>
                Enter 6-digit OTP sent to {email}
              </Text>
              <TextInput
                value={otpCode}
                onChangeText={t => setOtpCode(t.replace(/\D/g, '').slice(0, 6))}
                keyboardType="number-pad"
                maxLength={6}
                placeholder="123456"
                placeholderTextColor={COLORS.textMuted}
                style={[styles.input, { textAlign: 'center', fontSize: 20, letterSpacing: 6, fontWeight: '900' }]}
              />
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
                <TouchableOpacity onPress={() => setOtpStep(false)}>
                  <Text style={{ fontSize: 12, color: COLORS.textSecondary, fontWeight: '700' }}>
                    Change Email
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  disabled={resendTimer > 0 || submitting}
                  onPress={handleSendOtp}>
                  <Text
                    style={{
                      fontSize: 12,
                      color: resendTimer > 0 ? COLORS.textMuted : COLORS.primary,
                      fontWeight: '800',
                    }}>
                    {resendTimer > 0
                      ? `Resend OTP in ${resendTimer}s`
                      : 'Resend OTP'}
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <>
              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>First Name</Text>
                  <TextInput
                    value={firstname}
                    onChangeText={setFirstname}
                    placeholder="First name"
                    placeholderTextColor={COLORS.textMuted}
                    style={styles.input}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Last Name</Text>
                  <TextInput
                    value={lastname}
                    onChangeText={setLastname}
                    placeholder="Last name"
                    placeholderTextColor={COLORS.textMuted}
                    style={styles.input}
                  />
                </View>
              </View>
              <Text style={styles.label}>Username</Text>
              <TextInput
                value={username}
                onChangeText={setUsername}
                placeholder="Choose a username"
                placeholderTextColor={COLORS.textMuted}
                autoCapitalize="none"
                style={styles.input}
              />
              {usernameAvail !== null && (
                <Text
                  style={[
                    styles.hintText,
                    { color: usernameAvail ? COLORS.success : COLORS.flashRed },
                  ]}>
                  {usernameAvail ? '✓ Username available' : '✕ Username already taken'}
                </Text>
              )}

              <Text style={styles.label}>Email</Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.com"
                placeholderTextColor={COLORS.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
                style={styles.input}
              />
              {emailAvail !== null && (
                <Text
                  style={[
                    styles.hintText,
                    { color: emailAvail ? COLORS.success : COLORS.flashRed },
                  ]}>
                  {emailAvail ? '✓ Email available' : '✕ Email already registered'}
                </Text>
              )}

              <Text style={styles.label}>Phone Number</Text>
              <TextInput
                value={phone}
                onChangeText={setPhone}
                placeholder="077 123 4567"
                placeholderTextColor={COLORS.textMuted}
                keyboardType="phone-pad"
                style={styles.input}
              />
              {phoneAvail !== null && (
                <Text
                  style={[
                    styles.hintText,
                    { color: phoneAvail ? COLORS.success : COLORS.flashRed },
                  ]}>
                  {phoneAvail ? '✓ Phone available' : '✕ Phone already registered'}
                </Text>
              )}

              <Text style={styles.label}>
                Password (6+ chars &amp; special character)
              </Text>
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="e.g. Sales@123"
                placeholderTextColor={COLORS.textMuted}
                secureTextEntry
                style={styles.input}
              />
              {password.length > 0 && (
                <Text
                  style={[
                    styles.hintText,
                    { color: isPasswordValid ? COLORS.success : COLORS.flashRed },
                  ]}>
                  {isPasswordValid
                    ? '✓ Strong password'
                    : '✕ Need 6+ characters & 1 special character (!@#$...)'}
                </Text>
              )}

              <Text style={styles.label}>Confirm Password</Text>
              <TextInput
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="Re-enter password"
                placeholderTextColor={COLORS.textMuted}
                secureTextEntry
                style={styles.input}
              />
              {confirmPassword.length > 0 && (
                <Text
                  style={[
                    styles.hintText,
                    { color: passwordsMatch ? COLORS.success : COLORS.flashRed },
                  ]}>
                  {passwordsMatch
                    ? '✓ Passwords match'
                    : '✕ Passwords do not match'}
                </Text>
              )}
            </>
          )}

          <TouchableOpacity
            disabled={submitting}
            onPress={handleSubmit}
            activeOpacity={0.9}
            style={styles.submitBtn}>
            <Text style={styles.submitText}>
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In to SalesMart'
                : otpStep
                ? 'Verify OTP & Create Account'
                : 'Send OTP & Continue'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.footerWrap}>
          <Text style={styles.footerLabel}>Powered by</Text>
          <Text style={styles.footerBrand}>TeamInfinix</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingHorizontal: SPACING.lg,
    flexGrow: 1,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.card,
  },
  brandHeader: {
    alignItems: 'center',
    marginTop: SPACING.lg,
    marginBottom: SPACING.xl,
  },
  logo: {
    width: 72,
    height: 72,
    borderRadius: 18,
    marginBottom: SPACING.sm,
  },
  brandName: {
    fontSize: 26,
    fontWeight: '900',
    color: COLORS.primary,
    letterSpacing: -0.5,
  },
  brandTagline: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 4,
    fontWeight: '600',
  },
  modeRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 4,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    alignItems: 'center',
  },
  modeBtnActive: {
    backgroundColor: COLORS.primary,
  },
  modeText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textSecondary,
  },
  modeTextActive: {
    color: COLORS.textOnPrimary,
  },
  formCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    gap: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.card,
  },
  row: {
    flexDirection: 'row',
    gap: SPACING.sm,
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
  hintText: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
  submitBtn: {
    marginTop: SPACING.md,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    paddingVertical: 14,
    alignItems: 'center',
    ...SHADOWS.card,
  },
  submitText: {
    color: COLORS.textOnPrimary,
    fontSize: 15,
    fontWeight: '900',
  },
  footerWrap: {
    marginTop: SPACING.xl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  footerLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  footerBrand: {
    fontSize: 13,
    color: COLORS.primary,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
});

