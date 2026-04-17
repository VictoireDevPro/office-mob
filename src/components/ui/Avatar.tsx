import { memo } from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { colors } from '@/theme/colors';
import { borderRadius } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { getInitials, generateAvatarColor } from '@/theme';

export interface AvatarProps {
  name: string;
  imageUrl?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  style?: ViewStyle;
}

const SIZES = {
  sm: 32,
  md: 40,
  lg: 48,
  xl: 64,
};

const FONT_SIZES = {
  sm: 12,
  md: 14,
  lg: 16,
  xl: 24,
};

const Avatar = memo(function Avatar({
  name,
  imageUrl,
  size = 'md',
  style,
}: AvatarProps) {
  const dimension = SIZES[size];
  const fontSize = FONT_SIZES[size];
  const initials = getInitials(name);
  const backgroundColor = generateAvatarColor(name);

  if (imageUrl) {
    return (
      <Image
        source={{ uri: imageUrl }}
        style={{
          width: dimension,
          height: dimension,
          borderRadius: dimension / 2,
        }}
        contentFit="cover"
        transition={200}
      />
    );
  }

  return (
    <View
      style={[
        styles.fallback,
        {
          width: dimension,
          height: dimension,
          borderRadius: dimension / 2,
          backgroundColor,
        },
        style,
      ]}
    >
      <Text style={[styles.initials, { fontSize }]}>{initials}</Text>
    </View>
  );
});

export interface AvatarGroupProps {
  names: string[];
  max?: number;
  size?: 'sm' | 'md' | 'lg';
  style?: ViewStyle;
}

const AvatarGroup = memo(function AvatarGroup({
  names,
  max = 4,
  size = 'md',
  style,
}: AvatarGroupProps) {
  const dimension = SIZES[size];
  const displayed = names.slice(0, max);
  const remaining = names.length - max;

  return (
    <View style={[styles.group, style]}>
      {displayed.map((name, index) => (
        <View
          key={`${name}-${index}`}
          style={[
            styles.groupItem,
            { marginLeft: index > 0 ? -dimension / 3 : 0 },
          ]}
        >
          <Avatar name={name} size={size} />
        </View>
      ))}
      {remaining > 0 && (
        <View
          style={[
            styles.remaining,
            {
              width: dimension,
              height: dimension,
              borderRadius: dimension / 2,
              marginLeft: -dimension / 3,
            },
          ]}
        >
          <Text style={[styles.remainingText, { fontSize: FONT_SIZES[size] - 2 }]}>
            +{remaining}
          </Text>
        </View>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  image: {
    borderCurve: 'continuous',
  },
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
    borderCurve: 'continuous',
  },
  initials: {
    ...typography.label,
    color: colors.white,
    fontWeight: '600',
  },
  group: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  groupItem: {
    borderWidth: 2,
    borderColor: colors.white,
    borderRadius: borderRadius.full,
    borderCurve: 'continuous',
  },
  remaining: {
    backgroundColor: colors.gray200,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.white,
    borderCurve: 'continuous',
  },
  remainingText: {
    ...typography.label,
    color: colors.gray600,
  },
});

export { Avatar, AvatarGroup };
