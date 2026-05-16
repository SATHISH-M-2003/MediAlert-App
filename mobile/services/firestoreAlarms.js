import { firestore } from "./firebase";
import { collection, serverTimestamp, doc, updateDoc, setDoc } from "firebase/firestore";

export async function saveAlarmToFirestore(alarmData) {
  try {
    const {
      id,
      prescriptionId,
      patientUid,
      medicineName,
      dose,
      time, // This should be a Date object or Timestamp
      alarmId,
      sound = "alarm.wav",
      status = "scheduled"
    } = alarmData;

    if (id) {
      await setDoc(doc(firestore, "alarms", id), {
        prescriptionId,
        patientUid,
        medicineName,
        dose,
        time,
        alarmId,
        sound,
        status,
        action: "pending", // Adding action field for compatibility with UI
        createdAt: serverTimestamp(),
      });
    } else {
      // Fallback for older code that doesn't pass id
      const { addDoc } = await import("firebase/firestore");
      await addDoc(collection(firestore, "alarms"), {
        prescriptionId,
        patientUid,
        medicineName,
        dose,
        time,
        alarmId,
        sound,
        status,
        action: "pending",
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    console.error("Error saving alarm to Firestore:", error);
  }
}

export async function updateAlarmStatus(alarmDocId, status) {
  try {
    const alarmRef = doc(firestore, "alarms", alarmDocId);
    await updateDoc(alarmRef, {
      status: status,
      action: status // Keeping both synchronized
    });
  } catch (error) {
    console.error("Error updating alarm status:", error);
  }
}
