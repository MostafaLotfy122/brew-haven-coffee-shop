// firebase-config.js
const firebaseConfig = {
    apiKey: "AIzaSyDtnV5RDPedaGeiQF6FJXl-W2meEPteGvQ",
    authDomain: "coffee-shop-18068.firebaseapp.com",
    projectId: "coffee-shop-18068",
    storageBucket: "coffee-shop-18068.firebasestorage.app",
    messagingSenderId: "583029132176",
    appId: "1:583029132176:web:9436469be7bac105070115"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const auth = firebase.auth();

console.log("✅ Firebase connected!");