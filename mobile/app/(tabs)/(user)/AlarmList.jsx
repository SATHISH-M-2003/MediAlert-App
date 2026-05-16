import { View, Text, SectionList, TouchableOpacity, StyleSheet, StatusBar } from "react-native";
import { useEffect, useState } from "react";
import { collection, query, where, onSnapshot, orderBy } from "firebase/firestore";
import { firestore, auth } from "../../../services/firebase";
import { snoozeAlarm, skipAlarm, markAlarmAsTaken } from "../../../services/alarmScheduler";
import COLORS from "../../../constants/colors";
import { Ionicons } from "@expo/vector-icons";

export default function AlarmList() {
  const [sections, setSections] = useState([]);

  useEffect(() => {
    const q = query(
      collection(firestore, "alarms"),
      where("patientUid", "==", auth.currentUser.uid)
      // orderBy("time", "desc") - Removed to avoid index requirement
    );

    const unsub = onSnapshot(q, (snap) => {
      const alarms = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      const grouped = groupAlarmsByDate(alarms);
      setSections(grouped);
    });
    return unsub;
  }, []);

  const groupAlarmsByDate = (alarms) => {
    const groups = {};
    alarms.forEach((alarm) => {
      const date = alarm.time?.toDate
        ? alarm.time.toDate()
        : new Date(alarm.time);

      const dateKey = date.toDateString();
      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(alarm);
    });

    return Object.keys(groups).map((key) => ({
      title: key === new Date().toDateString() ? "Today" : key,
      data: groups[key].sort((a, b) => {
        // Inner sort by time ascending for the day flow
        const tA = a.time?.toDate ? a.time.toDate() : new Date(a.time);
        const tB = b.time?.toDate ? b.time.toDate() : new Date(b.time);
        return tA - tB;
      }),
    }));
  };

  const getStatusColor = (status, action) => {
    if (action === "taken") return "#4CAF50"; // Green
    if (action === "skipped" || action === "missed") return "#F44336"; // Red
    if (action === "snoozed") return "#FF9800"; // Orange
    return COLORS.primary; // Default blue for pending
  };

  const renderItem = ({ item }) => {
    const date = item.time?.toDate ? item.time.toDate() : new Date(item.time);
    const timeStr = date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const isPending = item.action === "pending" || item.action === "snoozed";

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={[styles.timeBadge, { backgroundColor: getStatusColor(item.status, item.action) }]}>
              <Ionicons name="time-outline" size={16} color="white" />
              <Text style={styles.timeText}>{timeStr}</Text>
            </View>
            <Text style={styles.medicineName}>{item.medicineName}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status, item.action) + '20' }]}>
            <Text style={[styles.statusText, { color: getStatusColor(item.status, item.action) }]}>
              {item.action?.toUpperCase() || "SCHEDULED"}
            </Text>
          </View>
        </View>

        <View style={styles.cardBody}>
          <Text style={styles.detailText}>
            <Ionicons name="fitness-outline" size={14} color={COLORS.textSecondary} /> {item.dose}
          </Text>
        </View>

        {/* ACTIONS only for pending/snoozed */}
        {isPending && (
          <View style={styles.actionsContainer}>
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: "#E8F5E9" }]}
              onPress={() => markAlarmAsTaken(item.id)}
            >
              <Ionicons name="checkmark-circle" size={20} color="#2E7D32" />
              <Text style={[styles.actionText, { color: "#2E7D32" }]}>Take</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: "#FFF3E0" }]}
              onPress={() => snoozeAlarm(item.id, 5)}
            >
              <Ionicons name="alarm" size={20} color="#EF6C00" />
              <Text style={[styles.actionText, { color: "#EF6C00" }]}>Snooze</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: "#FFEBEE" }]}
              onPress={() => skipAlarm(item.id)}
            >
              <Ionicons name="close-circle" size={20} color="#C62828" />
              <Text style={[styles.actionText, { color: "#C62828" }]}>Miss</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
      
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Alarms</Text>
        <Text style={styles.headerSubtitle}>Track and manage your scheduled doses</Text>
      </View>

      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        renderSectionHeader={({ section: { title } }) => (
          <Text style={styles.sectionHeader}>{title}</Text>
        )}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 30 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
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
  sectionHeader: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.textSecondary,
    marginBottom: 8,
    marginTop: 16,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    marginBottom: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.03)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  timeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  timeText: {
    color: "white",
    fontSize: 12,
    fontWeight: "700",
  },
  medicineName: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  cardBody: {
    marginBottom: 16,
    paddingLeft: 4,
  },
  detailText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: "500",
  },
  actionsContainer: {
    flexDirection: "row",
    gap: 10,
    marginTop: 8,
  },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 12,
    gap: 6,
  },
  actionText: {
    fontSize: 13,
    fontWeight: "700",
  },
});

