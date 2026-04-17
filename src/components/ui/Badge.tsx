import { memo } from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { colors } from '@/theme/colors';
import { spacing, borderRadius } from '@/theme/spacing';
import { typography } from '@/theme/typography';

export interface BadgeProps {
  children: string;
  variant?: 'default' | 'secondary' | 'success' | 'warning' | 'error' | 'info';
  size?: 'sm' | 'md';
  style?: ViewStyle;
}

const Badge = memo(function Badge({
  children,
  variant = 'default',
  size = 'md',
  style,
}: BadgeProps) {
  return (
    <View style={[styles.badge, styles[`variant_${variant}`], styles[`size_${size}`], style]}>
      <Text style={[styles.text, styles[`text_${variant}`], styles[`text_${size}`]]}>
        {children}
      </Text>
    </View>
  );
});

const styles = StyleSheet.create({
  badge: {
    borderRadius: borderRadius.full,
    borderCurve: 'continuous',
    alignSelf: 'flex-start',
  },

  // Sizes
  size_sm: {
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[0.5],
  },
  size_md: {
    paddingHorizontal: spacing[2.5],
    paddingVertical: spacing[1],
  },

  // Variants
  variant_default: {
    backgroundColor: colors.gray100,
  },
  variant_secondary: {
    backgroundColor: colors.gray200,
  },
  variant_success: {
    backgroundColor: '#DCFCE7', // green-100
  },
  variant_warning: {
    backgroundColor: '#FEF3C7', // amber-100
  },
  variant_error: {
    backgroundColor: '#FEE2E2', // red-100
  },
  variant_info: {
    backgroundColor: '#CFFAFE', // cyan-100
  },

  // Text
  text: {
    ...typography.labelSmall,
  } as TextStyle,
  text_sm: {
    fontSize: 10,
  },
  text_md: {
    fontSize: 12,
  },
  text_default: {
    color: colors.gray700,
  },
  text_secondary: {
    color: colors.gray600,
  },
  text_success: {
    color: '#15803D', // green-700
  },
  text_warning: {
    color: '#B45309', // amber-700
  },
  text_error: {
    color: '#B91C1C', // red-700
  },
  text_info: {
    color: '#0E7490', // cyan-700
  },
});

export { Badge };
