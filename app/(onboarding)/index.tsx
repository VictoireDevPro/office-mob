import { Redirect } from 'expo-router';

// Always redirect to language selection as the first onboarding step
export default function OnboardingIndex() {
  return <Redirect href="/(onboarding)/language" />;
}
