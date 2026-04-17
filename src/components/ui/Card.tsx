import { memo } from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle, Pressable } from 'react-native';
import { colors } from '@/theme/colors';
import { spacing, borderRadius } from '@/theme/spacing';
import { typography } from '@/theme/typography';

export interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  onPress?: () => void;
}

const Card = memo(function Card({ children, style, onPress }: CardProps) {
  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.card,
          pressed && styles.cardPressed,
          style,
        ]}
      >
        {children}
      </Pressable>
    );
  }

  return <View style={[styles.card, style]}>{children}</View>;
});

export interface CardHeaderProps {
  children: React.ReactNode;
  style?: ViewStyle;
}

const CardHeader = memo(function CardHeader({
  children,
  style,
}: CardHeaderProps) {
  return <View style={[styles.header, style]}>{children}</View>;
});

export interface CardTitleProps {
  children: string;
  style?: TextStyle;
}

const CardTitle = memo(function CardTitle({ children, style }: CardTitleProps) {
  return <Text style={[styles.title, style]}>{children}</Text>;
});

export interface CardDescriptionProps {
  children: string;
  style?: TextStyle;
}

const CardDescription = memo(function CardDescription({
  children,
  style,
}: CardDescriptionProps) {
  return <Text style={[styles.description, style]}>{children}</Text>;
});

export interface CardContentProps {
  children: React.ReactNode;
  style?: ViewStyle;
}

const CardContent = memo(function CardContent({
  children,
  style,
}: CardContentProps) {
  return <View style={[styles.content, style]}>{children}</View>;
});

export interface CardFooterProps {
  children: React.ReactNode;
  style?: ViewStyle;
}

const CardFooter = memo(function CardFooter({
  children,
  style,
}: CardFooterProps) {
  return <View style={[styles.footer, style]}>{children}</View>;
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.xl,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  cardPressed: {
    backgroundColor: colors.gray50,
  },
  header: {
    padding: spacing[4],
    gap: spacing[1],
  },
  title: {
    ...typography.h5,
    color: colors.text,
  },
  description: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  content: {
    padding: spacing[4],
    paddingTop: 0,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[4],
    paddingTop: 0,
    gap: spacing[2],
  },
});

export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter };
