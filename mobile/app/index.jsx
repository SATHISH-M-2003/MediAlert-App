import { View, Text, StyleSheet, Image, TouchableOpacity, SafeAreaView, Dimensions } from "react-native";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import COLORS from "../constants/colors";

const { width, height } = Dimensions.get("window");

export default function Index() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <View style={styles.container}>
        
        {/* Top Curved Illustration Area */}
        <View style={styles.illustrationWrapper}>
          <View style={styles.illustrationContainer}>
            <Image 
              source={require('../assets/images/MALogo.png')} 
              style={styles.illustrationImage}
              resizeMode="contain"
            />
          </View>
        </View>

        {/* Text and Controls Area */}
        <View style={styles.contentContainer}>
          
          {/* Titles */}
          <Text style={styles.title}>
            Welcome to <Text style={styles.titleHighlight}>MediAlert</Text>
          </Text>
          
          <Text style={styles.subtitle}>
            Your smart medicine reminder for better{"\n"}health and timely care
          </Text>

          {/* Action Buttons */}
          <TouchableOpacity 
            style={styles.button}
            activeOpacity={0.8}
            onPress={() => router.push("/(auth)/roleSelection")}
          >
            <Text style={styles.buttonText}>Get Started</Text>
          </TouchableOpacity>

        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  illustrationWrapper: {
    height: height * 0.5,
    width: '100%',
    overflow: 'hidden',
    borderBottomLeftRadius: width * 0.6,
    borderBottomRightRadius: width * 0.6,
    backgroundColor: COLORS.background, // Converted to theme colors
    transform: [{ scaleX: 1.2 }],
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 20,
  },
  illustrationContainer: {
    transform: [{ scaleX: 0.833 }], // Reverse width scaling for internal content
    width: width,
    alignItems: 'center',
    justifyContent: 'center',
  },
  illustrationImage: {
    width: width * 0.85,
    height: width * 0.85,
    marginBottom: -20, // Pull it slightly down to overlap the curve as in design
  },
  contentContainer: {
    flex: 1,
    paddingHorizontal: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -20,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.textDark, // Converted to theme
    textAlign: 'center',
    marginBottom: 12,
  },
  titleHighlight: {
    color: COLORS.primary, // Converted to theme
  },
  subtitle: {
    fontSize: 15,
    fontWeight: '500',
    color: COLORS.textSecondary, // Converted to theme
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 40,
  },
  button: {
    width: '100%',
    height: 56,
    backgroundColor: COLORS.primary, // Converted to theme
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 15,
    elevation: 8,
    marginBottom: 24,
  },
  buttonText: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.white,
    letterSpacing: 0.5,
  }
});
