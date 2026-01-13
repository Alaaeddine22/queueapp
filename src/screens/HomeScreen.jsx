import React, { useEffect, useState } from 'react';
import { StyleSheet, View, Text, Platform, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { VoidBackground } from '../components/ui/VoidBackground';
import { GlassCard } from '../components/ui/GlassCard';
import { HapticButton } from '../components/ui/HapticButton';
import { QueueService } from '../services/queueService';
import { useNavigation } from '@react-navigation/native';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';

export const HomeScreen = ({ onEnterAdmin }) => {
    const [queues, setQueues] = useState([]);
    const [joiningQueueId, setJoiningQueueId] = useState(null);
    const navigation = useNavigation();
    const [status, requestPermission] = Location.useForegroundPermissions();

    useEffect(() => {
        const unsub = QueueService.subscribeToAllQueues((allQueues) => {
            if (allQueues.length === 0) {
                QueueService.createQueue("Main Office", null, null, 'general');
            }
            setQueues(allQueues);
        });
        return () => unsub();
    }, []);

    const groupedQueues = queues.reduce((acc, q) => {
        const type = q.type || 'general';
        if (!acc[type]) acc[type] = [];
        acc[type].push(q);
        return acc;
    }, {});

    const handleJoin = async (q) => {
        if (joiningQueueId) return;
        setJoiningQueueId(q.id);

        try {
            const { status } = await requestPermission();
            if (status !== 'granted') {
                alert("Location is required to join.");
                setJoiningQueueId(null);
                return;
            }
            let loc = null;
            try {
                loc = await Promise.race([
                    Location.getCurrentPositionAsync({}),
                    new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 5000))
                ]);
            } catch (e) {
                console.log("Location timed out, using fallback.");
                loc = { coords: { latitude: 37.7749, longitude: -122.4194 } };
            }
            let pushToken = null;
            try {
                const { status: notifStatus } = await Notifications.requestPermissionsAsync();
                if (notifStatus === 'granted' && Platform.OS !== 'web') {
                    const tokenData = await Notifications.getExpoPushTokenAsync();
                    pushToken = tokenData.data;
                }
            } catch (notifErr) {
                console.warn("Notification setup failed:", notifErr);
            }

            const { latitude, longitude } = loc.coords;
            navigation.navigate('QRScan', {
                queueId: q.id,
                joinData: { latitude, longitude, pushToken }
            });
        } catch (err) {
            console.error("Join Flow Error:", err);
            alert(`Failed: ${err.message || "Unknown error"}`);
        } finally {
            setJoiningQueueId(null);
        }
    };

    const getWaitingCount = (q) => {
        const waiting = (q.lastIssuedNumber || 0) - (q.currentNumber || 0);
        return Math.max(0, waiting);
    };

    return (
        <View style={styles.container}>
            <VoidBackground />
            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
            >
                {/* Header Section */}
                <View style={styles.headerSection}>
                    <Text style={styles.logo}>⚡</Text>
                    <Text style={styles.appName}>QUEUE</Text>
                    <Text style={styles.tagline}>Smart Queue Management</Text>
                </View>

                {/* Queues Section */}
                <View style={styles.queuesSection}>
                    <Text style={styles.sectionTitle}>AVAILABLE QUEUES</Text>

                    {queues.length === 0 && (
                        <GlassCard style={styles.loadingCard}>
                            <Text style={styles.loadingText}>Connecting to server...</Text>
                            <View style={styles.loadingDots}>
                                <View style={styles.dot} />
                                <View style={[styles.dot, styles.dotDelay1]} />
                                <View style={[styles.dot, styles.dotDelay2]} />
                            </View>
                        </GlassCard>
                    )}

                    {Object.entries(groupedQueues).map(([type, list]) => (
                        <View key={type} style={styles.typeSection}>
                            <View style={styles.typeBadge}>
                                <LinearGradient
                                    colors={['rgba(99, 102, 241, 0.3)', 'rgba(168, 85, 247, 0.2)']}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 0 }}
                                    style={styles.typeBadgeGradient}
                                >
                                    <Text style={styles.typeText}>{type.toUpperCase()}</Text>
                                </LinearGradient>
                            </View>

                            {list.map(q => (
                                <GlassCard key={q.id} style={styles.queueCard} variant="default">
                                    <View style={styles.cardHeader}>
                                        <Text style={styles.queueName}>{q.name}</Text>
                                        <View style={styles.statusBadge}>
                                            <View style={styles.statusDot} />
                                            <Text style={styles.statusText}>ACTIVE</Text>
                                        </View>
                                    </View>

                                    <View style={styles.statsRow}>
                                        <View style={styles.statItem}>
                                            <Text style={styles.statNumber}>{getWaitingCount(q)}</Text>
                                            <Text style={styles.statLabel}>In Queue</Text>
                                        </View>
                                        <View style={styles.statDivider} />
                                        <View style={styles.statItem}>
                                            <Text style={styles.statNumber}>~{Math.max(1, getWaitingCount(q) * 3)}</Text>
                                            <Text style={styles.statLabel}>Min Wait</Text>
                                        </View>
                                        <View style={styles.statDivider} />
                                        <View style={styles.statItem}>
                                            <Text style={styles.statNumber}>#{q.currentNumber || 0}</Text>
                                            <Text style={styles.statLabel}>Now Serving</Text>
                                        </View>
                                    </View>

                                    <View style={styles.actionsRow}>
                                        <HapticButton
                                            title={joiningQueueId === q.id ? "LOCATING..." : "JOIN QUEUE"}
                                            onPress={() => handleJoin(q)}
                                            variant="primary"
                                            style={styles.joinButton}
                                            disabled={!!joiningQueueId}
                                        />
                                        <HapticButton
                                            title="ADMIN"
                                            variant="secondary"
                                            onPress={() => onEnterAdmin(q.id)}
                                            style={styles.adminButton}
                                            disabled={!!joiningQueueId}
                                        />
                                    </View>
                                </GlassCard>
                            ))}
                        </View>
                    ))}
                </View>

                {/* Footer */}
                <View style={styles.footer}>
                    <Text style={styles.footerText}>Powered by Firebase</Text>
                </View>
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0a0a0f',
    },
    scrollView: {
        flex: 1,
    },
    content: {
        flexGrow: 1,
        paddingHorizontal: 20,
        paddingTop: 60,
        paddingBottom: 40,
    },

    // Header
    headerSection: {
        alignItems: 'center',
        marginBottom: 40,
    },
    logo: {
        fontSize: 48,
        marginBottom: 8,
    },
    appName: {
        fontSize: 32,
        fontWeight: '800',
        color: '#ffffff',
        letterSpacing: 8,
        marginBottom: 8,
    },
    tagline: {
        fontSize: 14,
        color: 'rgba(255,255,255,0.5)',
        letterSpacing: 2,
    },

    // Queues Section
    queuesSection: {
        flex: 1,
    },
    sectionTitle: {
        fontSize: 11,
        color: 'rgba(255,255,255,0.4)',
        letterSpacing: 3,
        marginBottom: 20,
        marginLeft: 4,
    },

    // Loading State
    loadingCard: {
        alignItems: 'center',
        paddingVertical: 40,
    },
    loadingText: {
        color: 'rgba(255,255,255,0.6)',
        fontSize: 14,
        marginBottom: 16,
    },
    loadingDots: {
        flexDirection: 'row',
        gap: 8,
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#6366f1',
        opacity: 0.5,
    },
    dotDelay1: {
        opacity: 0.7,
    },
    dotDelay2: {
        opacity: 1,
    },

    // Type Section
    typeSection: {
        marginBottom: 24,
    },
    typeBadge: {
        alignSelf: 'flex-start',
        marginBottom: 16,
        borderRadius: 20,
        overflow: 'hidden',
    },
    typeBadgeGradient: {
        paddingHorizontal: 16,
        paddingVertical: 6,
    },
    typeText: {
        color: '#a5b4fc',
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 2,
    },

    // Queue Card
    queueCard: {
        marginBottom: 16,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    queueName: {
        color: '#ffffff',
        fontSize: 22,
        fontWeight: '600',
        letterSpacing: 0.5,
    },
    statusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    statusDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#22c55e',
    },
    statusText: {
        color: '#22c55e',
        fontSize: 10,
        fontWeight: '700',
        letterSpacing: 1,
    },

    // Stats
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.3)',
        borderRadius: 16,
        padding: 16,
        marginBottom: 20,
    },
    statItem: {
        flex: 1,
        alignItems: 'center',
    },
    statNumber: {
        color: '#ffffff',
        fontSize: 24,
        fontWeight: '700',
        marginBottom: 4,
    },
    statLabel: {
        color: 'rgba(255,255,255,0.5)',
        fontSize: 10,
        letterSpacing: 1,
        textTransform: 'uppercase',
    },
    statDivider: {
        width: 1,
        height: 40,
        backgroundColor: 'rgba(255,255,255,0.1)',
    },

    // Actions
    actionsRow: {
        flexDirection: 'row',
        gap: 12,
    },
    joinButton: {
        flex: 2,
    },
    adminButton: {
        flex: 1,
    },

    // Footer
    footer: {
        alignItems: 'center',
        marginTop: 32,
        paddingBottom: 20,
    },
    footerText: {
        color: 'rgba(255,255,255,0.3)',
        fontSize: 12,
    },
});
