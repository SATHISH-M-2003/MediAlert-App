// Helper for notifee
const getNotifee = () => {
  try {
    return require("@notifee/react-native").default;
  } catch (e) {
    return null;
  }
};

const getNotifeeConstants = () => {
  try {
    return require("@notifee/react-native");
  } catch (e) {
    return { AndroidImportance: {}, AndroidVisibility: {} };
  }
};

const SOUND_CHANNELS = {
  'default': 'medialert-alarm-default',
  'beep': 'medialert-alarm-beep',
  'digital': 'medialert-alarm-digital',
  'bell': 'medialert-alarm-bell',
  'classic': 'medialert-alarm-classic',
};

export async function setupNotificationChannel() {
  const notifee = getNotifee();
  if (!notifee) {
    console.warn("setupNotificationChannel: Notifee native module not available.");
    return;
  }

  const { AndroidImportance, AndroidVisibility } = getNotifeeConstants();

  try {
    for (const [id, channelId] of Object.entries(SOUND_CHANNELS)) {
      const soundFile = id === 'default' ? 'alarm' : id; // Notifee usually expects just the name for raw resources

      await notifee.createChannel({
        id: channelId,
        name: `Medication Alarms (${id === 'default' ? 'Default' : id.charAt(0).toUpperCase() + id.slice(1)})`,
        importance: AndroidImportance.HIGH,
        sound: soundFile,
        vibration: true,
        vibrationPattern: [300, 500],
        visibility: AndroidVisibility.PUBLIC,
        bypassDnd: true,
      });
      console.log(`Notification channel '${channelId}' with sound '${soundFile}' set up successfully via Notifee`);
    }
  } catch (error) {
    console.error("Error setting up notification channels:", error);
  }
}

export function getChannelIdForSound(soundId) {
  return SOUND_CHANNELS[soundId] || SOUND_CHANNELS['default'];
}

export const ALARM_CHANNEL_ID = SOUND_CHANNELS['default'];
