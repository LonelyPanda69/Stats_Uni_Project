/**
 * Firebase bootstrap.
 * This section I made loads the configuration and initiliases the Firebase app once
 * where it exports 'auth' for the rest of the apps to use.
 */

import { initializeApp } from "firebase/app";
import {
  getAuth,
  browserLocalPersistence,
  setPersistence,
} from "firebase/auth";
import { getFirestore } from 'firebase/firestore';

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyDRFkHQaVYisIyt9kOWWwdIkB160nVEt2Q",
  authDomain: "statnerds-da823.firebaseapp.com",
  projectId: "statnerds-da823",
  storageBucket: "statnerds-da823.firebasestorage.app",
  messagingSenderId: "574306003659",
  appId: "1:574306003659:web:c09ba52b5e8ef52cc0494e",
  measurementId: "G-Z8L4NEBCCF",
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
setPersistence(auth, browserLocalPersistence);
export const db = getFirestore(app);
