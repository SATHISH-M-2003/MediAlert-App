import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator } from "react-native";
import { useEffect, useState } from "react";
import {
  collection,
  query,
  where,
  onSnapshot,
  updateDoc,
  doc,
  serverTimestamp,
} from "firebase/firestore";
import { auth, firestore } from "../../../services/firebase";
import COLORS from "../../../constants/colors";
import { schedulePrescriptionAlarms } from "../../../services/alarmScheduler";
import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";

export default function PatientPrescriptions() {
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(
      collection(firestore, "prescriptions"),
      where("patientUid", "==", auth.currentUser.uid)
    );

    const unsub = onSnapshot(q, (snap) => {
      // Sort by creation date descending if available
      const data = snap.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      })).sort((a, b) => {
        const timeA = a.createdAt?.seconds || 0;
        const timeB = b.createdAt?.seconds || 0;
        return timeB - timeA;
      });

      setPrescriptions(data);
      setLoading(false);
    });

    return unsub;
  }, []);

  const acceptPrescription = async (id) => {
    try {
      await updateDoc(doc(firestore, "prescriptions", id), {
        status: "accepted",
        acceptedAt: serverTimestamp(),
      });

      // Schedule alarms using the new centralized scheduler
      await schedulePrescriptionAlarms(id, auth.currentUser.uid);

      alert("Prescription accepted & alarms scheduled!");
    } catch (error) {
      console.error("Error accepting prescription:", error);
      alert("Failed to accept prescription: " + error.message);
    }
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading prescriptions...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Prescriptions</Text>
        <Text style={styles.headerSubtitle}>Review and manage your medication plans</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {prescriptions.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconBg}>
              <Ionicons name="document-text-outline" size={48} color={COLORS.primary} />
            </View>
            <Text style={styles.emptyText}>No Prescriptions Yet</Text>
            <Text style={styles.emptySubText}>When your doctor sends a prescription, it will appear here for you to accept.</Text>
          </View>
        ) : (
          prescriptions.map((p) => {
            const isPending = p.status === "sent";
            const isAccepted = p.status === "accepted";

            return (
              <View key={p.id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={styles.cardHeaderLeft}>
                    <View style={[styles.iconContainer, isAccepted && styles.iconContainerAccepted]}>
                      <Ionicons
                        name={isAccepted ? "checkmark-done" : "medical-outline"}
                        size={22}
                        color={isAccepted ? "#4CAF50" : COLORS.primary}
                      />
                    </View>
                    <View>
                      <Text style={styles.doctorName}>Prescription Plan</Text>
                      <Text style={styles.dateText}>
                        {p.createdAt?.toDate ? p.createdAt.toDate().toLocaleDateString(undefined, {
                          year: 'numeric', month: 'short', day: 'numeric'
                        }) : 'Recent'}
                      </Text>
                    </View>
                  </View>

                  <View style={[
                    styles.statusBadge,
                    isPending ? styles.statusPending : styles.statusAccepted
                  ]}>
                    <Text style={[
                      styles.statusText,
                      isPending ? styles.statusTextPending : styles.statusTextAccepted
                    ]}>
                      {isPending ? "Pending" : "Accepted"}
                    </Text>
                  </View>
                </View>

                <View style={styles.divider} />

                <View style={styles.medicationList}>
                  <Text style={styles.medicationTitle}>Medications to take:</Text>
                  {p.medicines?.map((m, i) => (
                    <View key={i} style={styles.medItem}>
                      <Ionicons name="ellipse" size={6} color={COLORS.primary} style={styles.bulletPoint} />
                      <Text style={styles.medName}>{m.medicineName}</Text>
                      {m.dose && <Text style={styles.medDose}>({m.dose})</Text>}
                    </View>
                  ))}
                </View>

                {isPending && (
                  <TouchableOpacity
                    onPress={() => acceptPrescription(p.id)}
                    style={styles.acceptButton}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="checkmark-circle-outline" size={20} color={COLORS.white} />
                    <Text style={styles.acceptButtonText}>Accept & Schedule Alarms</Text>
                  </TouchableOpacity>
                )}

                {isAccepted && p.acceptedAt && (
                  <View style={styles.acceptedInfo}>
                    <Ionicons name="time-outline" size={14} color={COLORS.textSecondary} />
                    <Text style={styles.acceptedInfoText}>
                      Accepted on {p.acceptedAt.toDate ? p.acceptedAt.toDate().toLocaleDateString() : 'recently'}
                    </Text>
                  </View>
                )}
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: COLORS.background,
  },
  loadingText: {
    marginTop: 12,
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: "500",
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 30,
    paddingBottom: 20,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: "800",
    color: COLORS.textDark,
    marginBottom: 6,
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 15,
    color: COLORS.textSecondary,
    fontWeight: "500",
    lineHeight: 20,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
    backgroundColor: COLORS.cardBackground,
    borderRadius: 20,
    padding: 30,
    borderWidth: 1,
    borderColor: "rgba(25, 118, 210, 0.1)",
    borderStyle: "dashed",
  },
  emptyIconBg: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: "rgba(25, 118, 210, 0.08)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: "700",
    color: COLORS.textDark,
    marginBottom: 8,
  },
  emptySubText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: "center",
    lineHeight: 22,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "rgba(25, 118, 210, 0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  iconContainerAccepted: {
    backgroundColor: "rgba(76, 175, 80, 0.1)",
  },
  doctorName: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  dateText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: "500",
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusPending: {
    backgroundColor: "rgba(255, 152, 0, 0.1)",
  },
  statusAccepted: {
    backgroundColor: "rgba(76, 175, 80, 0.1)",
  },
  statusText: {
    fontSize: 12,
    fontWeight: "700",
  },
  statusTextPending: {
    color: "#F57C00",
  },
  statusTextAccepted: {
    color: "#388E3C",
  },
  divider: {
    height: 1,
    backgroundColor: "rgba(0,0,0,0.04)",
    marginVertical: 16,
  },
  medicationList: {
    backgroundColor: COLORS.inputBackground,
    padding: 16,
    borderRadius: 12,
  },
  medicationTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  medItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  bulletPoint: {
    marginRight: 8,
  },
  medName: {
    fontSize: 15,
    fontWeight: "600",
    color: COLORS.textDark,
  },
  medDose: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginLeft: 6,
    fontWeight: "500",
  },
  acceptButton: {
    backgroundColor: COLORS.primary,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 20,
    gap: 8,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  acceptButtonText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: "700",
  },
  acceptedInfo: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 16,
    gap: 6,
  },
  acceptedInfoText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: "500",
  }
});
