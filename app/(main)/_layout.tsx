import { Drawer } from 'expo-router/drawer';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { colors } from '@/theme/colors';

type IconName = keyof typeof Ionicons.glyphMap;

function DrawerIcon({ name, color, size }: { name: IconName; color: string; size: number }) {
  return <Ionicons name={name} size={size} color={color} />;
}

export default function MainLayout() {
  const { t } = useTranslation();

  return (
    <Drawer
      screenOptions={{
        headerShown: true,
        drawerActiveTintColor: colors.primary,
        drawerInactiveTintColor: colors.textSecondary,
        drawerStyle: {
          backgroundColor: colors.background,
        },
        headerStyle: {
          backgroundColor: colors.background,
        },
        headerTitleStyle: {
          color: colors.text,
          fontWeight: '600',
        },
        headerShadowVisible: false,
      }}
    >
      <Drawer.Screen
        name="index"
        options={{
          title: t('home.title'),
          drawerLabel: t('home.title'),
          drawerIcon: ({ color, size }) => <DrawerIcon name="home" color={color} size={size} />,
        }}
      />
      <Drawer.Screen
        name="history"
        options={{
          title: t('history.title'),
          drawerLabel: t('history.title'),
          drawerIcon: ({ color, size }) => <DrawerIcon name="time" color={color} size={size} />,
        }}
      />
      <Drawer.Screen
        name="sync"
        options={{
          title: t('sync.title'),
          drawerLabel: t('sync.title'),
          drawerIcon: ({ color, size }) => <DrawerIcon name="cloud" color={color} size={size} />,
        }}
      />
      <Drawer.Screen
        name="settings"
        options={{
          title: t('settings.title'),
          drawerLabel: t('settings.title'),
          drawerIcon: ({ color, size }) => <DrawerIcon name="settings" color={color} size={size} />,
        }}
      />
    </Drawer>
  );
}
