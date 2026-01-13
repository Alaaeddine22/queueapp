import React, { useEffect, useRef } from 'react';
import { StyleSheet, View, Text, Animated } from 'react-native';

export const BigNumber = ({
    value,
    label,
    size = 64,
    color = '#FFFFFF'
}) => {
    const scaleAnim = useRef(new Animated.Value(0.8)).current;
    const opacityAnim = useRef(new Animated.Value(0)).current;
    const translateYAnim = useRef(new Animated.Value(10)).current;

    useEffect(() => {
        // Reset animations
        scaleAnim.setValue(0.8);
        opacityAnim.setValue(0);
        translateYAnim.setValue(10);

        // Animate in
        Animated.parallel([
            Animated.timing(scaleAnim, {
                toValue: 1,
                duration: 500,
                useNativeDriver: true,
            }),
            Animated.timing(opacityAnim, {
                toValue: 1,
                duration: 500,
                useNativeDriver: true,
            }),
            Animated.timing(translateYAnim, {
                toValue: 0,
                duration: 500,
                useNativeDriver: true,
            }),
        ]).start();
    }, [value]);

    return (
        <View style={styles.container}>
            <Animated.View
                style={[
                    styles.numberContainer,
                    {
                        opacity: opacityAnim,
                        transform: [
                            { scale: scaleAnim },
                            { translateY: translateYAnim }
                        ]
                    }
                ]}
            >
                <Text style={[styles.number, { fontSize: size, color }]}>
                    {value}
                </Text>
            </Animated.View>

            {label && (
                <Text style={styles.label}>
                    {label.toUpperCase()}
                </Text>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 120,
    },
    numberContainer: {
        position: 'absolute',
        alignItems: 'center',
        justifyContent: 'center',
    },
    number: {
        fontWeight: '300',
        fontVariant: ['tabular-nums'],
        letterSpacing: -2,
        textShadowColor: 'rgba(255, 255, 255, 0.4)',
        textShadowOffset: { width: 0, height: 0 },
        textShadowRadius: 15,
    },
    label: {
        color: '#E0E0E0',
        fontSize: 12,
        letterSpacing: 3,
        marginTop: 80,
        opacity: 0.8,
    },
});
