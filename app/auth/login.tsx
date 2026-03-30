/**
 * Login Screen
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { signInWithEmail } from '../../services/auth';
import { Colors, Spacing, Radius, Typography } from '../../constants/theme';
import Svg, { Circle, Line } from 'react-native-svg';

const LOGO_SIZE = 80;

function RadarLogo() {
  const cx = LOGO_SIZE / 2;
  const r = LOGO_SIZE / 2 - 3;
  return (
    <Svg width={LOGO_SIZE} height={LOGO_SIZE}>
      {[0.25, 0.5, 0.75, 1].map((f, i) => (
        <Circle key={i} cx={cx} cy={cx} r={r * f} stroke={Colors.radarGreen}
          strokeWidth={i === 3 ? 2 : 1} fill="none" opacity={0.3 + i * 0.15} />
      ))}
      <Line x1={cx} y1={3} x2={cx} y2={LOGO_SIZE - 3} stroke={Colors.radarGreen} strokeWidth={1} opacity={0.3} />
      <Line x1={3} y1={cx} x2={LOGO_SIZE - 3} y2={cx} stroke={Colors.radarGreen} strokeWidth={1} opacity={0.3} />
      <Circle cx={cx} cy={cx} r={4} fill={Colors.radarGreen} />
      <Line x1={cx} y1={cx} x2={cx} y2={3} stroke={Colors.radarGreen} strokeWidth={2} opacity={0.9} />
    </Svg>
  );
}

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  async function handleLogin() {
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }
    setError('');
    setIsLoading(true);
    try {
      const { error: authError } = await signInWithEmail(email.trim(), password);
      if (authError) {
        setError(authError);
      } else {
        router.replace('/(tabs)');
      }
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <LinearGradient
        colors={[Colors.backgroundMid, Colors.background, Colors.background]}
        style={StyleSheet.absoluteFill}
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.kav}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Logo */}
          <View style={styles.logoContainer}>
            <RadarLogo />
            <Text style={styles.appName}>DRAGON RADAR</Text>
            <Text style={styles.tagline}>Find your trusted circle</Text>
          </View>

          {/* Form */}
          <View style={styles.form}>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>EMAIL</Text>
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="your@email.com"
                placeholderTextColor={Colors.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>PASSWORD</Text>
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••"
                placeholderTextColor={Colors.textMuted}
                secureTextEntry
              />
            </View>

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <TouchableOpacity
              style={styles.loginButton}
              onPress={handleLogin}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color={Colors.textInverse} />
              ) : (
                <Text style={styles.loginButtonText}>SIGN IN</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.forgotBtn}
              onPress={() => router.push('/auth/forgot-password' as any)}
            >
              <Text style={styles.forgotText}>Forgot password?</Text>
            </TouchableOpacity>
          </View>

          {/* Sign up */}
          <View style={styles.signupRow}>
            <Text style={styles.signupText}>Don't have an account? </Text>
            <TouchableOpacity onPress={() => router.push('/auth/signup')}>
              <Text style={styles.signupLink}>Create one</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  kav: { flex: 1 },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: Spacing.screenPadding,
    justifyContent: 'center',
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: Spacing.xxl,
    paddingTop: Spacing.xxl,
  },
  appName: {
    color: Colors.radarGreen,
    fontSize: Typography.fontSize.xxl,
    fontWeight: Typography.fontWeight.bold,
    letterSpacing: Typography.letterSpacing.widest,
    marginTop: Spacing.md,
  },
  tagline: {
    color: Colors.textMuted,
    fontSize: Typography.fontSize.sm,
    marginTop: Spacing.xs,
    letterSpacing: Typography.letterSpacing.wide,
  },
  form: { marginBottom: Spacing.xl },
  inputGroup: { marginBottom: Spacing.md },
  inputLabel: {
    color: Colors.textMuted,
    fontSize: Typography.fontSize.xs,
    fontWeight: Typography.fontWeight.bold,
    letterSpacing: Typography.letterSpacing.widest,
    marginBottom: Spacing.xs,
  },
  input: {
    backgroundColor: Colors.backgroundCard,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.md,
    height: 52,
    color: Colors.textPrimary,
    fontSize: Typography.fontSize.base,
    borderWidth: 1,
    borderColor: Colors.borderCard,
  },
  errorText: {
    color: Colors.statusDenied,
    fontSize: Typography.fontSize.sm,
    marginBottom: Spacing.md,
  },
  loginButton: {
    height: 54,
    backgroundColor: Colors.radarGreen,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.sm,
    shadowColor: Colors.radarGreen,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  loginButtonText: {
    color: Colors.textInverse,
    fontSize: Typography.fontSize.base,
    fontWeight: Typography.fontWeight.bold,
    letterSpacing: Typography.letterSpacing.widest,
  },
  forgotBtn: { alignItems: 'center', marginTop: Spacing.md },
  forgotText: { color: Colors.textMuted, fontSize: Typography.fontSize.sm },
  signupRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingBottom: Spacing.xxl,
  },
  signupText: { color: Colors.textMuted, fontSize: Typography.fontSize.base },
  signupLink: {
    color: Colors.radarGreen,
    fontSize: Typography.fontSize.base,
    fontWeight: Typography.fontWeight.semibold,
  },
});
