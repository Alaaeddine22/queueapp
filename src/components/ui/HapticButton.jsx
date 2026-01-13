import React, { useRef } from 'react';
import { StyleSheet, Text, Pressable, Animated, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';

export const HapticButton = ({
    onPress,
    title,
    style,
    variant = 'primary',
    disabled = false,
    icon
}) => {
    const scaleAnim = useRef(new Animated.Value(1)).current;

    const handlePressIn = () => {
        if (!disabled) {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            Animated.spring(scaleAnim, {
                toValue: 0.95,
                useNativeDriver: true,
                speed: 50,
            }).start();
        }
    };

    const handlePressOut = () => {
        Animated.spring(scaleAnim, {
            toValue: 1,
            useNativeDriver: true,
            speed: 50,
        }).start();
    };

    const handlePress = () => {
        if (!disabled) {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            onPress();
        }
    };

    const isPrimary = variant === 'primary';

    const gradientColors = isPrimary
        ? ['#6366f1', '#8b5cf6', '#a855f7']
        : ['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.05)'];

    const borderColors = isPrimary
        ? ['#818cf8', '#a855f7']
        : ['rgba(255,255,255,0.2)', 'rgba(255,255,255,0.1)'];

    return (
        <Pressable
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            onPress={handlePress}
            disabled={disabled}
            style={[styles.pressable, style]}
        >
            <Animated.View
                style={[
                    styles.animatedContainer,
                    { transform: [{ scale: scaleAnim }] },
                    disabled && styles.disabled
                ]}
            >
                {/* Gradient border */}
                <LinearGradient
                    colors={borderColors}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.borderGradient}
                >
                    {/* Button background */}
                    <LinearGradient
                        colors={gradientColors}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.buttonGradient}
                    >
                        <View style={styles.contentRow}>
                            {icon && <View style={styles.iconContainer}>{icon}</View>}
                            <Text style={[
                                styles.text,
                                !isPrimary && styles.textSecondary
                            ]}>
                                {title.toUpperCase()}
                            </Text>
                        </View>
                    </LinearGradient>
                </LinearGradient>
            </Animated.View>
        </Pressable>
    );
};

const styles = StyleSheet.create({
    pressable: {
        marginVertical: 6,
    },
    animatedContainer: {
        borderRadius: 16,
        overflow: 'hidden',
    },
    borderGradient: {
        padding: 1,
        borderRadius: 16,
    },
    buttonGradient: {
        paddingVertical: 14,
        paddingHorizontal: 28,
        borderRadius: 15,
        alignItems: 'center',
        justifyContent: 'center',
    },
    contentRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    iconContainer: {
        marginRight: 4,
    },
    disabled: {
        opacity: 0.4,
    },
    text: {
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: '700',
        letterSpacing: 1.5,
        textShadowColor: 'rgba(0, 0, 0, 0.3)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 2,
    },
    textSecondary: {
        color: '#E0E0E0',
    },
});
