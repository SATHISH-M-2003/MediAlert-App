import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, KeyboardAvoidingView, Platform, Alert, Image, SafeAreaView } from 'react-native'
import styles from "../../assets/styles/login.styles"
import { useState } from 'react';
import { Ionicons } from "@expo/vector-icons"
import COLORS from '../../constants/colors'
import { Link } from "expo-router"
import { signInWithEmailAndPassword } from 'firebase/auth';
import { getDoc, doc } from 'firebase/firestore';
import { auth, firestore } from '../../services/firebase';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
export default function Login() {
  const [emailaddress, setEmailAddress] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const router = useRouter();

  const handleLogin = async () => {
    if (!emailaddress || !password) {
      Alert.alert('Enter email and password');
      return;
    }
    setIsLoading(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, emailaddress.trim(), password);
      const uid = cred.user.uid;
      const userSnap = await getDoc(doc(firestore, 'users', uid));
      if (userSnap.exists()) {
        const role = userSnap.data().role;
        if (role === 'admin') router.replace('/adminhomepage');
        else router.replace('/userhomepage');
      } else {
        // fallback
        router.replace('/userhomepage');
      }
    } catch (err) {
      console.log('Login error', err);
      Alert.alert('Login failed', err.message);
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
                <Text style={styles.label}>Patient Email</Text>
                <View style={styles.inputContainer}>
                  <Ionicons
                    name="mail-outline"
                    size={20}
                    color={COLORS.primary}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Enter your Email"
                    placeholderTextColor={COLORS.placeholderText}
                    value={emailaddress}
                    onChangeText={setEmailAddress}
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
                    placeholder="Enter your password"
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
              <TouchableOpacity style={styles.button} onPress={handleLogin} disabled={isLoading}>
                {isLoading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.buttonText}>Login</Text>
                )}
              </TouchableOpacity>

              <View style={styles.footer}>
                <Text style={styles.footerText}>Don't have an account?</Text>
                <Link href="/signup" asChild>
                  <TouchableOpacity>
                    <Text style={styles.link}>Sign Up</Text>
                  </TouchableOpacity>
                </Link>
              </View>









            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}