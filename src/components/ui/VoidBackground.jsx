import React, { useEffect, useRef } from 'react';
import { StyleSheet, View, Dimensions, Animated, Easing } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const { width, height } = Dimensions.get('window');

export const VoidBackground = ({ children }) => {
    const shimmer = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.loop(
            Animated.timing(shimmer, {
                toValue: 1,
                duration: 8000,
                easing: Easing.linear,
                useNativeDriver: true,
            })
        ).start();
    }, []);

    const translateX = shimmer.interpolate({
        inputRange: [0, 1],
        outputRange: [-width * 2, width * 2],
    });

    // If no children, render as background-only (for HomeScreen pattern)
    if (!children) {
        return (
            <View style={styles.backgroundOnly} pointerEvents="none">
                <LinearGradient
                    colors={['#0a0a0f', '#0d0d15', '#0a0a0f']}
                    style={styles.base}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 0, y: 1 }}
                />
                <View style={styles.glowContainer}>
                    <LinearGradient
                        colors={['transparent', 'rgba(99, 102, 241, 0.08)', 'transparent']}
                        style={[styles.glow, { top: '10%', left: '-20%' }]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                    />
                    <LinearGradient
                        colors={['transparent', 'rgba(168, 85, 247, 0.06)', 'transparent']}
                        style={[styles.glow, { bottom: '20%', right: '-30%' }]}
                        start={{ x: 1, y: 0 }}
                        end={{ x: 0, y: 1 }}
                    />
                </View>
                <Animated.View style={[styles.shimmer, { transform: [{ translateX }] }]}>
                    <LinearGradient
                        colors={['transparent', 'rgba(255,255,255,0.02)', 'transparent']}
                        style={styles.shimmerGradient}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                    />
                </Animated.View>
            </View>
        );
    }

    // With children, render as a full-screen wrapper
    return (
        <View style={styles.wrapper}>
            {/* Background layers */}
            <View style={styles.backgroundOnly} pointerEvents="none">
                <LinearGradient
                    colors={['#0a0a0f', '#0d0d15', '#0a0a0f']}
                    style={styles.base}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 0, y: 1 }}
                />
                <View style={styles.glowContainer}>
                    <LinearGradient
                        colors={['transparent', 'rgba(99, 102, 241, 0.08)', 'transparent']}
                        style={[styles.glow, { top: '10%', left: '-20%' }]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                    />
                    <LinearGradient
                        colors={['transparent', 'rgba(168, 85, 247, 0.06)', 'transparent']}
                        style={[styles.glow, { bottom: '20%', right: '-30%' }]}
                        start={{ x: 1, y: 0 }}
                        end={{ x: 0, y: 1 }}
                    />
                </View>
                <Animated.View style={[styles.shimmer, { transform: [{ translateX }] }]}>
                    <LinearGradient
                        colors={['transparent', 'rgba(255,255,255,0.02)', 'transparent']}
                        style={styles.shimmerGradient}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                    />
                </Animated.View>
            </View>

            {/* Content on top */}
            <View style={styles.content}>
                {children}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    wrapper: {
        flex: 1,
        backgroundColor: '#0a0a0f',
    },
    backgroundOnly: {
        ...StyleSheet.absoluteFillObject,
        zIndex: -1,
    },
    content: {
        flex: 1,
        zIndex: 1,
    },
    base: {
        ...StyleSheet.absoluteFillObject,
    },
    glowContainer: {
        ...StyleSheet.absoluteFillObject,
        overflow: 'hidden',
    },
    glow: {
        position: 'absolute',
        width: width * 1.5,
        height: height * 0.6,
        borderRadius: 999,
    },
    shimmer: {
        ...StyleSheet.absoluteFillObject,
    },
    shimmerGradient: {
        width: width * 0.5,
        height: height * 2,
        transform: [{ rotate: '25deg' }],
    },
});
