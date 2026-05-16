import { View, Text, Platform, KeyboardAvoidingView, TouchableOpacity, TextInput, ActivityIndicator, Alert, Image, SafeAreaView, ScrollView } from 'react-native'
import { useState } from 'react'
import styles from '../../assets/styles/signup.styles'
import { Ionicons } from '@expo/vector-icons'
import COLORS from '../../constants/colors'
import { useRouter } from 'expo-router'
import { createUserWithEmailAndPassword } from 'firebase/auth'
import { doc, setDoc } from 'firebase/firestore'
import { auth, firestore } from '../../services/firebase'
import { StatusBar } from 'expo-status-bar'

export default function Signup() {
  const [username, setUsername] = useState("")
  const [emailaddress, setEmailAddress] = useState("")
  const [mobileNumber, setMobileNumber] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  // ✅ Numeric Patient ID
  const generatePatientId = () => {
    const timestamp = Date.now().toString().slice(-5)
    const random = Math.floor(100 + Math.random() * 900)
    return `${timestamp}${random}`
  }

  // ✅ Mobile input handler (ONLY digits, max 10)
  const handleMobileChange = (text) => {
    const numericValue = text.replace(/[^0-9]/g, '')
    if (numericValue.length <= 10) {
      setMobileNumber(numericValue)
    }
  }

  const handleSignUp = async () => {
    if (!username || !emailaddress || !password || !mobileNumber) {
      Alert.alert('Please fill all required fields')
      return
    }

    // ✅ Mobile number validation
    if (mobileNumber.length !== 10) {
      Alert.alert('Invalid Mobile Number', 'Mobile number must be exactly 10 digits')
      return
    }

    setIsLoading(true)

    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        emailaddress.trim(),
        password
      )

      const user = userCredential.user
      const patientId = generatePatientId()

      await setDoc(doc(firestore, 'users', user.uid), {
        uid: user.uid,
        patientId,
        username: username.trim(),
        email: emailaddress.trim(),
        mobile: mobileNumber,
        role: 'patient',
        createdAt: new Date().toISOString(),
      })

      router.replace('/userhomepage')

    } catch (err) {
      console.log('Signup error', err)
      Alert.alert('Signup failed', err.message)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.background }}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "android" ? "padding" : "height"}>
        <ScrollView contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false}>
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
                  <Text style={styles.label}>Patient Name</Text>
                  <View style={styles.inputContainer}>
                    <Ionicons name="person-outline" size={20} color={COLORS.primary} style={styles.inputIcon} />
                    <TextInput
                      style={styles.input}
                      placeholder="Enter your Name"
                      placeholderTextColor={COLORS.placeholderText}
                      value={username}
                      onChangeText={setUsername}
                    />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Email</Text>
                  <View style={styles.inputContainer}>
                    <Ionicons name="mail-outline" size={20} color={COLORS.primary} style={styles.inputIcon} />
                    <TextInput
                      style={styles.input}
                      placeholder="Enter your Email"
                      placeholderTextColor={COLORS.placeholderText}
                      value={emailaddress}
                      onChangeText={setEmailAddress}
                    />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Mobile Number</Text>
                  <View style={styles.inputContainer}>
                    <Ionicons name="call" size={20} color={COLORS.primary} style={styles.inputIcon} />
                    <TextInput
                      style={styles.input}
                      placeholder="Enter your Mobile Number"
                      value={mobileNumber}
                      placeholderTextColor={COLORS.placeholderText}
                      onChangeText={handleMobileChange}   // ✅ UPDATED
                      keyboardType="number-pad"
                      maxLength={10}                      // ✅ HARD LIMIT
                    />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Password</Text>
                  <View style={styles.inputContainer}>
                    <Ionicons name="lock-closed-outline" size={20} color={COLORS.primary} style={styles.inputIcon} />
                    <TextInput
                      style={styles.input}
                      placeholder="Enter your Password"
                      placeholderTextColor={COLORS.placeholderText}
                      value={password}
                      onChangeText={setPassword}
                      secureTextEntry={!showPassword}
                    />
                    <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeIcon}>
                      <Ionicons
                        name={showPassword ? "eye-outline" : "eye-off-outline"}
                        size={20}
                        color={COLORS.primary}
                      />
                    </TouchableOpacity>
                  </View>
                </View>

                <TouchableOpacity style={styles.button} onPress={handleSignUp} disabled={isLoading}>
                  {isLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Sign Up</Text>}
                </TouchableOpacity>

                <View style={styles.footer}>
                  <Text style={styles.footerText}>Already have an account?</Text>
                  <TouchableOpacity onPress={() => router.push("/(auth)")}>
                    <Text style={styles.link}>Login</Text>
                  </TouchableOpacity>
                </View>

              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
