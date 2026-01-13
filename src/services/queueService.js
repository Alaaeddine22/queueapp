import {
    collection,
    doc,
    runTransaction,
    serverTimestamp,
    onSnapshot,
    addDoc,
    updateDoc,
    query,
    where,
    getDocs,
    Timestamp,
    getDoc
} from 'firebase/firestore';
import * as Location from 'expo-location';
import { db } from './firebase';
import { getDistanceFromLatLonInKm } from '../utils/geoUtils';

const QUEUES_COLLECTION = 'queues';
const TICKETS_COLLECTION = 'tickets';

// --- ROBUST LOCATION HELPER ---
// Solves the "freezing" issue by timing out after 5 seconds and using last known location
const getLocationWithTimeout = async () => {
    try {
        // 1. Request Permissions
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
            throw new Error('Permission to access location was denied');
        }

        // 2. Check if Services are Enabled
        const enabled = await Location.hasServicesEnabledAsync();
        if (!enabled) {
            throw new Error('Please enable Location Services on your phone');
        }

        // 3. Race: Get Position vs 5s Timeout
        const positionPromise = Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced, // Balanced is faster/more reliable than High
        });

        const timeoutPromise = new Promise((_, reject) =>
            setTimeout(() => reject(new Error('TIMEOUT')), 5000)
        );

        const location = await Promise.race([positionPromise, timeoutPromise]);
        return location;

    } catch (error) {
        if (error.message === 'TIMEOUT') {
            console.warn("GPS timed out, falling back to last known position...");
            const lastKnown = await Location.getLastKnownPositionAsync();
            if (lastKnown) return lastKnown;
        }
        console.warn("Location fetch failed:", error.message);
        return null; // Return null so joinQueue handles it gracefully
    }
};

