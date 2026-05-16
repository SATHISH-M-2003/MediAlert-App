import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Modal, Dimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { createAudioPlayer } from "expo-audio";
import COLORS from "../constants/colors";

const getNotifee = () => {
    try {
        return require("@notifee/react-native").default;
    } catch (e) {
        return null;
    }
};
import { snoozeAlarm, skipAlarm, markAlarmAsTaken } from "../services/alarmScheduler";

const SOUND_FILES = {
    "alarm.wav": require("../assets/sounds/alarm.wav"),
    "beep.wav": require("../assets/sounds/beep.wav"),
    "digital.wav": require("../assets/sounds/digital.wav"),
    "bell.wav": require("../assets/sounds/bell.wav"),
    "classic.wav": require("../assets/sounds/classic.wav"),
};

export default function AlarmModal({ notification, onDismiss }) {
    const playerRef = React.useRef(null);

    useEffect(() => {
        if (!notification) return;

        let audioPlayer = null;
        const soundFileName = notification.data?.sound || "alarm.wav";
        const soundSource = SOUND_FILES[soundFileName] || SOUND_FILES["alarm.wav"];

        try {
            audioPlayer = createAudioPlayer(soundSource);
            audioPlayer.loop = true;
            audioPlayer.play();
            playerRef.current = audioPlayer;
        } catch (e) {
            console.error("Error playing alarm sound:", e);
        }

        return () => {
            if (playerRef.current) {
                try {
                    playerRef.current.pause();
                    playerRef.current.release();
                } catch (err) {
                    console.warn("Error releasing player in cleanup:", err);
                }
                playerRef.current = null;
            }
        };
    }, [notification]);

    if (!notification) return null;

    const { medicineName, dose, alarmDocId } = notification.data || {};
    const title = notification.title || medicineName || "Alarm";

    const releasePlayer = () => {
        if (playerRef.current) {
            try {
                playerRef.current.pause();
                playerRef.current.release();
            } catch (err) {
                console.warn("Error releasing player:", err);
            }
            playerRef.current = null;
        }
    }

    const handleStop = async () => {
        releasePlayer();

        if (alarmDocId) {
            await markAlarmAsTaken(alarmDocId);
        }

        // Clear the notification from the system tray
        const notifee = getNotifee();
        if (notification.id && notifee) {
            await notifee.cancelNotification(notification.id);
        }

        onDismiss();
    };

    const handleSnooze = async () => {
        releasePlayer();

        if (alarmDocId) {
            // automatically schedules a new snooze via scheduler
            await snoozeAlarm(alarmDocId, 5);
        }

        if (notification.id) {
            const notifee = getNotifee();
            if (notifee) await notifee.cancelNotification(notification.id);
        }

        onDismiss();
    };

    return (
        <Modal visible={!!notification} animationType="fade" transparent>
            <View style={styles.container}>
                <View style={styles.iconContainer}>
                    <Ionicons name="alarm-outline" size={100} color={COLORS.primary} />
                </View>

                <Text style={styles.title}>{title}</Text>
                <Text style={styles.subtitle}>Time to take your {dose ? `${dose} ` : ""}medicine.</Text>

                <View style={styles.buttonContainer}>
                    <TouchableOpacity style={[styles.button, styles.snoozeButton]} onPress={handleSnooze}>
                        <Ionicons name="time" size={24} color="#FFF" />
                        <Text style={styles.buttonText}>Snooze (5m)</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={[styles.button, styles.stopButton]} onPress={handleStop}>
                        <Ionicons name="stop-circle" size={24} color="#FFF" />
                        <Text style={styles.buttonText}>Stop & Mark Taken</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
}

const { width } = Dimensions.get("window");
const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "rgba(0, 0, 0, 0.9)", // Dark fullscreen overlay
        justifyContent: "center",
        alignItems: "center",
        padding: 24,
    },
    iconContainer: {
        marginBottom: 40,
        backgroundColor: "rgba(255,255,255,0.1)",
        padding: 20,
        borderRadius: 80,
    },
    title: {
        fontSize: 32,
        fontWeight: "bold",
        color: "#fff",
        textAlign: "center",
        marginBottom: 16,
    },
    subtitle: {
        fontSize: 20,
        color: "#ddd",
        textAlign: "center",
        marginBottom: 60,
    },
    buttonContainer: {
        width: "100%",
        gap: 20,
    },
    button: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        paddingVertical: 18,
        borderRadius: 16,
        width: "100%",
    },
    stopButton: {
        backgroundColor: "#F44336", // Red for important action
    },
    snoozeButton: {
        backgroundColor: "#FF9800", // Orange for snooze
    },
    buttonText: {
        color: "#fff",
        fontSize: 20,
        fontWeight: "bold",
        marginLeft: 12,
    },
});
