import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Screens
import { HomeScreen } from './src/screens/HomeScreen';
import { QueueStatusScreen } from './src/screens/QueueStatusScreen';
import { AdminScreen } from './src/screens/AdminScreen';
import { LoginScreen } from './src/screens/LoginScreen';
import { QRScanScreen } from './src/screens/QRScanScreen';
import { QueueService } from './src/services/queueService';

const Stack = createNativeStackNavigator();

export default function App() {
    const [initialRoute, setInitialRoute] = useState('Home');
    const [initialParams, setInitialParams] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const restoreState = async () => {
            try {
                const savedTicket = await AsyncStorage.getItem('active_ticket');
                if (savedTicket) {
                    const { queueId, ticketId } = JSON.parse(savedTicket);
                    setInitialRoute('QueueStatus');
                    setInitialParams({ queueId, ticketId });
                }
            } catch (e) {
                console.log("Failed to load state", e);
            } finally {
                setLoading(false);
            }
        };
        restoreState();
    }, []);

    if (loading) return null;

    return (
        <SafeAreaProvider>
            <NavigationContainer>
                <StatusBar style="light" />
                <Stack.Navigator
                    initialRouteName={initialRoute}
                    screenOptions={{
                        headerShown: false,
                        animation: 'fade',
                        contentStyle: { backgroundColor: '#050505' }
                    }}
                >
                    <Stack.Screen name="Home">
                        {(props) => (
                            <HomeScreen
                                {...props}
                                onJoinQueue={async (queueId, verificationData) => {
                                    try {
                                        const ticket = await QueueService.joinQueue(queueId, null, verificationData);
                                        await AsyncStorage.setItem('active_ticket', JSON.stringify({
                                            queueId,
                                            ticketId: ticket.id
                                        }));
                                        props.navigation.replace('QueueStatus', {
                                            queueId,
                                            ticketId: ticket.id
                                        });
                                    } catch (err) {
                                        alert(err.message);
                                    }
                                }}
                                onEnterAdmin={(queueId) => {
                                    props.navigation.navigate('Login', { queueId });
                                }}
                            />
                        )}
                    </Stack.Screen>

                    <Stack.Screen 
                        name="QueueStatus" 
                        component={QueueStatusScreen} 
                        initialParams={initialParams} 
                    />

                    {/* Standardize these to prevent prop passing errors */}
                    <Stack.Screen name="Admin" component={AdminScreen} />
                    <Stack.Screen name="Login" component={LoginScreen} />
                    <Stack.Screen name="QRScan" component={QRScanScreen} />

                </Stack.Navigator>
            </NavigationContainer>
        </SafeAreaProvider>
    );
}