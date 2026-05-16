import { firestore, auth } from "./firebase";
import { doc, getDoc, Timestamp, collection, query, where, getDocs, updateDoc } from "firebase/firestore";
import { saveAlarmToFirestore, updateAlarmStatus } from "./firestoreAlarms";
import { Platform } from "react-native";
import { ALARM_CHANNEL_ID, getChannelIdForSound } from "./notifications";

// Helper to get notifee safely
const getNotifee = () => {
  try {
    return require("@notifee/react-native").default;
  } catch (e) {
    return null;
  }
};

const getNotifeeConstants = () => {
  try {
    const notifee = require("@notifee/react-native");
    return {
      TriggerType: notifee.TriggerType,
      AndroidImportance: notifee.AndroidImportance
    };
  } catch (e) {
    return { TriggerType: {}, AndroidImportance: {} };
  }
};

// Time mapping constants
const TIME_MAP = {
  "Morning": "08:00",
  "Afternoon": "13:00",
  "Evening": "18:00",
  "Night": "21:00"
};

export function getDatesBetween(startDate, endDate) {
  const dates = [];
  let currentDate = new Date(startDate);
  currentDate.setHours(0, 0, 0, 0);

  const end = new Date(endDate);
  end.setHours(0, 0, 0, 0);

  while (currentDate <= end) {
    dates.push(new Date(currentDate));
    currentDate.setDate(currentDate.getDate() + 1);
  }
  return dates;
}

export function convertTimeToDate(timeString, baseDate) {
  const parts = timeString.trim().split(":");
  let hours = 0;
  let minutes = 0;

  if (parts.length >= 2) {
    let h = parseInt(parts[0], 10);
    const mStr = parts[1];
    let m = parseInt(mStr, 10);

    const lowerM = mStr.toLowerCase();
    if (lowerM.includes("pm") && h < 12) {
      h += 12;
    } else if (lowerM.includes("am") && h === 12) {
      h = 0;
    }

    hours = h;
    minutes = m;
  }

  const date = new Date(baseDate);
  date.setHours(hours, minutes, 0, 0);
  return date;
}

export async function scheduleMedicineAlarms(medicine, prescriptionId, patientUid) {
  const medicineName = medicine.medicineName;
  const dose = medicine.dosage || medicine.dose;
  const startDateRaw = medicine.startDate;
  const endDate = medicine.endDate;
  const customTimes = medicine.customTime || medicine.customTimes || [];
  const timeOption = medicine.time;
  const timeOptions = medicine.timeOptions || (timeOption ? [timeOption] : []);

  // Fetch user preference for sound
  let userPreferredSound = "default";
  try {
    const userDoc = await getDoc(doc(firestore, "users", patientUid));
    if (userDoc.exists()) {
      userPreferredSound = userDoc.data().alarmSound || "default";
    }
  } catch (e) {
    console.warn("Could not fetch user sound preference, using default");
  }

  const channelId = getChannelIdForSound(userPreferredSound);
  const soundFile = userPreferredSound === "default" ? "alarm.wav" : `${userPreferredSound}.wav`;

  // Convert Firestore Timestamp → JS Date
  let startDate;
  if (startDateRaw && typeof startDateRaw.toDate === "function") {
    startDate = startDateRaw.toDate();
  } else {
    startDate = new Date(startDateRaw);
  }

  const dates = getDatesBetween(startDate, endDate);

  let timesToSchedule = [];
  if (customTimes && customTimes.length > 0) {
    timesToSchedule = customTimes;
  } else if (timeOptions && timeOptions.length > 0) {
    timesToSchedule = timeOptions.map(t => TIME_MAP[t]).filter(Boolean);
  }

  for (const date of dates) {
    for (const timeStr of timesToSchedule) {
      const alarmDate = convertTimeToDate(timeStr, date);

      if (alarmDate < new Date()) continue;

      if (isNaN(alarmDate.getTime())) {
        console.warn("Skipping invalid alarm date:", timeStr, date);
        continue;
      }

      try {
        const notifee = getNotifee();
        const { TriggerType, AndroidImportance } = getNotifeeConstants();

        if (!notifee) {
          console.warn("Attempted to schedule alarm but Notifee is not available.");
          return;
        }

        const trigger = {
          type: TriggerType.TIMESTAMP,
          timestamp: alarmDate.getTime(),
          alarmManager: {
            allowWhileIdle: true,
          }
        };

        const alarmDocId = doc(collection(firestore, "alarms")).id;

        const alarmId = await notifee.createTriggerNotification({
          title: medicineName,
          body: `Time to take your dose (${dose})`,
          android: {
            channelId: channelId,
            importance: AndroidImportance.HIGH,
            fullScreenAction: {
              id: 'default', // Launches the app
            },
            pressAction: {
              id: 'default',
            },
          },
          data: {
            prescriptionId,
            patientUid,
            medicineName,
            dose,
            sound: soundFile,
            channelId,
            alarmDocId,
            isAlarm: "true"
          }
        }, trigger);

        await saveAlarmToFirestore({
          id: alarmDocId,
          prescriptionId,
          patientUid,
          medicineName,
          dose,
          time: Timestamp.fromDate(alarmDate),
          alarmId,
          sound: soundFile,
          status: "scheduled",
          action: "pending"
        });

      } catch (error) {
        console.error("Failed to schedule alarm:", error);
      }
    }
  }
}

