import { View, Text, ActivityIndicator, StyleSheet, TouchableOpacity, Alert, ScrollView, Modal, FlatList } from 'react-native'
import { useEffect, useState } from 'react'
import { auth, firestore } from '../../../services/firebase'
import { doc, getDoc, updateDoc } from 'firebase/firestore'
import { signOut } from 'firebase/auth'
import { useRouter } from 'expo-router'
import COLORS from '../../../constants/colors'
import { Ionicons } from '@expo/vector-icons'
import { createAudioPlayer } from 'expo-audio'
import { ALARM_CHANNEL_ID, getChannelIdForSound } from "../../../services/notifications";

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
    return { AndroidImportance: {} };
  }
};

const SOUND_OPTIONS = [
  { id: 'default', label: 'Default', file: require('../../../assets/sounds/alarm.wav') },
  { id: 'beep', label: 'Beep', file: require('../../../assets/sounds/beep.wav') },
  { id: 'digital', label: 'Digital', file: require('../../../assets/sounds/digital.wav') },
  { id: 'bell', label: 'Bell', file: require('../../../assets/sounds/bell.wav') },
  { id: 'classic', label: 'Classic', file: require('../../../assets/sounds/classic.wav') },
  { id: 'vibration', label: 'Vibration', file: null },
]

