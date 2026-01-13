
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { VoidBackground } from '../components/ui/VoidBackground';
import { GlassCard } from '../components/ui/GlassCard';
import { HapticButton } from '../components/ui/HapticButton';
import { QueueService } from '../services/queueService';

export const QRScanScreen = ({ navigation, route }) => {
    // Expect data needed to join
    const { queueId, joinData } = route.params || {};

    const [permission, requestPermission] = useCameraPermissions();
    const [scanned, setScanned] = useState(false);
    const [processing, setProcessing] = useState(false);

    useEffect(() => {
        if (!permission) requestPermission();
    }, [permission]);

    if (!permission) return <View style={styles.container} />;

    if (!permission.granted) {
        return (
            <VoidBackground>
                <View style={styles.centerContainer}>
                    <GlassCard style={styles.card}>
                        <Text style={styles.text}>Camera access is required to join the queue.</Text>
                        <HapticButton title="Grant Permission" onPress={requestPermission} />
                        <HapticButton title="Cancel" onPress={() => navigation.goBack()} variant="secondary" />
                    </GlassCard>
                </View>
            </VoidBackground>
        );
    }

    const handleBarCodeScanned = async ({ data }) => {
        if (scanned || processing) return;
        setScanned(true);
        setProcessing(true);

        try {
            // Perform Join Logic Here
            const ticket = await QueueService.joinQueue(queueId, null, {
                ...joinData,
                scannedCode: data
            });

            // Persist
            await AsyncStorage.setItem('active_ticket', JSON.stringify({
                queueId,
                ticketId: ticket.id
            }));

            // Navigate to Status
            navigation.replace('QueueStatus', {
                queueId,
                ticketId: ticket.id
            });

        } catch (error) {
            Alert.alert("Join Failed", error.message, [
                {
                    text: "Try Again", onPress: () => {
                        setScanned(false);
                        setProcessing(false);
                    }
                },
                { text: "Cancel", style: 'cancel', onPress: () => navigation.goBack() }
            ]);
        }
    };

    return (
        <View style={styles.container}>
            <CameraView
                style={StyleSheet.absoluteFillObject}
                onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
                barcodeScannerSettings={{
                    barcodeTypes: ["qr"],
                }}
            />

            <View style={styles.overlay}>
                {processing ? (
                    <GlassCard style={styles.processingCard}>
                        <ActivityIndicator color="white" />
                        <Text style={styles.processingText}>Verifying & Joining...</Text>
                    </GlassCard>
                ) : (
                    <>
                        <View style={styles.scannerFrame} />
                        <Text style={styles.hint}>Scan the queue QR Code</Text>
                        <HapticButton
                            title="Cancel"
                            onPress={() => navigation.goBack()}
                            style={styles.cancelBtn}
                        />
                    </>
                )}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: 'black' },
    centerContainer: { flex: 1, padding: 20, justifyContent: 'center' },
    card: { padding: 20, alignItems: 'center', gap: 20 },
    text: { color: 'white', textAlign: 'center' },
    overlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.5)'
    },
    scannerFrame: {
        width: 250,
        height: 250,
        borderWidth: 2,
        borderColor: '#fff',
        backgroundColor: 'transparent',
    },
    hint: {
        color: 'white',
        marginTop: 20,
        fontSize: 16,
        fontWeight: 'bold'
    },
    cancelBtn: {
        marginTop: 40,
        width: 200
    },
    processingCard: {
        padding: 40,
        alignItems: 'center',
        gap: 20
    },
    processingText: {
        color: '#E0E0E0',
        letterSpacing: 2,
        marginTop: 10
    }
});