export async function schedulePrescriptionAlarms(prescriptionId, patientUid) {
  try {
    const docRef = doc(firestore, "prescriptions", prescriptionId);
    const snap = await getDoc(docRef);

    if (!snap.exists()) {
      console.error("Prescription not found");
      return;
    }

    const prescription = snap.data();
    const medicines = prescription.medicines || [];

    for (const medicine of medicines) {
      await scheduleMedicineAlarms(medicine, prescriptionId, patientUid);
    }
  } catch (error) {
    console.error("Error scheduling prescription alarms:", error);
  }
}

export async function cancelPrescriptionAlarms(prescriptionId) {
  try {
    const q = query(collection(firestore, "alarms"), where("prescriptionId", "==", prescriptionId));
    const snapshot = await getDocs(q);

    for (const docSnap of snapshot.docs) {
      const alarmData = docSnap.data();
      if (alarmData.alarmId) {
        const notifee = getNotifee();
        if (notifee) await notifee.cancelNotification(alarmData.alarmId);
      }
      await updateDoc(doc(firestore, "alarms", docSnap.id), { status: "cancelled", action: "cancelled" });
    }
  } catch (error) {
    console.error("Error cancelling prescription alarms:", error);
  }
}

export async function snoozeAlarm(alarmDocId, minutes = 5) {
  try {
    console.log(`Snoozing alarm ${alarmDocId} for ${minutes} minutes`);
    await updateAlarmStatus(alarmDocId, "snoozed");

    const docRef = doc(firestore, "alarms", alarmDocId);
    const snap = await getDoc(docRef);
    if (!snap.exists()) return;

    const alarmData = snap.data();
    const newTime = new Date(Date.now() + minutes * 60 * 1000);

    const channelId = alarmData.channelId || ALARM_CHANNEL_ID;
    const soundFile = alarmData.sound || "alarm.wav";

    const notifee = getNotifee();
    const { TriggerType, AndroidImportance } = getNotifeeConstants();

    if (!notifee) return;

    const trigger = {
      type: TriggerType.TIMESTAMP,
      timestamp: newTime.getTime(),
      alarmManager: {
        allowWhileIdle: true,
      }
    };

    const snoozedAlarmDocId = doc(collection(firestore, "alarms")).id;

    const newAlarmId = await notifee.createTriggerNotification({
      title: "Snoozed: " + alarmData.medicineName,
      body: `Time to take your dose (${alarmData.dose})`,
      android: {
        channelId: channelId,
        importance: AndroidImportance.HIGH,
        fullScreenAction: { id: 'default' },
        pressAction: { id: 'default' },
      },
      data: {
        ...alarmData,
        sound: soundFile,
        channelId,
        alarmDocId: snoozedAlarmDocId,
        isAlarm: "true"
      }
    }, trigger);

    await saveAlarmToFirestore({
      ...alarmData,
      id: snoozedAlarmDocId,
      time: Timestamp.fromDate(newTime),
      alarmId: newAlarmId,
      status: "scheduled",
      sound: soundFile,
      channelId: channelId
    });

  } catch (error) {
    console.error("Error snoozing alarm:", error);
  }
}

export async function skipAlarm(alarmDocId) {
  try {
    console.log(`Skipping alarm ${alarmDocId}`);
    await updateAlarmStatus(alarmDocId, "skipped");

    const docRef = doc(firestore, "alarms", alarmDocId);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const { alarmId } = snap.data();
      if (alarmId) {
        const notifee = getNotifee();
        if (notifee) await notifee.cancelNotification(alarmId);
      }
    }
  } catch (error) {
    console.error("Error skipping alarm:", error);
  }
}

export async function markAlarmAsTaken(alarmDocId) {
  try {
    console.log(`Marking alarm ${alarmDocId} as taken`);
    await updateAlarmStatus(alarmDocId, "taken");

    const docRef = doc(firestore, "alarms", alarmDocId);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const { alarmId } = snap.data();
      if (alarmId) {
        const notifee = getNotifee();
        if (notifee) await notifee.cancelNotification(alarmId);
      }
    }
  } catch (error) {
    console.error("Error marking alarm as taken:", error);
  }
}
