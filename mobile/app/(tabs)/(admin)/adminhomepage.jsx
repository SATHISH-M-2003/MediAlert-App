import { View, Text, TouchableOpacity, StyleSheet, ScrollView, SafeAreaView, Image } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import COLORS from "../../../constants/colors";
import { auth, firestore } from "../../../services/firebase";
import { doc, getDoc } from "firebase/firestore";
import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";

export default function AdminHomePage() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [medications, setMedications] = useState([]);
  const [userName, setUserName] = useState("Admin");

  useEffect(() => {
    if (params?.newPrescription) {
      const parsed = JSON.parse(params.newPrescription);
      setMedications((prev) => [parsed, ...prev]);
    }
  }, [params?.newPrescription]);

  useEffect(() => {
    if (!auth.currentUser) return;
    const uid = auth.currentUser.uid;

    // Fetch admin name from Firestore just like we do in profile
    const fetchUserName = async () => {
      try {
        const snap = await getDoc(doc(firestore, 'users', uid));
        if (snap.exists()) {
          const data = snap.data();
          setUserName(data.username || data.firstName || data.name || "Admin");
        }
      } catch (err) {
        console.error("Error fetching username:", err);
      }
    };
    fetchUserName();
  }, []);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />

      {/* Top Navigation Bar */}
      <View style={styles.navBar}>
        {/* Left Side Header Image - Tightly bounded and pushed flush left like Facebook */}
        <View style={{ flex: 1, alignItems: 'flex-start', paddingLeft: 0, marginLeft: -12 }}>
          <Image
            source={require('../../../assets/images/MAHeader.png')}
            style={{ width: 150, height: 42, resizeMode: 'contain', marginLeft: -8 }}
          />
        </View>

        {/* Notification Bell (Visual only for Admin right now) */}
        <TouchableOpacity
          style={styles.navBellContainer}
          activeOpacity={0.8}
          onPress={() => { }}
        >
          <Ionicons name="notifications" size={28} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>

        {/* Action Cards */}
        <Text style={styles.sectionTitle}>Overview</Text>

        <TouchableOpacity
          style={styles.summaryCard}
          activeOpacity={0.8}
          onPress={() => router.push("/(tabs)/(admin)/prescriptions")}
        >
          <View style={styles.cardIconBg}>
            <Ionicons name="add-circle-outline" size={32} color={COLORS.primary} />
          </View>
          <View style={styles.cardContent}>
            <Text style={styles.cardTitle}>Add Prescription</Text>
            <Text style={styles.cardDescription}>
              Draft and send a new prescription
            </Text>
          </View>
          <View style={styles.arrowIcon}>
            <Ionicons name="chevron-forward" size={20} color={COLORS.primary} />
          </View>
        </TouchableOpacity>

        <Text style={styles.sectionTitle}>Recent Prescriptions (Session)</Text>

        {medications.length === 0 ? (
          <View style={styles.emptyStateContainer}>
            <Ionicons name="document-text-outline" size={48} color={COLORS.placeholderText} />
            <Text style={styles.emptyStateText}>No recent prescriptions sent today</Text>
          </View>
        ) : (
          medications.map((item, index) => (
            <View key={index} style={styles.medicationCard}>
              <View style={styles.medCardIconBg}>
                <Ionicons name="bandage-outline" size={24} color="#4CAF50" />
              </View>
              <View style={styles.medCardContent}>
                <Text style={styles.medCardPatient}>{item.patient || "Unknown Patient"}</Text>
                <Text style={styles.medCardName}>{item.medication}</Text>
                <Text style={styles.medCardDosage}>{item.dosage}</Text>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  navBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  navAvatarContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  navAvatarText: {
    color: COLORS.primary,
    fontSize: 20,
    fontWeight: '800',
  },
  navLogoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  navLogoText: {
    color: COLORS.primary,
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  navBellContainer: {
    position: 'relative',
    padding: 4,
  },
  container: {
    backgroundColor: COLORS.background,
    padding: 20,
    paddingTop: 30,
    paddingBottom: 40,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.textPrimary,
    marginBottom: 16,
    letterSpacing: 0.5,
  },
  summaryCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    padding: 20,
    borderRadius: 20,
    marginBottom: 30,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardIconBg: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: "rgba(25, 118, 210, 0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  cardContent: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: COLORS.textDark,
    marginBottom: 4,
  },
  cardDescription: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: "500",
  },
  arrowIcon: {
    backgroundColor: "rgba(25, 118, 210, 0.1)",
    padding: 8,
    borderRadius: 12,
  },
  emptyStateContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    backgroundColor: COLORS.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
  },
  emptyStateText: {
    marginTop: 12,
    fontSize: 15,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  medicationCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  medCardIconBg: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: "rgba(76, 175, 80, 0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  medCardContent: {
    flex: 1,
  },
  medCardPatient: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.textDark,
    marginBottom: 4,
  },
  medCardName: {
    fontSize: 15,
    color: COLORS.primary,
    fontWeight: "600",
    marginBottom: 4,
  },
  medCardDosage: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: "500",
  },
});
