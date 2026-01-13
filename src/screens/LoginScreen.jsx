import React, { useState } from 'react';
import {
    View,
    Text,
    TextInput,
    StyleSheet,
    Alert,
    KeyboardAvoidingView,
    Platform
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { signInWithEmailAndPassword, auth } from '../services/firebase';
import { GlassCard } from '../components/ui/GlassCard';
import { HapticButton } from '../components/ui/HapticButton';
import { VoidBackground } from '../components/ui/VoidBackground';

export const LoginScreen = ({ navigation, route }) => {
    const { queueId } = route.params || {};
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);

    const handleLogin = async () => {
        if (!email || !password) {
            Alert.alert("Missing Info", "Please enter both email and password.");
            return;
        }

        setLoading(true);
        try {
            await signInWithEmailAndPassword(auth, email, password);
            navigation.replace('Admin', { queueId });
        } catch (error) {
            console.error("Login Error:", error);
            let msg = "Login failed. Please try again.";
            if (error.code === 'auth/invalid-email') msg = "That email address format looks wrong.";
            if (error.code === 'auth/user-not-found') msg = "No admin account found with this email.";
            if (error.code === 'auth/wrong-password') msg = "Incorrect password.";
            if (error.code === 'auth/too-many-requests') msg = "Too many attempts. Please try again later.";
            Alert.alert("Access Denied", msg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <VoidBackground>
            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : "height"}
                style={styles.container}
            >
                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.lockIcon}>🔐</Text>
                    <Text style={styles.title}>Admin Access</Text>
                    <Text style={styles.subtitle}>Enter your credentials to manage the queue</Text>
                </View>

                {/* Login Card */}
                <GlassCard style={styles.card}>
                    <View style={styles.form}>
                        {/* Email Input */}
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>EMAIL ADDRESS</Text>
                            <View style={styles.inputWrapper}>
                                <LinearGradient
                                    colors={['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.05)']}
                                    style={styles.inputGradient}
                                >
                                    <TextInput
                                        placeholder="admin@company.com"
                                        placeholderTextColor="rgba(255,255,255,0.3)"
                                        style={styles.input}
                                        value={email}
                                        onChangeText={setEmail}
                                        autoCapitalize="none"
                                        keyboardType="email-address"
                                        autoCorrect={false}
                                    />
                                </LinearGradient>
                            </View>
                        </View>

                        {/* Password Input */}
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>PASSWORD</Text>
                            <View style={styles.inputWrapper}>
                                <LinearGradient
                                    colors={['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.05)']}
                                    style={styles.inputGradient}
                                >
                                    <TextInput
                                        placeholder="••••••••••••"
                                        placeholderTextColor="rgba(255,255,255,0.3)"
                                        style={styles.input}
                                        value={password}
                                        onChangeText={setPassword}
                                        secureTextEntry
                                        autoCapitalize="none"
                                    />
                                </LinearGradient>
                            </View>
                        </View>

                        {/* Buttons */}
                        <View style={styles.actions}>
                            <HapticButton
                                title={loading ? "🔄 VERIFYING..." : "🚀 LOGIN"}
                                onPress={handleLogin}
                                variant="primary"
                                disabled={loading}
                            />

                            <HapticButton
                                title="← BACK"
                                onPress={() => navigation.goBack()}
                                variant="secondary"
                            />
                        </View>
                    </View>
                </GlassCard>

                {/* Footer */}
                <View style={styles.footer}>
                    <Text style={styles.footerText}>Secure connection • Firebase Auth</Text>
                </View>
            </KeyboardAvoidingView>
        </VoidBackground>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        padding: 20,
    },

    // Header
    header: {
        alignItems: 'center',
        marginBottom: 40,
    },
    lockIcon: {
        fontSize: 48,
        marginBottom: 16,
    },
    title: {
        fontSize: 32,
        fontWeight: '800',
        color: '#ffffff',
        letterSpacing: 1,
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 14,
        color: 'rgba(255,255,255,0.5)',
        textAlign: 'center',
    },

    // Card
    card: {
        marginBottom: 30,
    },
    form: {
        gap: 24,
    },

    // Input Group
    inputGroup: {
        gap: 10,
    },
    label: {
        fontSize: 11,
        fontWeight: '700',
        color: 'rgba(255,255,255,0.5)',
        letterSpacing: 2,
        marginLeft: 4,
    },
    inputWrapper: {
        borderRadius: 16,
        overflow: 'hidden',
    },
    inputGradient: {
        borderRadius: 16,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    input: {
        padding: 16,
        color: '#ffffff',
        fontSize: 16,
    },

    // Actions
    actions: {
        marginTop: 8,
        gap: 12,
    },

    // Footer
    footer: {
        alignItems: 'center',
    },
    footerText: {
        color: 'rgba(255,255,255,0.3)',
        fontSize: 12,
    },
});