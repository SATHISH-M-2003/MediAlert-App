import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import Ionicons from "react-native-vector-icons/Ionicons";
import COLORS from "../../constants/colors";
import { doc, updateDoc, getDoc, serverTimestamp } from "firebase/firestore";
import { firestore } from "../../services/firebase";
import { useEffect, useState } from "react";

const formatDate = (date) => {
  if (!date) return "N/A";
  if (date.seconds) {
    return new Date(date.seconds * 1000).toDateString();
  }
  return date;
};

export default function PrescriptionPreview() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const [prescription, setPrescription] = useState(null);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/adminhomepage");
    }
  };

  useEffect(() => {
    const loadPrescription = async () => {
      const snap = await getDoc(doc(firestore, "prescriptions", id));
      if (snap.exists()) {
        setPrescription(snap.data());
      }
    };

    if (id) loadPrescription();
  }, [id]);

  if (!prescription) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <Text>Loading prescription...</Text>
      </View>
    );
  }

  const sendToPatient = async () => {
    try {
      await updateDoc(doc(firestore, "prescriptions", id), {
        status: "sent",
        sentAt: serverTimestamp(),
      });

      const userSnap = await getDoc(
        doc(firestore, "users", prescription.patientUid)
      );

      if (userSnap.exists()) {
        const token = userSnap.data().expoPushToken;

        if (token) {
          await fetch("https://exp.host/--/api/v2/push/send", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              to: token,
              title: "New Prescription",
              body: "Your Pharmacist has sent a prescription",
              data: { screen: "prescriptions" },
            }),
          });
        }
      }

      Alert.alert("Success", "Prescription sent to patient");
      handleBack();
    } catch (err) {
      console.log(err);
      Alert.alert("Error", "Failed to send prescription");
    }
  };

  return (
    <ScrollView style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack}>
          <Ionicons name="arrow-back" size={22} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Prescription Preview</Text>
        <View />
      </View>

      {/* PATIENT INFO */}
      <View style={styles.card}>
        <Text style={styles.label}>Patient Name</Text>
        <Text>{prescription.patientName}</Text>

        <Text style={styles.label}>Mobile</Text>
        <Text>{prescription.patientMobile}</Text>
      </View>

      {/* MEDICINES */}
      {prescription.medicines.map((m, i) => (
        <View key={i} style={styles.card}>
          <Text style={styles.medicineTitle}>
            {i + 1}. {m.medicineName}
          </Text>
          <Text>Dosage: {m.dosage}</Text>
          <Text>Form: {m.form}</Text>
          <Text>Quantity: {m.quantity}</Text>
          <Text>Frequency: {m.frequency}</Text>

          <Text>
            Time: {m.time}
            {m.customTime?.length > 0 ? ` (${m.customTime.join(", ")})` : ""}
          </Text>

          <Text>
            {formatDate(m.startDate)} → {formatDate(m.endDate)}
          </Text>

          <Text>Food: {m.foodInstruction}</Text>
          {m.specialInstruction ? (
            <Text>Note: {m.specialInstruction}</Text>
          ) : null}
        </View>
      ))}

      {prescription.status !== "sent" && (
        <TouchableOpacity style={styles.sendBtn} onPress={sendToPatient}>
          <Text style={styles.sendText}>Send to Patient</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

const styles = {
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    padding: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.textDark,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    marginTop: 10,
    color: COLORS.textDark,
  },
  medicineTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.primary,
    marginBottom: 6,
  },
  sendBtn: {
    backgroundColor: COLORS.primary,
    padding: 16,
    borderRadius: 14,
    alignItems: "center",
    marginBottom: 30,
  },
  sendText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: "700",
  },
};