export default function PatientProfile() {
  const [userData, setUserData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [soundModalVisible, setSoundModalVisible] = useState(false)
  const [selectedSound, setSelectedSound] = useState('default')
  const [player, setPlayer] = useState(null)
  const [isPlaying, setIsPlaying] = useState(null) // ID of sound currently playing

  const router = useRouter()

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const uid = auth.currentUser.uid
        const snap = await getDoc(doc(firestore, 'users', uid))
        if (snap.exists()) {
          const data = snap.data()
          setUserData(data)
          if (data.alarmSound) setSelectedSound(data.alarmSound)
        }
      } catch (err) {
        console.log(err)
      } finally {
        setLoading(false)
      }
    }
    fetchProfile()
  }, [])

  const handleLogout = async () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            if (player) player.release()
            await signOut(auth)
            router.replace('/')
          },
        },
      ]
    )
  }

  const playSoundPreview = async (soundId) => {
    try {
      // Stop and release any currently playing player
      if (player) {
        player.pause()
        player.release()
        setPlayer(null)
        setIsPlaying(null)
        if (isPlaying === soundId) return;
      }

      const soundItem = SOUND_OPTIONS.find(s => s.id === soundId)
      if (soundItem && soundItem.file) {
        setIsPlaying(soundId)

        const newPlayer = createAudioPlayer(soundItem.file)
        setPlayer(newPlayer)

        newPlayer.addListener('playbackStatusUpdate', (status) => {
          if (status.didJustFinish) {
            setIsPlaying(null)
            newPlayer.release()
            setPlayer(null)
          }
        })

        newPlayer.play()
      } else {
        Alert.alert("Vibration", "Device will vibrate for this selection.")
      }
    } catch (e) {
      console.error("Preview error:", e)
      Alert.alert("Preview Error", "Could not play sound preview.")
      setIsPlaying(null)
    }
  }

  const saveSoundSelection = async (soundId) => {
    try {
      setSelectedSound(soundId)
      const uid = auth.currentUser.uid
      await updateDoc(doc(firestore, 'users', uid), { alarmSound: soundId })
      setSoundModalVisible(false)
      if (player) {
        player.release();
        setPlayer(null);
        setIsPlaying(null)
      }
    } catch (error) {
      Alert.alert("Error", "Failed to update alarm sound")
    }
  }

  useEffect(() => {
    return () => {
      if (player) {
        player.release();
      }
    }
  }, [player]);


  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    )
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.avatarContainer}>
          <Text style={styles.avatarText}>{userData?.username?.charAt(0).toUpperCase()}</Text>
        </View>
        <Text style={styles.username}>{userData?.username}</Text>
        <Text style={styles.role}>PATIENT</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Personal Information</Text>
        <View style={styles.card}>
          <InfoRow icon="card-outline" label="Patient ID" value={userData?.patientId} />
          <InfoRow icon="mail-outline" label="Email" value={userData?.email} />
          <InfoRow icon="call-outline" label="Mobile Number" value={userData?.mobile || 'N/A'} />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Preferences</Text>
        <View style={styles.card}>
          <TouchableOpacity style={styles.preferenceRow} onPress={() => setSoundModalVisible(true)}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={[styles.iconBox, { backgroundColor: '#E3F2FD' }]}>
                <Ionicons name="musical-notes" size={20} color={COLORS.primary} />
              </View>
              <View>
                <Text style={styles.prefLabel}>Alarm Sound</Text>
                <Text style={styles.prefValue}>
                  {SOUND_OPTIONS.find(s => s.id === selectedSound)?.label || 'Default'}
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>

      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Ionicons name="log-out-outline" size={20} color="#fff" />
        <Text style={styles.logoutText}>Log Out</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.logoutBtn, { backgroundColor: COLORS.primary, marginTop: 0 }]}
        onPress={async () => {
          const notifee = getNotifee();
          const { AndroidImportance } = getNotifeeConstants();

          if (!notifee) {
            Alert.alert("Notice", "Testing alarms requires a development build. This feature is not available in Expo Go.");
            return;
          }

          const channelId = getChannelIdForSound(selectedSound);
          const soundFile = selectedSound === 'default' ? 'alarm.wav' : `${selectedSound}.wav`;

          await notifee.displayNotification({
            title: "Test Alarm",
            body: `Testing selected sound: ${selectedSound}`,
            android: {
              channelId: channelId,
              importance: AndroidImportance.HIGH,
              fullScreenAction: { id: 'default' },
            },
            data: {
              medicineName: "Test Notification",
              dose: "1 pill",
              sound: soundFile,
              isAlarm: "true"
            }
          });
          Alert.alert("Test", "Notification sent! Wait for the alarm screen.");
        }}
      >
        <Ionicons name="notifications" size={20} color="#fff" />
        <Text style={styles.logoutText}>Test Notification</Text>
      </TouchableOpacity>

      {/* SOUND SELECTION MODAL */}
      <Modal visible={soundModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Choose Alarm Sound</Text>
              <TouchableOpacity onPress={() => setSoundModalVisible(false)}>
                <Ionicons name="close" size={24} color={COLORS.textDark} />
              </TouchableOpacity>
            </View>

            <FlatList
              data={SOUND_OPTIONS}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <View style={styles.soundOption}>
                  <TouchableOpacity
                    style={styles.soundSelectArea}
                    onPress={() => saveSoundSelection(item.id)}
                  >
                    <Ionicons
                      name={selectedSound === item.id ? "radio-button-on" : "radio-button-off"}
                      size={20}
                      color={selectedSound === item.id ? COLORS.primary : COLORS.textSecondary}
                    />
                    <Text style={[
                      styles.soundLabel,
                      selectedSound === item.id && styles.selectedSoundLabel
                    ]}>
                      {item.label}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.playPreviewBtn}
                    onPress={() => playSoundPreview(item.id)}
                  >
                    <Ionicons
                      name={isPlaying === item.id ? "stop-circle" : "play-circle-outline"}
                      size={24}
                      color={COLORS.primary}
                    />
                  </TouchableOpacity>
                </View>
              )}
            />
          </View>
        </View>
      </Modal>

    </ScrollView>
  )
}

const InfoRow = ({ icon, label, value }) => (
  <View style={styles.infoRow}>
    <View style={styles.iconBox}>
      <Ionicons name={icon} size={20} color={COLORS.textSecondary} />
    </View>
    <View style={{ flex: 1 }}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  </View>
)

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    alignItems: 'center',
    paddingVertical: 30,
    backgroundColor: COLORS.white,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 5,
    marginBottom: 20,
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
  },
  username: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  role: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginTop: 4,
    letterSpacing: 1,
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textDark,
    marginBottom: 10,
    marginLeft: 4,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F5F7FA',
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  infoValue: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  preferenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  prefLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  prefValue: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  logoutBtn: {
    flexDirection: 'row',
    backgroundColor: '#FF5252',
    marginHorizontal: 20,
    padding: 16,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
    marginBottom: 40,
  },
  logoutText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '60%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textDark,
  },
  soundOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  soundSelectArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  soundLabel: {
    fontSize: 16,
    color: COLORS.textPrimary,
  },
  selectedSoundLabel: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  playPreviewBtn: {
    padding: 8,
  },
})

