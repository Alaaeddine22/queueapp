import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import {
    initializeAuth,
    getReactNativePersistence,
    getAuth,
    browserLocalPersistence,
    signInWithEmailAndPassword
} from 'firebase/auth';
import { Platform } from 'react-native';
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
    apiKey: "AIzaSyA2bbpaUQsxNW6wju8kUXlm5-47b0ROoaI",
    authDomain: "sequence-98dea.firebaseapp.com",
    projectId: "sequence-98dea",
    storageBucket: "sequence-98dea.firebasestorage.app",
    messagingSenderId: "235444696430",
    appId: "1:235444696430:web:5a80e03481e4161de7fd7f"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);

// Use different auth initialization based on platform
let auth;
if (Platform.OS === 'web') {
    // Web uses browser persistence
    auth = getAuth(app);
} else {
    // Native uses AsyncStorage persistence
    auth = initializeAuth(app, {
        persistence: getReactNativePersistence(ReactNativeAsyncStorage)
    });
}

export { auth, signInWithEmailAndPassword };
