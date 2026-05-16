import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  Modal,
} from "react-native";
import { useRouter } from "expo-router";
import { useState } from "react";
import Ionicons from "react-native-vector-icons/Ionicons";
import { Picker } from "@react-native-picker/picker";
import DateTimePicker from "@react-native-community/datetimepicker";
import COLORS from "../../../constants/colors";
import { collection, query, where, getDocs, addDoc, serverTimestamp } from "firebase/firestore";
import { firestore, auth } from "../../../services/firebase";

/* ---------- DEFAULT MEDICINE ---------- */
const emptyMedicine = {
  medicineName: "",
  dosage: "",
  form: "",
  quantity: "",
  frequency: "",
  time: "",
  customTime: [],      // ✅ CHANGED FROM STRING TO ARRAY
  duration: "",
  startDate: null,
  endDate: "",
  foodInstruction: "",
  specialInstruction: "",
};

export default function AddPrescription() {
  const router = useRouter();

  const [patientId, setPatientId] = useState("");
  const [patient, setPatient] = useState(null);

  const [currentMedicine, setCurrentMedicine] = useState(emptyMedicine);
  const [medicines, setMedicines] = useState([]);
  const [editingIndex, setEditingIndex] = useState(null);

  const [dropdownType, setDropdownType] = useState("");
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  /* ---------- OPTIONS ---------- */
  const frequencyOptions = [
    "Once daily",
    "Twice daily",
    "Thrice daily",
    "Every X hours",
  ];

  const timeOptions = ["Morning", "Afternoon", "Evening", "Night"];

  const foodOptions = ["Before food", "After food", "With food", "Empty stomach"];

  /* ---------- REQUIRED TIMES FOR EACH FREQUENCY ---------- */
  const freqCount = {
    "Once daily": 1,
    "Twice daily": 2,
    "Thrice daily": 3,
    "Every X hours": 1,
  };

  /* ---------- HELPERS ---------- */
  const updateField = (key, value) => {
    let updated = { ...currentMedicine, [key]: value };

    if (key === "duration" && updated.startDate) {
      const end = new Date(updated.startDate);
      end.setDate(end.getDate() + Number(value));
      updated.endDate = end.toDateString();
    }

    if (key === "startDate" && updated.duration) {
      const end = new Date(value);
      end.setDate(end.getDate() + Number(updated.duration));
      updated.endDate = end.toDateString();
    }

    setCurrentMedicine(updated);
  };

  /* ---------- SEARCH PATIENT ---------- */
  const searchPatient = async () => {
    if (patientId.length !== 8) {
      Alert.alert("Invalid ID", "Patient ID must be 8 digits");
      return;
    }

    const q = query(
      collection(firestore, "users"),
      where("patientId", "==", patientId)
    );

    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      Alert.alert("Not Found", "No patient found");
      return;
    }

    const docSnap = snapshot.docs[0];

    setPatient({
      ...docSnap.data(),
      uid: docSnap.id,
    });
  };

  /* ---------- ADD / UPDATE MEDICINE ---------- */
  const addMedicine = () => {
    const m = currentMedicine;

    if (
      !m.medicineName ||
      !m.dosage ||
      !m.form ||
      !m.quantity ||
      !m.frequency ||
      !m.time ||
      !m.duration ||
      !m.startDate ||
      !m.foodInstruction
    ) {
      Alert.alert("Missing Fields", "Fill all required fields");
      return;
    }

    /* ---------- CUSTOM TIME VALIDATION ---------- */
    const required = freqCount[m.frequency];

    if (m.customTime.length > 0 && m.customTime.length !== required) {
      Alert.alert(
        "Custom Time Required",
        `You must select exactly ${required} custom time(s).`
      );
      return;
    }

    if (editingIndex !== null) {
      const updated = [...medicines];
      updated[editingIndex] = m;
      setMedicines(updated);
      setEditingIndex(null);
    } else {
      setMedicines([...medicines, m]);
    }

    setCurrentMedicine(emptyMedicine);
  };

  const editMedicine = (index) => {
    setCurrentMedicine(medicines[index]);
    setEditingIndex(index);
  };

  const removeMedicine = (index) => {
    setMedicines(medicines.filter((_, i) => i !== index));
  };

  /* ---------- SAVE ---------- */
  const savePrescription = async () => {
    if (!patient || medicines.length === 0) {
      Alert.alert("Error", "Add patient and medicines");
      return;
    }

    try {
      const prescriptionData = {
        patientUid: patient.uid,
        patientId: patient.patientId,
        patientName: patient.username,
        patientMobile: patient.mobile,
        medicines,
        status: "draft",
        createdAt: serverTimestamp(),
        createdBy: auth.currentUser.uid,
      };

      const docRef = await addDoc(
        collection(firestore, "prescriptions"),
        prescriptionData
      );

      router.replace({
        pathname: "/(admin-stack)/prescriptionPreview",
        params: { id: docRef.id },
      });
    } catch (err) {
      console.log("SAVE ERROR:", err);
      Alert.alert("Error", err.message);
    }
  };

  return (
    <ScrollView style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Add Prescription</Text>
        <TouchableOpacity onPress={savePrescription}>
          <Text style={styles.saveTop}>Save</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        {/* PATIENT ID */}
        <Text style={styles.label}>Patient ID</Text>
        <View style={styles.inputWithIcon}>
          <TextInput
            style={styles.input}
            keyboardType="number-pad"
            value={patientId}
            onChangeText={(t) =>
              setPatientId(t.replace(/[^0-9]/g, "").slice(0, 8))
            }
            placeholder="8-digit Patient ID"
          />
          <TouchableOpacity onPress={searchPatient}>
            <Ionicons name="search" size={18} color={COLORS.primary} />
          </TouchableOpacity>
        </View>

        {patient && (
          <View style={{ marginBottom: 16 }}>
            <Text>Name: {patient.username}</Text>
            <Text>Mobile: {patient.mobile}</Text>
          </View>
        )}

        {medicines.map((m, i) => (
          <View key={i} style={styles.selector}>
            <Text>{m.medicineName}</Text>
            <Text>
              {m.frequency} • {m.time}
              {m.customTime.length > 0
                ? ` (${m.customTime.join(", ")})`
                : ""}
            </Text>
            <Text>
              {m.startDate?.toDateString()} → {m.endDate}
            </Text>

            <View style={{ flexDirection: "row", marginTop: 6 }}>
              <TouchableOpacity onPress={() => editMedicine(i)}>
                <Text style={{ color: COLORS.primary, marginRight: 16 }}>
                  Edit
                </Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={() => removeMedicine(i)}>
                <Text style={{ color: "red" }}>Remove</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}

        {/* INPUTS */}
        {[
          ["Medicine Name", "medicineName"],
          ["Dosage", "dosage"],
          ["Form", "form"],
          ["Quantity per dose", "quantity"],
          ["Duration (days)", "duration"],
          ["Special Instruction", "specialInstruction"],
        ].map(([label, key]) => (
          <View key={key}>
            <Text style={styles.label}>{label}</Text>
            <TextInput
              style={styles.selector}
              value={currentMedicine[key]}
              onChangeText={(v) => updateField(key, v)}
            />
          </View>
        ))}

        {/* DROPDOWNS */}
        {[
          ["Frequency", "frequency"],
          ["Time of Intake", "time"],
          ["Food Instruction", "foodInstruction"],
        ].map(([label, key]) => (
          <TouchableOpacity
            key={key}
            style={styles.selector}
            onPress={() => setDropdownType(key)}
          >
            <Text>{currentMedicine[key] || `Select ${label}`}</Text>
          </TouchableOpacity>
        ))}

        {/* CUSTOM TIME MULTI-SELECTION */}
        <TouchableOpacity
          style={styles.selector}
          onPress={() => setShowTimePicker(true)}
        >
          <Text>
            {currentMedicine.customTime.length > 0
              ? currentMedicine.customTime.join(", ")
              : "Select Custom Time(s)"}
          </Text>
        </TouchableOpacity>

        {showTimePicker && (
          <DateTimePicker
            mode="time"
            value={new Date()}
            onChange={(e, d) => {
              if (d) {
                const required = freqCount[currentMedicine.frequency] || 1;

                const timeStr = d.toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                });

                let times = [...currentMedicine.customTime];

                if (times.length < required) {
                  times.push(timeStr);
                  updateField("customTime", times);
                } else {
                  Alert.alert(
                    "Limit Reached",
                    `You can only select ${required} custom time(s)`
                  );
                }
              }
              setShowTimePicker(false);
            }}
          />
        )}

        {/* START DATE */}
        <TouchableOpacity
          style={styles.selector}
          onPress={() => setShowDatePicker(true)}
        >
          <Text>
            {currentMedicine.startDate
              ? currentMedicine.startDate.toDateString()
              : "Select Start Date"}
          </Text>
        </TouchableOpacity>

        {showDatePicker && (
          <DateTimePicker
            mode="date"
            value={currentMedicine.startDate || new Date()}
            onChange={(e, d) => {
              if (d) updateField("startDate", d);
              setShowDatePicker(false);
            }}
          />
        )}

        {currentMedicine.endDate !== "" && (
          <View style={styles.selector}>
            <Text>End Date: {currentMedicine.endDate}</Text>
          </View>
        )}

        <TouchableOpacity style={styles.saveBtn} onPress={addMedicine}>
          <Text style={styles.saveText}>
            {editingIndex !== null ? "Update Medicine" : "Add Medicine"}
          </Text>
        </TouchableOpacity>
      </View>

      {/* DROPDOWN MODAL */}
      <Modal visible={!!dropdownType} transparent animationType="slide">
        <View style={{ flex: 1, justifyContent: "flex-end" }}>
          <View style={styles.card}>
            <Picker
              selectedValue={currentMedicine[dropdownType]}
              onValueChange={(v) => {
                updateField(dropdownType, v);
                setDropdownType("");
              }}
            >
              {(dropdownType === "frequency"
                ? frequencyOptions
                : dropdownType === "time"
                ? timeOptions
                : foodOptions
              ).map((o) => (
                <Picker.Item label={o} value={o} key={o} />
              ))}
            </Picker>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

/* ---------- STYLES (UNCHANGED) ---------- */
const styles = {
  container: { flex: 1, backgroundColor: COLORS.background, padding: 16 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  headerTitle: { fontSize: 18, fontWeight: "700", color: COLORS.textDark },
  saveTop: { color: COLORS.primary, fontWeight: "600" },
  card: { backgroundColor: COLORS.white, borderRadius: 16, padding: 16 },
  label: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 6,
    color: COLORS.textDark,
  },
  selector: {
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    marginBottom: 14,
  },
  inputWithIcon: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    marginBottom: 14,
  },
  input: { flex: 1, paddingVertical: 12 },
  saveBtn: {
    backgroundColor: COLORS.primary,
    padding: 16,
    borderRadius: 14,
    alignItems: "center",
    marginVertical: 12,
  },
  saveText: { color: COLORS.white, fontSize: 16, fontWeight: "700" },
};
