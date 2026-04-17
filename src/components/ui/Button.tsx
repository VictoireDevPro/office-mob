import { memo, useCallback } from 'react';
import {
  Pressable,
  Text,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
  PressableProps,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { colors } from '@/theme/colors';
import { spacing, borderRadius } from '@/theme/spacing';
import { typography } from '@/theme/typography';

export interface ButtonProps extends Omit<PressableProps, 'style'> {
  children: string;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: ViewStyle;
}

const Button = memo(function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = false,
  onPress,
  style,
  ...props
}: ButtonProps) {
  const handlePress = useCallback(
    (e: any) => {
      if (!disabled && !loading) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress?.(e);
      }
    },
    [disabled, loading, onPress]
  );

  const isDisabled = disabled || loading;

  return (
    <Pressable
      onPress={handlePress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        styles[`variant_${variant}`],
        styles[`size_${size}`],
        fullWidth && styles.fullWidth,
        pressed && !isDisabled && styles[`variant_${variant}_pressed`],
        isDisabled && styles.disabled,
        style,
      ]}
      {...props}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === 'primary' || variant === 'destructive' ? colors.white : colors.primary}
        />
      ) : (
        <Text
          style={[
            styles.text,
            styles[`text_${variant}`],
            styles[`text_${size}`],
            isDisabled && styles.textDisabled,
          ]}
        >
          {children}
        </Text>
      )}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.lg,
    borderCurve: 'continuous',
  } as ViewStyle,
  fullWidth: {
    width: '100%',
  },
  disabled: {
    opacity: 0.5,
  },

  // Variants
  variant_primary: {
    backgroundColor: colors.primary,
  },
  variant_primary_pressed: {
    backgroundColor: colors.primaryDark,
  },
  variant_secondary: {
    backgroundColor: colors.gray100,
  },
  variant_secondary_pressed: {
    backgroundColor: colors.gray200,
  },
  variant_outline: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: colors.border,
  },
  variant_outline_pressed: {
    backgroundColor: colors.gray50,
  },
  variant_ghost: {
    backgroundColor: 'transparent',
  },
  variant_ghost_pressed: {
    backgroundColor: colors.gray100,
  },
  variant_destructive: {
    backgroundColor: colors.error,
  },
  variant_destructive_pressed: {
    backgroundColor: colors.errorLight,
  },

  // Sizes
  size_sm: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    minHeight: 36,
  },
  size_md: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    minHeight: 44,
  },
  size_lg: {
    paddingHorizontal: spacing[6],
    paddingVertical: spacing[4],
    minHeight: 52,
  },

  // Text
  text: {
    ...typography.button,
  } as TextStyle,
  textDisabled: {
    opacity: 0.7,
  },
  text_primary: {
    color: colors.white,
  },
  text_secondary: {
    color: colors.text,
  },
  text_outline: {
    color: colors.text,
  },
  text_ghost: {
    color: colors.primary,
  },
  text_destructive: {
    color: colors.white,
  },
  text_sm: {
    ...typography.buttonSmall,
  } as TextStyle,
  text_md: {
    ...typography.button,
  } as TextStyle,
  text_lg: {
    ...typography.button,
    fontSize: 18,
  } as TextStyle,
});

export { Button };