export const QueueService = {
    // ------------------------------------------------------------------
    // CREATE QUEUE
    // ------------------------------------------------------------------
    createQueue: async (name, latitude, longitude, type = 'general') => {
        try {
            // Racing a timeout to prevent hanging if offline
            const timeout = new Promise((_, reject) => setTimeout(() => reject('Timeout'), 3000));

            const createOp = addDoc(collection(db, QUEUES_COLLECTION), {
                name,
                latitude: latitude || 0,
                longitude: longitude || 0,
                type,
                secureCode: '',
                currentNumber: 0,
                lastIssuedNumber: 0,
                createdAt: serverTimestamp()
            });

            const ref = await Promise.race([createOp, timeout]);
            return ref.id;
        } catch (e) {
            console.warn("Queue Creation Failed/Timed out", e);
            throw new Error("Could not create queue. Check connection.");
        }
    },

    // ------------------------------------------------------------------
    // JOIN QUEUE (Fixed Freezing Issue)
    // ------------------------------------------------------------------
    joinQueue: async (queueId, userId, { latitude, longitude, scannedCode, pushToken } = {}) => {
        try {
            // 1. Auto-fetch location if not provided
            let userLat = latitude;
            let userLng = longitude;

            if (!userLat || !userLng) {
                const loc = await getLocationWithTimeout();
                if (loc && loc.coords) {
                    userLat = loc.coords.latitude;
                    userLng = loc.coords.longitude;
                } else {
                    // Decide behavior: Throw error OR allow join with warning?
                    // Currently allowing but logging warning.
                    console.warn("Joining without location data.");
                }
            }

            const queueRef = doc(db, QUEUES_COLLECTION, queueId);

            // 2. Run Transaction
            const ticketId = await runTransaction(db, async (transaction) => {
                const queueDoc = await transaction.get(queueRef);
                if (!queueDoc.exists()) throw new Error("Queue does not exist");

                const qData = queueDoc.data();

                // Check 1: Geo-Location Distance
                // Only check if both queue and user have valid coordinates
                if (qData.latitude && qData.longitude && userLat && userLng) {
                    const dist = getDistanceFromLatLonInKm(qData.latitude, qData.longitude, userLat, userLng);
                    if (dist > 0.5) { // 500 meters allowed radius
                        // You can uncomment the line below to strictly enforce distance
                        // throw new Error(`You are too far away (${dist.toFixed(2)}km).`);
                        console.log(`User is ${dist.toFixed(2)}km away. Allowed for testing.`);
                    }
                }

                // Check 2: Secure QR Code
                if (qData.secureCode && scannedCode !== qData.secureCode) {
                    throw new Error("Invalid or Expired QR Code.");
                }

                // Generate Ticket
                const newTicketNumber = (qData.lastIssuedNumber || 0) + 1;
                const newTicketId = `${queueId}_${newTicketNumber}`;
                const ticketRef = doc(db, TICKETS_COLLECTION, newTicketId);

                // Update Queue & Create Ticket
                transaction.update(queueRef, { lastIssuedNumber: newTicketNumber });
                transaction.set(ticketRef, {
                    id: newTicketId,
                    queueId,
                    number: newTicketNumber,
                    status: 'waiting',
                    createdAt: serverTimestamp(),
                    userId: userId || 'anon',
                    pushToken: pushToken || null,
                    location: { lat: userLat || 0, lng: userLng || 0 }
                });

                return newTicketId;
            });

            const newNumber = parseInt(ticketId.split('_')[1]);

            return {
                id: ticketId,
                queueId,
                number: newNumber,
                status: 'waiting',
                createdAt: Timestamp.now()
            };

        } catch (e) {
            console.error("Join Queue Error:", e);
            throw e;
        }
    },

    // ------------------------------------------------------------------
    // OPERATOR ACTIONS
    // ------------------------------------------------------------------
    nextCustomer: async (queueId) => {
        try {
            const queueRef = doc(db, QUEUES_COLLECTION, queueId);
            return await runTransaction(db, async (transaction) => {
                const queueDoc = await transaction.get(queueRef);
                if (!queueDoc.exists()) throw new Error("Queue not found");

                const data = queueDoc.data();
                const nextNumber = data.currentNumber + 1;

                if (nextNumber > data.lastIssuedNumber) return null; // Queue empty

                transaction.update(queueRef, { currentNumber: nextNumber });

                // Update Ticket Status to 'served'
                const ticketId = `${queueId}_${nextNumber}`;
                const ticketRef = doc(db, TICKETS_COLLECTION, ticketId);
                // Note: We use update, but safely check existence in real apps. 
                // Firestore update fails if doc doesn't exist, but transaction protects us.
                transaction.update(ticketRef, { status: 'served' });

                return nextNumber;
            });
        } catch (e) {
            console.warn("Next Customer Error", e);
            return null;
        }
    },

    // ------------------------------------------------------------------
    // SUBSCRIPTIONS (Real-time)
    // ------------------------------------------------------------------
    subscribeToQueue: (queueId, onUpdate) => {
        return onSnapshot(doc(db, QUEUES_COLLECTION, queueId), (snapshot) => {
            if (snapshot.exists()) {
                onUpdate({ id: snapshot.id, ...snapshot.data() });
            } else {
                onUpdate(null);
            }
        });
    },

    subscribeToAllQueues: (onUpdate) => {
        return onSnapshot(collection(db, QUEUES_COLLECTION), (snapshot) => {
            const queues = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            onUpdate(queues);
        });
    },

    subscribeToTicket: (ticketId, onUpdate) => {
        return onSnapshot(doc(db, TICKETS_COLLECTION, ticketId), (snapshot) => {
            if (snapshot.exists()) {
                onUpdate({ id: snapshot.id, ...snapshot.data() });
            }
        });
    },

    // ------------------------------------------------------------------
    // USER ACTIONS
    // ------------------------------------------------------------------
    snoozeTicket: async (ticketId, minutes = 5) => {
        const ref = doc(db, TICKETS_COLLECTION, ticketId);
        await updateDoc(ref, {
            status: 'snoozed',
            snoozeUntil: Timestamp.fromMillis(Date.now() + minutes * 60000)
        });
    },

    leaveQueue: async (ticketId) => {
        const ref = doc(db, TICKETS_COLLECTION, ticketId);
        await updateDoc(ref, { status: 'cancelled' });
    },

    getQueueStats: async (queueId) => {
        // Placeholder mock stats - Implement real logic if needed
        return {
            avgWait: 15,
            abandonment: 5,
            throughput: 42
        };
    },

    // ------------------------------------------------------------------
    // ADMIN ACTIONS
    // ------------------------------------------------------------------
    resetQueue: async (queueId) => {
        try {
            const queueRef = doc(db, QUEUES_COLLECTION, queueId);
            await updateDoc(queueRef, {
                currentNumber: 0,
                lastIssuedNumber: 0
            });
            return true;
        } catch (e) {
            console.warn("Reset Queue Error:", e);
            throw new Error("Could not reset queue.");
        }
    },

    pauseQueue: async (queueId, isPaused) => {
        try {
            const queueRef = doc(db, QUEUES_COLLECTION, queueId);
            await updateDoc(queueRef, {
                isPaused: isPaused
            });
            return true;
        } catch (e) {
            console.warn("Pause Queue Error:", e);
            throw new Error("Could not pause queue.");
        }
    }
};