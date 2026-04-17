import { useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, Image } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { changeLanguage } from '@/i18n';
import { colors } from '@/theme/colors';
import { spacing, borderRadius } from '@/theme/spacing';
import { typography } from '@/theme/typography';

export default function LanguageScreen() {
  const insets = useSafeAreaInsets();

  const handleSelectLanguage = useCallback(async (language: 'fr' | 'en') => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await changeLanguage(language);
    router.push('/(onboarding)/authenticate');
  }, []);

  return (
    <View style={[styles.container, { paddingTop: insets.top + spacing[8] }]}>
      {/* Logo */}
      <View style={styles.logoContainer}>
        <View style={styles.logo}>
          <Image source={require('../../assets/logo.png')} style={styles.logoImage} resizeMode="contain" />
        </View>
      </View>

      {/* Title */}
      <View style={styles.titleContainer}>
        <Text style={styles.title}>Choisissez votre langue</Text>
        <Text style={styles.subtitle}>Choose your language</Text>
      </View>

      {/* Language options */}
      <View style={styles.options}>
        <Pressable
          onPress={() => handleSelectLanguage('fr')}
          style={({ pressed }) => [
            styles.option,
            pressed && styles.optionPressed,
          ]}
        >
          <Text style={styles.flag}>🇫🇷</Text>
          <Text style={styles.optionText}>Français</Text>
          <Ionicons name="chevron-forward" size={24} color={colors.textSecondary} />
        </Pressable>

        <Pressable
          onPress={() => handleSelectLanguage('en')}
          style={({ pressed }) => [
            styles.option,
            pressed && styles.optionPressed,
          ]}
        >
          <Text style={styles.flag}>🇬🇧</Text>
          <Text style={styles.optionText}>English</Text>
          <Ionicons name="chevron-forward" size={24} color={colors.textSecondary} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing[6],
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: spacing[12],
  },
  logo: {
    width: 96,
    height: 96,
    borderRadius: 24,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[4],
    overflow: 'hidden',
  },
  logoImage: {
    width: 72,
    height: 72,
  },
  appName: {
    ...typography.h4,
    color: colors.text,
  },
  titleContainer: {
    alignItems: 'center',
    marginBottom: spacing[10],
  },
  title: {
    ...typography.h2,
    color: colors.text,
    textAlign: 'center',
    marginBottom: spacing[2],
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  options: {
    gap: spacing[4],
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    padding: spacing[5],
    borderRadius: borderRadius.xl,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing[4],
  },
  optionPressed: {
    backgroundColor: colors.gray50,
    borderColor: colors.primary,
  },
  flag: {
    fontSize: 32,
  },
  optionText: {
    ...typography.h5,
    color: colors.text,
    flex: 1,
  },
});
