import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    updateProfile,
    fetchSignInMethodsForEmail
} from 'firebase/auth';
import { auth } from './firebaseConfig';

export const registerUser = async (email, password, name) => {
    try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(userCredential.user, {
            displayName: name
        });
        return userCredential.user;
    } catch (error) {
        throw error;
    }
};

export const loginUser = async (email, password) => {
    try {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        return userCredential.user;
    } catch (error) {
        throw error;
    }
};

export const logoutUser = async () => {
    try {
        await signOut(auth);
    } catch (error) {
        throw error;
    }
};

export const observeAuthState = (callback) => {
    return onAuthStateChanged(auth, callback);
};

export const checkUserExists = async (email) => {
    try {
        const methods = await fetchSignInMethodsForEmail(auth, email);
        // fetchSignInMethodsForEmail returns an array of sign-in methods (e.g. ['password'])
        // if user exists. Empty array if not found (or error depending on config setting user enumeration protection).
        // Standard firebase behavior for email enumeration protection might return empty or dummy.
        // But for this use case we assume it works or we catch 'auth/user-not-found' if it throws.
        return methods && methods.length > 0;
    } catch (error) {
        console.error("Error checking user existence:", error);
        return false;
    }
};
