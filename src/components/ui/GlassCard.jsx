import React from 'react';
import { StyleSheet, View, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';

export const GlassCard = ({
    children,
    style,
    variant = 'default',
    intensity = 30
}) => {
    const gradientColors = variant === 'primary'
        ? ['rgba(99, 102, 241, 0.3)', 'rgba(168, 85, 247, 0.2)']
        : ['rgba(255, 255, 255, 0.1)', 'rgba(255, 255, 255, 0.05)'];

    const borderColors = variant === 'primary'
        ? ['#818cf8', '#a855f7', '#6366f1']
        : ['rgba(255,255,255,0.2)', 'rgba(255,255,255,0.1)', 'rgba(255,255,255,0.05)'];

    return (
        <View style={[styles.wrapper, style]}>
            {/* Gradient border */}
            <LinearGradient
                colors={borderColors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.borderGradient}
            >
                <View style={styles.innerContainer}>
                    {/* Glass background - use BlurView only on native */}
                    {Platform.OS !== 'web' ? (
                        <BlurView
                            intensity={intensity}
                            tint="dark"
                            style={styles.blur}
                        />
                    ) : (
                        <View style={styles.webBlurFallback} />
                    )}

                    {/* Gradient overlay */}
                    <LinearGradient
                        colors={gradientColors}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.gradientOverlay}
                    />

                    {/* Content */}
                    <View style={styles.content}>
                        {children}
                    </View>
                </View>
            </LinearGradient>
        </View>
    );
};

const styles = StyleSheet.create({
    wrapper: {
        borderRadius: 24,
        overflow: 'hidden',
    },
    borderGradient: {
        padding: 1,
        borderRadius: 24,
    },
    innerContainer: {
        borderRadius: 23,
        overflow: 'hidden',
        backgroundColor: 'rgba(15, 15, 20, 0.8)',
    },
    blur: {
        ...StyleSheet.absoluteFillObject,
    },
    webBlurFallback: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(15, 15, 20, 0.9)',
        // CSS blur for web
        ...(Platform.OS === 'web' ? {
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
        } : {}),
    },
    gradientOverlay: {
        ...StyleSheet.absoluteFillObject,
        opacity: 0.5,
    },
    content: {
        padding: 24,
        zIndex: 1,
    }
});
