import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

export const ChromeBorder = ({ children, style }) => {
    return (
        <View style={[styles.container, style]}>
            <LinearGradient
                colors={['#E0E0E0', '#333333', '#111111']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.border}
            >
                <View style={styles.innerContent}>{children}</View>
            </LinearGradient>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        padding: 1,
        borderRadius: 20,
        overflow: 'hidden',
    },
    border: {
        flex: 1,
        borderRadius: 20,
        padding: 1,
    },
    innerContent: {
        flex: 1,
        backgroundColor: '#000',
        borderRadius: 19,
        overflow: 'hidden',
    },
});
