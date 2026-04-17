export { colors, darkColors, type Colors } from './colors';
export { spacing, borderRadius, type Spacing, type BorderRadius } from './spacing';
export {
  typography,
  fontSizes,
  fontWeights,
  lineHeights,
  type Typography,
} from './typography';

// Helper to generate avatar color from name
export function generateAvatarColor(name: string): string {
  const { colors } = require('./colors');
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % colors.avatarColors.length;
  return colors.avatarColors[index];
}

// Helper to get initials from name
export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0].substring(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
