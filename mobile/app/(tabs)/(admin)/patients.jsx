import { View, Text, StyleSheet, FlatList, ActivityIndicator, SafeAreaView, TouchableOpacity } from 'react-native';
import { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, where } from 'firebase/firestore';
import { firestore, auth } from '../../../services/firebase';
import COLORS from '../../../constants/colors';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';

export default function Patients() {
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth.currentUser) {
      setLoading(false);
      return;
    }

    const q = query(
      collection(firestore, "prescriptions"),
      where("createdBy", "==", auth.currentUser.uid),
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setPrescriptions(docs);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching admin prescriptions: ", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const getStatusBadge = (status) => {
    switch (status?.toLowerCase()) {
      case 'accepted':
        return { bg: '#E8F5E9', text: '#2E7D32', icon: 'checkmark-circle' };
      case 'rejected':
        return { bg: '#FFEBEE', text: '#C62828', icon: 'close-circle' };
      case 'pending':
      case 'sent':
      default:
        return { bg: '#FFF3E0', text: '#EF6C00', icon: 'time' };
    }
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return 'Unknown Time';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleString('en-US', {
      month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true
    });
  };

  const renderPrescription = ({ item }) => {
    const badge = getStatusBadge(item.status);
    const numMeds = item.medicines ? item.medicines.length : 0;
    const patientName = item.patientName || "Unknown Patient";

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.patientInfo}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{patientName.charAt(0).toUpperCase()}</Text>
            </View>
            <View>
              <Text style={styles.patientName}>{patientName}</Text>
              <Text style={styles.dateText}>{formatDate(item.createdAt)}</Text>
            </View>
          </View>

          <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
            <Ionicons name={badge.icon} size={14} color={badge.text} style={{ marginRight: 4 }} />
            <Text style={[styles.statusText, { color: badge.text }]}>
              {item.status ? item.status.charAt(0).toUpperCase() + item.status.slice(1) : 'Pending'}
            </Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.medsInfoContainer}>
          <View style={styles.medsHeader}>
            <View style={styles.medIconBg}>
              <Ionicons name="medical" size={18} color={COLORS.primary} />
            </View>
            <Text style={styles.medsCountText}>
              {numMeds} {numMeds === 1 ? 'Medicine' : 'Medicines'} Prescribed
            </Text>
          </View>

          {/* List all medicines mapped out horizontally grouped or stacked */}
          <View style={styles.medicinesList}>
            {item.medicines && item.medicines.map((med, index) => (
              <View key={index} style={styles.medicineItem}>
                <View style={styles.medicineDot} />
                <View style={styles.medicineDetails}>
                  <Text style={styles.medicineName}>{med.medicineName || "Unknown Medicine"}</Text>
                  <Text style={styles.medicineDoseText}>
                    {med.dosage} • {med.frequency} • {med.duration} days
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Patient Prescriptions</Text>
        <Text style={styles.headerSubtitle}>Monitor real-time patient acceptance status</Text>
      </View>

      <View style={styles.container}>
        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>Fetching active prescriptions...</Text>
          </View>
        ) : prescriptions.length === 0 ? (
          <View style={styles.centerContainer}>
            <Ionicons name="documents-outline" size={64} color={COLORS.placeholderText} />
            <Text style={styles.emptyTitle}>No Prescriptions Found</Text>
            <Text style={styles.emptySubtitle}>You haven't sent any prescriptions to patients yet.</Text>
          </View>
        ) : (
          <FlatList
            data={prescriptions}
            keyExtractor={item => item.id}
            renderItem={renderPrescription}
            contentContainerStyle={styles.listContainer}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 15,
    backgroundColor: COLORS.background,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.textDark,
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  container: {
    flex: 1,
  },
  listContainer: {
    padding: 20,
    paddingTop: 10,
    paddingBottom: 40,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 12,
    color: COLORS.textSecondary,
    fontSize: 15,
    fontWeight: '500',
  },
  emptyTitle: {
    marginTop: 16,
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textDark,
  },
  emptySubtitle: {
    marginTop: 8,
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  patientInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  patientName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textDark,
    marginBottom: 2,
  },
  dateText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 14,
  },
  medsInfoContainer: {
    marginTop: 4,
  },
  medsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  medIconBg: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: 'rgba(25, 118, 210, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  medsCountText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  medicinesList: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 12,
    paddingBottom: 6,
  },
  medicineItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  medicineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.primary,
    marginTop: 6,
    marginRight: 10,
  },
  medicineDetails: {
    flex: 1,
  },
  medicineName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textDark,
    marginBottom: 2,
  },
  medicineDoseText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
});
