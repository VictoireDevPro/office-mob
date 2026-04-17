import * as BackgroundFetch from 'expo-background-fetch';
import * as TaskManager from 'expo-task-manager';
import * as Notifications from 'expo-notifications';
import { syncEngine } from './SyncEngine';
import { syncQueue } from './SyncQueue';

const BACKGROUND_SYNC_TASK = 'background-sync-task';
const SYNC_INTERVAL_SECONDS = 60 * 60; // 1 hour

/**
 * Define the background sync task
 * This runs periodically when the app is in the background
 */
TaskManager.defineTask(BACKGROUND_SYNC_TASK, async () => {
  try {
    const pendingCount = await syncQueue.getPendingCount();

    if (pendingCount === 0) {
      return BackgroundFetch.BackgroundFetchResult.NoData;
    }

    const result = await syncEngine.sync('auto');

    // Show notification if there were errors
    if (result.errorCount > 0) {
      await showSyncNotification(
        'Synchronisation partielle',
        `${result.uploadedCount} entrées synchronisées, ${result.errorCount} erreurs`
      );
    }

    return result.errorCount > 0
      ? BackgroundFetch.BackgroundFetchResult.Failed
      : BackgroundFetch.BackgroundFetchResult.NewData;
  } catch (error) {
    console.error('Background sync failed:', error);
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

/**
 * Register the background sync task
 */
export async function registerBackgroundSync(): Promise<void> {
  try {
    await BackgroundFetch.registerTaskAsync(BACKGROUND_SYNC_TASK, {
      minimumInterval: SYNC_INTERVAL_SECONDS,
      stopOnTerminate: false,
      startOnBoot: true,
    });
    console.log('Background sync task registered');
  } catch (error) {
    console.error('Failed to register background sync:', error);
  }
}

/**
 * Unregister the background sync task
 */
export async function unregisterBackgroundSync(): Promise<void> {
  try {
    await BackgroundFetch.unregisterTaskAsync(BACKGROUND_SYNC_TASK);
    console.log('Background sync task unregistered');
  } catch (error) {
    console.error('Failed to unregister background sync:', error);
  }
}

/**
 * Check if background sync is registered
 */
export async function isBackgroundSyncRegistered(): Promise<boolean> {
  const status = await BackgroundFetch.getStatusAsync();
  return status === BackgroundFetch.BackgroundFetchStatus.Available;
}

/**
 * Get background fetch status
 */
export async function getBackgroundFetchStatus(): Promise<string> {
  const status = await BackgroundFetch.getStatusAsync();

  switch (status) {
    case BackgroundFetch.BackgroundFetchStatus.Restricted:
      return 'restricted';
    case BackgroundFetch.BackgroundFetchStatus.Denied:
      return 'denied';
    case BackgroundFetch.BackgroundFetchStatus.Available:
      return 'available';
    default:
      return 'unknown';
  }
}

/**
 * Show a local notification for sync status
 */
async function showSyncNotification(
  title: string,
  body: string
): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: false,
    },
    trigger: null, // Show immediately
  });
}

/**
 * Request notification permissions
 */
export async function requestNotificationPermissions(): Promise<boolean> {
  const { status: existingStatus } = await Notifications.getPermissionsAsync();

  if (existingStatus === 'granted') {
    return true;
  }

  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

/**
 * Configure notification handler
 */
export function configureNotifications(): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}
