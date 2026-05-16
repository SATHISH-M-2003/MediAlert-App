import { firestore } from "./firebase";
import { doc, updateDoc } from "firebase/firestore";

export async function markDoseTaken(alarmDocId) {
  await updateDoc(doc(firestore, "alarms", alarmDocId), {
    action: "taken",
    completedAt: Date.now()
  });
}

export async function markDoseMissed(alarmDocId) {
  await updateDoc(doc(firestore, "alarms", alarmDocId), {
    action: "missed",
    completedAt: Date.now()
  });
}
