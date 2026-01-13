
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { GlassCard } from './ui/GlassCard';

export const DynamicQR = ({ queueId }) => {
    const [code, setCode] = useState('');
    const [error, setError] = useState(null);
    // Simple timer visualization could be added here

    useEffect(() => {
        if (!queueId) return;

        const rotateCode = async () => {
            // Generate simple 6-char random code
            const newCode = Math.random().toString(36).substring(2, 8).toUpperCase();
            setCode(newCode);
            try {
                await updateDoc(doc(db, 'queues', queueId), {
                    secureCode: newCode,
                    lastCodeUpdate: Date.now()
                });
                setError(null);
            } catch (e) {
                console.error("Failed to rotate QR", e);
                setError("Network Error: QR not syncing");
            }
        };

        rotateCode();
        const interval = setInterval(rotateCode, 30000);

        return () => clearInterval(interval);
    }, [queueId]);

    if (!code) return <Text style={styles.text}>Initializing Secure Link...</Text>;

    return (
        <GlassCard style={styles.container}>
            <View style={styles.qrWrapper}>
                <QRCode
                    value={code}
                    size={180}
                    backgroundColor="transparent"
                    color="white"
                />
            </View>
            <Text style={styles.codeText}>{code}</Text>
            <Text style={styles.helper}>Scan with Camera to Join</Text>
            {error && <Text style={styles.error}>{error}</Text>}
        </GlassCard>
    );
};

const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
        padding: 24,
    },
    qrWrapper: {
        padding: 10,
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderRadius: 12,
        marginBottom: 16,
    },
    codeText: {
        color: '#fff',
        fontSize: 24,
        fontWeight: 'bold',
        letterSpacing: 4,
        marginBottom: 4,
        fontVariant: ['tabular-nums']
    },
    helper: {
        color: '#888',
        fontSize: 12,
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    text: {
        color: '#fff'
    },
    error: {
        color: '#ff4444',
        marginTop: 8,
        fontSize: 12
    }
});
