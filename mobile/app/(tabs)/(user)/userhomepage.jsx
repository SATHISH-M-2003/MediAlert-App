import { View, Text, TouchableOpacity, StyleSheet, ScrollView, SafeAreaView, Image } from "react-native";
import { collection, query, where, onSnapshot, getDoc, doc } from "firebase/firestore";
import { useEffect, useState } from "react";
import { auth, firestore } from "../../../services/firebase";
import COLORS from "../../../constants/colors";
import { registerForPushNotifications } from "../../../services/registerForPushNotifications";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";

export default function PatientHomePage() {
  const [count, setCount] = useState(0);
  const router = useRouter();

  const [userName, setUserName] = useState("User");

  useEffect(() => {
    if (!auth.currentUser) return;
    const uid = auth.currentUser.uid;
    registerForPushNotifications(uid);

    // Fetch user name from Firestore like profile does
    const fetchUserName = async () => {
      try {
        const snap = await getDoc(doc(firestore, 'users', uid));
        if (snap.exists()) {
          const data = snap.data();
          // Use username, firstName, or whatever is saved in Firestore
          setUserName(data.username || data.firstName || data.name || "User");
        }
      } catch (err) {
        console.error("Error fetching username:", err);
      }
    };
    fetchUserName();

    const q = query(
      collection(firestore, "prescriptions"),
      where("patientUid", "==", auth.currentUser.uid),
      where("status", "==", "sent")
    );

    const unsub = onSnapshot(q, (snap) => {
      setCount(snap.docs.length);
    });

    return unsub;
  }, []);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />

      {/* Top Navigation Bar with MAHeader Logo */}
      <View style={styles.navBar}>
        {/* Left Side Header Image - Mimicking Facebook layout style */}
        <View style={{ flex: 1, alignItems: 'flex-start', paddingLeft: 0, marginLeft: -12 }}>
          <Image
            source={require('../../../assets/images/MAHeader.png')}
            style={{ width: 150, height: 42, resizeMode: 'contain', marginLeft: -8 }}
          />
        </View>

        {/* Notification Bell */}
        <TouchableOpacity
          style={styles.navBellContainer}
          activeOpacity={0.8}
          onPress={() => router.push("/(tabs)/(user)/patient")}
        >
          <Ionicons name="notifications" size={28} color={COLORS.primary} />
          {count > 0 && (
            <View style={styles.navBadge}>
              <Text style={styles.navBadgeText}>{count}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>

        {/* Action Cards */}
        <Text style={styles.sectionTitle}>Overview</Text>

        <TouchableOpacity
          style={styles.summaryCard}
          activeOpacity={0.8}
          onPress={() => router.push("/(tabs)/(user)/patient")}
        >
          <View style={styles.cardIconBg}>
            <Ionicons name="medical-outline" size={28} color={COLORS.primary} />
          </View>
          <View style={styles.cardContent}>
            <Text style={styles.cardTitle}>New Prescriptions</Text>
            <Text style={styles.cardDescription}>
              {count > 0 ? `You have ${count} pending prescription(s)` : `All caught up`}
            </Text>
          </View>
          <View style={styles.countBadge}>
            <Text style={styles.countText}>{count}</Text>
          </View>
        </TouchableOpacity>

        {/* Quick Links / Grid */}
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.gridContainer}>

          <TouchableOpacity
            style={styles.gridCard}
            activeOpacity={0.8}
            onPress={() => router.push("/(tabs)/(user)/AlarmList")}
          >
            <View style={[styles.gridIconBg, { backgroundColor: 'rgba(76, 175, 80, 0.1)' }]}>
              <Ionicons name="alarm-outline" size={32} color="#4CAF50" />
            </View>
            <Text style={styles.gridCardTitle}>My Alarms</Text>
            <Text style={styles.gridCardSub}>Scheduled med times</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.gridCard}
            activeOpacity={0.8}
            onPress={() => router.push("/(tabs)/(user)/patient")}
          >
            <View style={[styles.gridIconBg, { backgroundColor: 'rgba(255, 152, 0, 0.1)' }]}>
              <Ionicons name="document-text-outline" size={32} color="#F57C00" />
            </View>
            <Text style={styles.gridCardTitle}>Medications</Text>
            <Text style={styles.gridCardSub}>View active doses</Text>
          </TouchableOpacity>

        </View>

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
  navBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: '#E53935',
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.black,
    zIndex: 1,
  },
  navBadgeText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: 'bold',
  },
  container: {
    backgroundColor: COLORS.background,
    padding: 20,
    paddingTop: 30,
    paddingBottom: 40,
  },
  headerContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 30,
  },
  greeting: {
    fontSize: 28,
    fontWeight: "800",
    color: COLORS.textDark,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 15,
    color: COLORS.textSecondary,
    fontWeight: "500",
  },
  avatarContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.white,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: COLORS.border,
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
  countBadge: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  countText: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: "800",
  },
  gridContainer: {
    flexDirection: "row",
    gap: 16,
  },
  gridCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    padding: 20,
    borderRadius: 20,
    alignItems: "flex-start",
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  gridIconBg: {
    width: 52,
    height: 52,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  gridCardTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.textDark,
    marginBottom: 4,
  },
  gridCardSub: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: "500",
  },
});
