import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView, Image } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import COLORS from '../../constants/colors';
import { useRouter } from 'expo-router';

export default function RoleSelection() {
    const router = useRouter();

    const handleSelectPharmacist = () => {
        // Navigate to admin signup
        router.push('/(auth)/adminsignup');
    };

    const handleSelectPatient = () => {
        // Navigate to patient signup
        router.push('/(auth)/signup');
    };

    return (
        <SafeAreaView style={styles.safeArea}>
            <StatusBar style="dark" />
            <View style={styles.container}>
                <View style={styles.card}>
                    {/* Company Header */}
                    <View style={styles.header}>
                        <Image
                            source={require('../../assets/images/MAHeader.png')}
                            style={{ width: '100%', height: 60, resizeMode: 'contain' }}
                        />
                    </View>
                    <Text style={styles.cardTitle}>Select Your Role</Text>

                    {/* Pharmacist Option */}
                    <TouchableOpacity
                        style={styles.roleButton}
                        onPress={handleSelectPharmacist}
                        activeOpacity={0.7}
                    >
                        <View style={styles.iconContainer}>
                            <Ionicons name="medkit" size={24} color={COLORS.white} />
                        </View>
                        <View style={styles.textContainer}>
                            <Text style={styles.roleTitle}>Pharmacist</Text>
                            <Text style={styles.roleSubtitle}>Access professional tools</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={24} color={COLORS.primary} style={styles.chevron} />
                    </TouchableOpacity>

                    {/* Patient Option */}
                    <TouchableOpacity
                        style={styles.roleButton}
                        onPress={handleSelectPatient}
                        activeOpacity={0.7}
                    >
                        <View style={styles.iconContainer}>
                            <Ionicons name="person-add" size={24} color={COLORS.white} />
                        </View>
                        <View style={styles.textContainer}>
                            <Text style={styles.roleTitle}>Patient</Text>
                            <Text style={styles.roleSubtitle}>Manage my prescriptions</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={24} color={COLORS.primary} style={styles.chevron} />
                    </TouchableOpacity>
                </View>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    container: {
        flex: 1,
        padding: 24,
        justifyContent: 'center',
    },
    header: {
        alignItems: 'center',
        marginBottom: 24,
    },
    card: {
        backgroundColor: COLORS.white,
        borderRadius: 20,
        padding: 24,
        borderWidth: 2,
        borderColor: COLORS.border,
        shadowColor: COLORS.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
        elevation: 5,
    },
    cardTitle: {
        fontSize: 22,
        fontWeight: '800',
        color: COLORS.textDark,
        textAlign: 'center',
        marginBottom: 30,
    },
    roleButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.inputBackground,
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#e2f0fb', // Slight inner border
    },
    iconContainer: {
        width: 50,
        height: 50,
        borderRadius: 14,
        backgroundColor: 'rgba(25, 118, 210, 0.4)', // Approx tint from image based on Primary
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    textContainer: {
        flex: 1,
    },
    roleTitle: {
        fontSize: 17,
        fontWeight: '700',
        color: COLORS.textDark,
        marginBottom: 4,
    },
    roleSubtitle: {
        fontSize: 14,
        fontWeight: '500',
        color: COLORS.textSecondary,
    },
    chevron: {
        backgroundColor: 'rgba(25, 118, 210, 0.15)',
        borderRadius: 10,
        padding: 2,
        overflow: 'hidden',
    }
});