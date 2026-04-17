import { Redirect } from 'expo-router';
import { useAuthStore } from '@/stores/authStore';

export default function Index() {
  const isOnboarded = useAuthStore((state) => state.isOnboarded);

  // Redirect to appropriate flow based on onboarding state
  if (isOnboarded) {
    return <Redirect href="/(main)" />;
  }

  return <Redirect href="/(onboarding)/language" />;
}
