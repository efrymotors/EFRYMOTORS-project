// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// PASTE YOUR FIREBASE CONFIGURATION HERE
const firebaseConfig = {
    apiKey: "AIzaSyDN35gome0n17ViTgJu_2rzT9g0FLm7dew",
    authDomain: "motorepuestosapp-52409.firebaseapp.com",
    databaseURL: "https://motorepuestosapp-52409-default-rtdb.firebaseio.com",
    projectId: "motorepuestosapp-52409",
    storageBucket: "motorepuestosapp-52409.firebasestorage.app",
    messagingSenderId: "61762404642",
    appId: "1:61762404642:web:ca765fee746a2c50e7257b"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
