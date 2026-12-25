import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const BUDGET_CHANNEL = 'budget';
const REMINDER_CHANNEL = 'reminders';
const supported = Platform.OS !== 'web';

export const setupNotifications = async (names: { budget: string; reminders: string }) => {
  if (!supported) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false,
    }),
  });
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(BUDGET_CHANNEL, {
      name: names.budget, importance: Notifications.AndroidImportance.HIGH,
    });
    await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL, {
      name: names.reminders, importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
};

export const notificationsAllowed = async (): Promise<boolean> =>
  supported && (await Notifications.getPermissionsAsync()).granted;

/** Asks once if the system still allows asking. Returns whether notifications are allowed. */
export const askPermission = async (): Promise<boolean> => {
  if (!supported) return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  return current.canAskAgain ? (await Notifications.requestPermissionsAsync()).granted : false;
};

export const sendNow = (title: string, body: string, url: string) =>
  Notifications.scheduleNotificationAsync({
    content: { title, body, data: { url } },
    trigger: Platform.OS === 'android' ? { channelId: BUDGET_CHANNEL } : null,
  });

export interface PlannedNotification {
  title: string;
  body: string;
  url: string;
  at: Date;
}

/** Replaces every waiting reminder, so edits and deletions never leave an old one behind. */
export const replaceReminders = async (list: PlannedNotification[]) => {
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const { title, body, url, at } of list) {
    await Notifications.scheduleNotificationAsync({
      content: { title, body, data: { url } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: REMINDER_CHANNEL },
    });
  }
};
