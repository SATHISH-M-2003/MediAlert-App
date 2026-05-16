import { View, Text, KeyboardAvoidingView, Platform, TouchableOpacity, TextInput, ActivityIndicator, ScrollView, Alert, Image, SafeAreaView } from 'react-native'
import { useState } from 'react'
import styles from '../../assets/styles/signup.styles'
import { Ionicons } from '@expo/vector-icons'
import COLORS from '../../constants/colors'
import { useRouter } from 'expo-router'
import DateTimePickerModal from "react-native-modal-datetime-picker";
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, firestore } from '../../services/firebase';
import { StatusBar } from 'expo-status-bar';



export default function AdminSignUp() {

    const [adminUserName, setAdminUserName] = useState("")
    const [mobileNumber, setMobileNumber] = useState("")
    const [emailaddress, setEmailAddress] = useState("")
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [licenseNumber, setLicenseNumber] = useState("")
    const [licenseAuthority, setLicenseAuthority] = useState("")
    const [pharmacyName, setPharmacyName] = useState("")
    const [pharmacyAddress, setPharmacyAddress] = useState("")


    const [dob, setDob] = useState("");
    const [isDatePickerVisible, setDatePickerVisibility] = useState(false);

    const handleConfirm = (date) => {
        setDob(date.toISOString().split("T")[0]);
        setDatePickerVisibility(false);
    };

    const router = useRouter();
    const ADMIN_INVITE_CODE = "PUT_A_SERVER_GENERATED_INVITE_CODE_HERE"; // replace or validate server-side

    const handleAdminSignUp = async (inviteCode) => {
        // if you have an input for inviteCode, check it. If not, require manual admin creation.
        if (!adminUserName || !emailaddress || !password) {
            Alert.alert('Please fill required fields');
            return;
        }
        // Example: simple check (not secure)
        // if (inviteCode !== ADMIN_INVITE_CODE) { Alert.alert('Invalid invite code'); return; }

        setIsLoading(true);
        try {
            const cred = await createUserWithEmailAndPassword(auth, emailaddress.trim(), password);
            const uid = cred.user.uid;
            await setDoc(doc(firestore, 'users', uid), {
                uid,
                email: emailaddress.trim(),
                adminUserName: adminUserName.trim(),
                mobile: mobileNumber || '',
                licenseNumber,
                licenseAuthority,
                pharmacyName,
                pharmacyAddress,
                dob,
                role: 'admin',
                createdAt: new Date().toISOString(),
            });
            // redirect to admin homepage
            router.replace('/adminhomepage');
        } catch (err) {
            console.log('Admin signup err', err);
            Alert.alert('Signup failed', err.message);
        } finally {
            setIsLoading(false);
        }
    };




    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.background }}>
            <StatusBar style="dark" />
            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === "android" ? "padding" : "height"}>
                <ScrollView
                    contentContainerStyle={{ flexGrow: 1 }}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    <View style={styles.container}>
                        <View style={styles.card}>
                            <View style={styles.header}>
                                <Image
                                    source={require('../../assets/images/MAHeader.png')}
                                    style={{ width: '100%', height: 60, resizeMode: 'contain' }}
                                />
                            </View>
                            <View style={styles.formContainer}>
                                <View style={styles.inputGroup}>
                                    <Text style={styles.label}>Pharmacist Name</Text>
                                    <View style={styles.inputContainer}>
                                        <Ionicons
                                            name="person-outline"
                                            size={20}
                                            color={COLORS.primary}
                                            style={styles.inputIcon}
                                        />
                                        <TextInput
                                            style={styles.input}
                                            placeholder="Enter your Name"
                                            placeholderTextColor={COLORS.placeholderText}
                                            value={adminUserName}
                                            onChangeText={setAdminUserName}
                                            autoCapitalize="none"
                                        />
                                    </View>
                                </View>

                                <View style={styles.inputGroup}>
                                    <Text style={styles.label}>Date of Birth</Text>
                                    <View style={styles.inputContainer}>
                                        <Ionicons
                                            name="calendar-outline"
                                            size={20}
                                            color={COLORS.primary}
                                            style={styles.inputIcon}
                                        />
                                        <TouchableOpacity onPress={() => setDatePickerVisibility(true)}>
                                            <View pointerEvents='none'>
                                                <TextInput
                                                    style={styles.input}
                                                    placeholder="Enter your DOB"
                                                    placeholderTextColor={COLORS.placeholderText}
                                                    value={dob}
                                                    editable={true}
                                                    onChangeText={setDob}
                                                    autoCapitalize="none"
                                                />
                                            </View>
                                        </TouchableOpacity>
                                        <DateTimePickerModal
                                            isVisible={isDatePickerVisible}
                                            mode="date"
                                            onConfirm={handleConfirm}
                                            onCancel={() => setDatePickerVisibility(false)}
                                        />

                                    </View>
                                </View>



                                <View style={styles.inputGroup}>
                                    <Text style={styles.label}>Email</Text>
                                    <View style={styles.inputContainer}>
                                        <Ionicons
                                            name="mail-outline"
                                            size={20}
                                            color={COLORS.primary}
                                            style={styles.inputIcon}
                                        />
                                        <TextInput
                                            style={styles.input}
                                            placeholder="Enter your email"
                                            placeholderTextColor={COLORS.placeholderText}
                                            value={emailaddress}
                                            onChangeText={setEmailAddress}
                                            autoCapitalize="none"
                                        />
                                    </View>
                                </View>







                                <View style={styles.inputGroup}>
                                    <Text style={styles.label}>Mobile Number</Text>
                                    <View style={styles.inputContainer}>
                                        <Ionicons
                                            name="call"
                                            size={20}
                                            color={COLORS.primary}
                                            style={styles.inputIcon}
                                        />
                                        <TextInput
                                            style={styles.input}
                                            placeholder="Enter your Mobile Number"
                                            value={mobileNumber}
                                            placeholderTextColor={COLORS.placeholderText}
                                            onChangeText={setMobileNumber}
                                            keyboardType="number-pad"
                                            autoCapitalize="none"
                                        />
                                    </View>
                                </View>

                                <View style={styles.inputGroup}>
                                    <Text style={styles.label}>Password</Text>
                                    <View style={styles.inputContainer}>
                                        <Ionicons
                                            name="lock-closed-outline"
                                            size={20}
                                            color={COLORS.primary}
                                            style={styles.inputIcon}
                                        />
                                        <TextInput
                                            style={styles.input}
                                            placeholder="Enter your Password"
                                            placeholderTextColor={COLORS.placeholderText}
                                            value={password}
                                            onChangeText={setPassword}
                                            secureTextEntry={!showPassword}
                                        />
                                        <TouchableOpacity
                                            onPress={() => setShowPassword(!showPassword)}
                                            style={styles.eyeIcon}
                                        >
                                            <Ionicons
                                                name={showPassword ? "eye-outline" : "eye-off-outline"}
                                                size={20}
                                                color={COLORS.primary}
                                            />
                                        </TouchableOpacity>
                                    </View>
                                </View>

                                <View style={styles.inputGroup}>
                                    <Text style={styles.label}>License Number</Text>
                                    <View style={styles.inputContainer}>
                                        <Ionicons
                                            name="document-text-outline"
                                            size={20}
                                            color={COLORS.primary}
                                            style={styles.inputIcon}
                                        />
                                        <TextInput
                                            style={styles.input}
                                            placeholder="Enter your License Number"
                                            value={licenseNumber}
                                            placeholderTextColor={COLORS.placeholderText}
                                            onChangeText={setLicenseNumber}
                                            keyboardType="number-pad"
                                            autoCapitalize="none"
                                        />
                                    </View>
                                </View>
                                <View style={styles.inputGroup}>
                                    <Text style={styles.label}>License Authority</Text>
                                    <View style={styles.inputContainer}>
                                        <Ionicons
                                            name="ribbon-outline"
                                            size={20}
                                            color={COLORS.primary}
                                            style={styles.inputIcon}
                                        />
                                        <TextInput
                                            style={styles.input}
                                            placeholder="Enter your Issuing Authority"
                                            placeholderTextColor={COLORS.placeholderText}
                                            value={licenseAuthority}
                                            onChangeText={setLicenseAuthority}
                                            autoCapitalize="none"
                                        />
                                    </View>
                                </View>
                                <View style={styles.inputGroup}>
                                    <Text style={styles.label}>Pharmacy Name</Text>
                                    <View style={styles.inputContainer}>
                                        <Ionicons
                                            name="business-outline"
                                            size={20}
                                            color={COLORS.primary}
                                            style={styles.inputIcon}
                                        />
                                        <TextInput
                                            style={styles.input}
                                            placeholder="Enter your Pharmacy Name"
                                            placeholderTextColor={COLORS.placeholderText}
                                            value={pharmacyName}
                                            onChangeText={setPharmacyName}
                                            autoCapitalize="none"
                                        />
                                    </View>
                                </View>
                                <View style={styles.inputGroup}>
                                    <Text style={styles.label}>Pharmacy Address</Text>
                                    <View style={styles.inputContainer}>
                                        <Ionicons
                                            name="location-outline"
                                            size={20}
                                            color={COLORS.primary}
                                            style={styles.inputIcon}
                                        />
                                        <TextInput
                                            style={styles.input}
                                            placeholder="Enter your Pharmacy Address"
                                            placeholderTextColor={COLORS.placeholderText}
                                            value={pharmacyAddress}
                                            onChangeText={setPharmacyAddress}
                                            autoCapitalize="none"
                                        />
                                    </View>
                                </View>



                                <TouchableOpacity style={styles.button} onPress={handleAdminSignUp} disabled={isLoading}>
                                    {isLoading ? (
                                        <ActivityIndicator color="#fff" />
                                    ) : (
                                        <Text style={styles.buttonText}>Sign Up</Text>
                                    )}
                                </TouchableOpacity>

                                <View style={styles.footer}>
                                    <Text style={styles.footerText}>Already have an account?</Text>
                                    <TouchableOpacity onPress={() => router.push("/(auth)/adminLogin")}>
                                        <Text style={styles.link}>Login</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>

                        </View>

                    </View>





































                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}