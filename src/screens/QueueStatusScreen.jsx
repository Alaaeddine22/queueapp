import React, { useEffect, useState } from 'react';
import { StyleSheet, View, Text, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { VoidBackground } from '../components/ui/VoidBackground';
import { GlassCard } from '../components/ui/GlassCard';
import { BigNumber } from '../components/BigNumber';
import { ChromeBorder } from '../components/ui/ChromeBorder';
import { HapticButton } from '../components/ui/HapticButton';
import { QueueService } from '../services/queueService';
import * as Haptics from 'expo-haptics';

export const QueueStatusScreen = ({ navigation, route }) => {
    // 1. Correctly read params from route.params
    const { queueId, ticketId } = route.params || {};

    const [queue, setQueue] = useState(null);
    const [loading, setLoading] = useState(true);

    const onBack = async () => {
        // Optional: clear active ticket if leaving explicitly?
        // For now, just navigate back.
        // If "LEAVE QUEUE" is pressed, logic is handled there.
        navigation.navigate('Home');
    };

    // Safety check: if navigated here without params, go back
    if (!queueId || !ticketId) {
        // Can also useEffect to navigate back automatically
        return (
            <View style={styles.center}>
                <Text style={{ color: 'white' }}>Error: Missing Queue Data</Text>
                <HapticButton title="GO HOME" onPress={() => navigation.replace('Home')} />
            </View>
        );
    }

    useEffect(() => {
        const unsub = QueueService.subscribeToQueue(queueId, (data) => {
            setQueue(data);
            if (data) {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }
        });
        return () => unsub();
    }, [queueId]);

    useEffect(() => {
        if (!ticketId) return;
        setLoading(false);
    }, [ticketId]);

    if (!queue) return <View style={styles.center}><ActivityIndicator color="white" /></View>;

    const currentNumber = queue.currentNumber;
    // 2. Fix Ticket ID Parsing: use .pop() to handle underscores in queueId
    const myNumber = ticketId ? parseInt(ticketId.split('_').pop()) : 0;

    // Safety for NaN
    const safeMyNumber = isNaN(myNumber) ? 0 : myNumber;

    const ahead = Math.max(0, safeMyNumber - currentNumber);
    const estWait = ahead * 3;

    return (
        <View style={styles.container}>
            <VoidBackground />

            <View style={styles.topBar}>
                <Text style={styles.backLink} onPress={onBack}>← BACK</Text>
                <Text style={styles.queueTitle}>{queue.name.toUpperCase()}</Text>
            </View>

            <View style={styles.content}>
                <GlassCard style={styles.mainCard} intensity={40}>
                    <View style={styles.statusContainer}>
                        <BigNumber
                            value={currentNumber.toString().padStart(2, '0')}
                            label="NOW SERVING"
                            size={80}
                        />

                        <View style={styles.divider} />

                        <View style={styles.row}>
                            <View style={styles.stat}>
                                <Text style={styles.statLabel}>YOUR TICKET</Text>
                                <Text style={styles.statValue}>{safeMyNumber.toString().padStart(2, '0')}</Text>
                            </View>
                            <View style={styles.stat}>
                                <Text style={styles.statLabel}>EST. WAIT</Text>
                                <Text style={styles.statValue}>{estWait} MIN</Text>
                            </View>
                        </View>
                    </View>
                </GlassCard>

                <View style={styles.actions}>
                    <HapticButton
                        title="SNOOZE (5 MIN)"
                        variant="secondary"
                        onPress={async () => {
                            await QueueService.snoozeTicket(ticketId);
                            alert("Ticket snoozed for 5 minutes");
                        }}
                    />
                    <HapticButton
                        title="LEAVE QUEUE"
                        variant="secondary"
                        style={{ marginTop: 10, borderColor: '#ff4444' }}
                        textStyle={{ color: '#ff4444' }}
                        onPress={async () => {
                            await QueueService.leaveQueue(ticketId);
                            // Clear stored ticket
                            await AsyncStorage.removeItem('active_ticket');
                            navigation.replace('Home');
                        }}
                    />
                </View>

                {ahead === 0 && (
                    <ChromeBorder style={styles.servedNotification}>
                        <View style={styles.servedInner}>
                            <Text style={styles.servedText}>IT IS YOUR TURN</Text>
                        </View>
                    </ChromeBorder>
                )}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    center: { flex: 1, backgroundColor: '#050505', justifyContent: 'center', alignItems: 'center' },
    topBar: {
        paddingTop: 60,
        paddingHorizontal: 20,
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    backLink: { color: '#666', fontSize: 12, letterSpacing: 2 },
    queueTitle: { color: '#E0E0E0', fontSize: 12, letterSpacing: 2 },
    content: {
        flex: 1,
        justifyContent: 'center',
        padding: 20,
    },
    mainCard: {
        minHeight: 400,
        justifyContent: 'center',
        marginBottom: 20,
    },
    statusContainer: {
        alignItems: 'center',
    },
    divider: {
        height: 1,
        backgroundColor: '#333',
        width: '80%',
        marginVertical: 40,
    },
    row: {
        flexDirection: 'row',
        gap: 40,
    },
    stat: {
        alignItems: 'center',
    },
    statLabel: {
        color: '#666',
        fontSize: 10,
        letterSpacing: 2,
        marginBottom: 5,
    },
    statValue: {
        color: '#E0E0E0',
        fontSize: 24,
        fontVariant: ['tabular-nums'],
    },
    actions: {
        gap: 10,
    },
    servedNotification: {
        marginTop: 20,
        height: 60,
    },
    servedInner: {
        flex: 1,
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    servedText: {
        color: '#FFF',
        letterSpacing: 3,
        fontWeight: 'bold',
    }
});
