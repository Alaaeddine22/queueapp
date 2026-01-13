import React, { useEffect, useState } from 'react';
import { StyleSheet, View, Text, ActivityIndicator, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { VoidBackground } from '../components/ui/VoidBackground';
import { GlassCard } from '../components/ui/GlassCard';
import { BigNumber } from '../components/BigNumber';
import { HapticButton } from '../components/ui/HapticButton';
import { QueueService } from '../services/queueService';
import { DynamicQR } from '../components/DynamicQR';

export const AdminScreen = ({ navigation, route }) => {
    const { queueId } = route.params || {};
    const onBack = () => navigation.goBack();
    const [queue, setQueue] = useState(null);
    const [view, setView] = useState('controls');
    const [stats, setStats] = useState(null);

    useEffect(() => {
        if (view === 'dashboard' && queueId) {
            QueueService.getQueueStats(queueId).then(setStats);
        }
    }, [view, queueId]);

    useEffect(() => {
        if (!queueId) return;
        const unsub = QueueService.subscribeToQueue(queueId, setQueue);
        return () => unsub();
    }, [queueId]);

    const handleNext = async () => {
        if (queueId) {
            await QueueService.nextCustomer(queueId);
        }
    };

    const handleReset = async () => {
        if (queueId) {
            try {
                await QueueService.resetQueue(queueId);
                alert('Queue has been reset!');
            } catch (e) {
                alert('Failed to reset queue: ' + e.message);
            }
        }
    };

    const handlePause = async () => {
        if (queueId && queue) {
            try {
                const newPausedState = !queue.isPaused;
                await QueueService.pauseQueue(queueId, newPausedState);
                alert(newPausedState ? 'Queue paused!' : 'Queue resumed!');
            } catch (e) {
                alert('Failed to pause queue: ' + e.message);
            }
        }
    };

    if (!queue) {
        return (
            <View style={styles.container}>
                <VoidBackground />
                <View style={styles.centerContent}>
                    <View style={styles.loadingSpinner}>
                        <ActivityIndicator size="large" color="#a855f7" />
                    </View>
                    <Text style={styles.loadingText}>Connecting to Database...</Text>
                    <HapticButton
                        title="CANCEL"
                        onPress={onBack}
                        variant="secondary"
                        style={{ marginTop: 40 }}
                    />
                </View>
            </View>
        );
    }

    const inLine = (queue.lastIssuedNumber || 0) - (queue.currentNumber || 0);

    return (
        <View style={styles.container}>
            <VoidBackground />

            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.backLink} onPress={onBack}>← EXIT</Text>
                <View style={styles.headerCenter}>
                    <Text style={styles.headerTitle}>ADMIN PANEL</Text>
                    <Text style={styles.headerSubtitle}>{(queue.name || 'Unknown').toUpperCase()}</Text>
                </View>
                <View style={styles.statusIndicator}>
                    <View style={styles.statusDot} />
                    <Text style={styles.statusText}>LIVE</Text>
                </View>
            </View>

            {/* Tab Navigation */}
            <View style={styles.tabContainer}>
                <LinearGradient
                    colors={['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.05)']}
                    style={styles.tabBackground}
                >
                    {['controls', 'qr', 'dashboard'].map((tab) => (
                        <Text
                            key={tab}
                            style={[
                                styles.tab,
                                view === tab && styles.tabActive
                            ]}
                            onPress={() => setView(tab)}
                        >
                            {tab === 'controls' ? '🎛️ CONTROLS' :
                                tab === 'qr' ? '📱 QR CODE' : '📊 ANALYTICS'}
                        </Text>
                    ))}
                </LinearGradient>
            </View>

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
            >
                {view === 'controls' ? (
                    <>
                        {/* Now Serving Card */}
                        <GlassCard style={styles.mainCard} variant="primary">
                            <Text style={styles.cardLabel}>NOW SERVING</Text>
                            <BigNumber value={queue.currentNumber || 0} size={120} color="#ffffff" />
                        </GlassCard>

                        {/* Stats Row */}
                        <View style={styles.statsRow}>
                            <GlassCard style={styles.statCard}>
                                <Text style={styles.statValue}>{Math.max(0, inLine)}</Text>
                                <Text style={styles.statLabel}>WAITING</Text>
                            </GlassCard>
                            <GlassCard style={styles.statCard}>
                                <Text style={styles.statValue}>#{queue.lastIssuedNumber || 0}</Text>
                                <Text style={styles.statLabel}>LAST TICKET</Text>
                            </GlassCard>
                            <GlassCard style={styles.statCard}>
                                <Text style={styles.statValue}>~{Math.max(1, inLine * 3)}m</Text>
                                <Text style={styles.statLabel}>EST. WAIT</Text>
                            </GlassCard>
                        </View>

                        {/* Next Customer Button */}
                        <View style={styles.actionSection}>
                            <HapticButton
                                title="⏭️  NEXT CUSTOMER"
                                onPress={handleNext}
                                variant="primary"
                                style={styles.nextButton}
                            />
                            <Text style={styles.actionHint}>Press to advance the queue</Text>
                        </View>

                        {/* Quick Actions */}
                        <View style={styles.quickActions}>
                            <HapticButton
                                title={queue.isPaused ? "RESUME QUEUE" : "PAUSE QUEUE"}
                                variant="secondary"
                                onPress={handlePause}
                                style={styles.quickButton}
                            />
                            <HapticButton
                                title="RESET QUEUE"
                                variant="secondary"
                                onPress={handleReset}
                                style={styles.quickButton}
                            />
                        </View>
                    </>
                ) : view === 'qr' ? (
                    <GlassCard style={styles.qrCard}>
                        <Text style={styles.qrTitle}>SCAN TO JOIN</Text>
                        <Text style={styles.qrSubtitle}>Display this code for customers</Text>
                        <View style={styles.qrWrapper}>
                            <DynamicQR queueId={queueId} />
                        </View>
                        <Text style={styles.qrHint}>QR code refreshes automatically</Text>
                    </GlassCard>
                ) : (
                    <>
                        <GlassCard style={styles.analyticsCard}>
                            <Text style={styles.analyticsTitle}>📈 PERFORMANCE</Text>
                            {!stats ? (
                                <ActivityIndicator color="#a855f7" style={{ marginTop: 20 }} />
                            ) : (
                                <View style={styles.analyticsGrid}>
                                    <View style={styles.analyticItem}>
                                        <Text style={styles.analyticValue}>{stats.avgWait}m</Text>
                                        <Text style={styles.analyticLabel}>AVG WAIT TIME</Text>
                                    </View>
                                    <View style={styles.analyticItem}>
                                        <Text style={styles.analyticValue}>{stats.throughput}</Text>
                                        <Text style={styles.analyticLabel}>SERVED TODAY</Text>
                                    </View>
                                    <View style={styles.analyticItem}>
                                        <Text style={[styles.analyticValue, { color: '#22c55e' }]}>
                                            {100 - stats.abandonment}%
                                        </Text>
                                        <Text style={styles.analyticLabel}>COMPLETION</Text>
                                    </View>
                                    <View style={styles.analyticItem}>
                                        <Text style={[styles.analyticValue, { color: '#f59e0b' }]}>
                                            {stats.abandonment}%
                                        </Text>
                                        <Text style={styles.analyticLabel}>ABANDONED</Text>
                                    </View>
                                </View>
                            )}
                        </GlassCard>

                        <GlassCard style={styles.analyticsCard}>
                            <Text style={styles.analyticsTitle}>📊 TODAY'S SUMMARY</Text>
                            <View style={styles.summaryRow}>
                                <Text style={styles.summaryText}>Peak Hour</Text>
                                <Text style={styles.summaryValue}>2:00 PM - 3:00 PM</Text>
                            </View>
                            <View style={styles.summaryRow}>
                                <Text style={styles.summaryText}>Longest Wait</Text>
                                <Text style={styles.summaryValue}>23 minutes</Text>
                            </View>
                            <View style={styles.summaryRow}>
                                <Text style={styles.summaryText}>Service Rating</Text>
                                <Text style={styles.summaryValue}>⭐ 4.8 / 5.0</Text>
                            </View>
                        </GlassCard>
                    </>
                )}
            </ScrollView>
        </View >
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0a0a0f',
    },
    centerContent: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingSpinner: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: 'rgba(168, 85, 247, 0.2)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    loadingText: {
        color: 'rgba(255,255,255,0.5)',
        marginTop: 20,
        letterSpacing: 2,
        fontSize: 12,
    },

    // Header
    header: {
        paddingTop: 60,
        paddingHorizontal: 20,
        paddingBottom: 20,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    backLink: {
        color: 'rgba(255,255,255,0.6)',
        fontSize: 14,
        fontWeight: '600',
    },
    headerCenter: {
        alignItems: 'center',
    },
    headerTitle: {
        color: '#ffffff',
        fontSize: 18,
        fontWeight: '800',
        letterSpacing: 2,
    },
    headerSubtitle: {
        color: 'rgba(255,255,255,0.5)',
        fontSize: 11,
        letterSpacing: 1,
        marginTop: 4,
    },
    statusIndicator: {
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
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 1,
    },

    // Tabs
    tabContainer: {
        paddingHorizontal: 20,
        marginBottom: 20,
    },
    tabBackground: {
        flexDirection: 'row',
        borderRadius: 16,
        padding: 4,
    },
    tab: {
        flex: 1,
        paddingVertical: 12,
        textAlign: 'center',
        color: 'rgba(255,255,255,0.5)',
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 1,
        borderRadius: 12,
    },
    tabActive: {
        backgroundColor: 'rgba(168, 85, 247, 0.3)',
        color: '#ffffff',
    },

    // Content
    scrollView: {
        flex: 1,
    },
    content: {
        paddingHorizontal: 20,
        paddingBottom: 40,
    },

    // Main Card
    mainCard: {
        alignItems: 'center',
        paddingVertical: 40,
        marginBottom: 20,
    },
    cardLabel: {
        color: 'rgba(255,255,255,0.6)',
        fontSize: 12,
        letterSpacing: 3,
        marginBottom: 10,
    },

    // Stats Row
    statsRow: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 30,
    },
    statCard: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: 20,
    },
    statValue: {
        color: '#ffffff',
        fontSize: 24,
        fontWeight: '700',
        fontVariant: ['tabular-nums'],
    },
    statLabel: {
        color: 'rgba(255,255,255,0.5)',
        fontSize: 9,
        letterSpacing: 1,
        marginTop: 6,
    },

    // Action Section
    actionSection: {
        alignItems: 'center',
        marginBottom: 30,
    },
    nextButton: {
        width: '100%',
    },
    actionHint: {
        color: 'rgba(255,255,255,0.3)',
        fontSize: 11,
        marginTop: 12,
    },

    // Quick Actions
    quickActions: {
        flexDirection: 'row',
        gap: 12,
    },
    quickButton: {
        flex: 1,
    },

    // QR View
    qrCard: {
        alignItems: 'center',
        paddingVertical: 40,
    },
    qrTitle: {
        color: '#ffffff',
        fontSize: 20,
        fontWeight: '700',
        letterSpacing: 2,
        marginBottom: 8,
    },
    qrSubtitle: {
        color: 'rgba(255,255,255,0.5)',
        fontSize: 12,
        marginBottom: 30,
    },
    qrWrapper: {
        backgroundColor: '#ffffff',
        padding: 20,
        borderRadius: 20,
        marginBottom: 20,
    },
    qrHint: {
        color: 'rgba(255,255,255,0.4)',
        fontSize: 11,
    },

    // Analytics
    analyticsCard: {
        marginBottom: 20,
    },
    analyticsTitle: {
        color: '#ffffff',
        fontSize: 14,
        fontWeight: '700',
        letterSpacing: 1,
        marginBottom: 20,
    },
    analyticsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 20,
    },
    analyticItem: {
        width: '45%',
        alignItems: 'center',
        paddingVertical: 16,
        backgroundColor: 'rgba(0,0,0,0.3)',
        borderRadius: 16,
    },
    analyticValue: {
        color: '#a855f7',
        fontSize: 28,
        fontWeight: '700',
        fontVariant: ['tabular-nums'],
    },
    analyticLabel: {
        color: 'rgba(255,255,255,0.5)',
        fontSize: 10,
        letterSpacing: 1,
        marginTop: 6,
    },
    summaryRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255,255,255,0.1)',
    },
    summaryText: {
        color: 'rgba(255,255,255,0.6)',
        fontSize: 14,
    },
    summaryValue: {
        color: '#ffffff',
        fontSize: 14,
        fontWeight: '600',
    },
});