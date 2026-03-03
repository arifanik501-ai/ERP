const firebaseConfig = {
    apiKey: "AIzaSyBcjbR7Qu7M-RnHUtLJ9zeehILqQHYLw4E",
    authDomain: "whatsapp-c10ef.firebaseapp.com",
    databaseURL: "https://whatsapp-c10ef-default-rtdb.firebaseio.com",
    projectId: "whatsapp-c10ef",
    storageBucket: "whatsapp-c10ef.firebasestorage.app",
    messagingSenderId: "675053106773",
    appId: "1:675053106773:web:b7078468691a07ecfec6dc",
    measurementId: "G-89Z8WBJ3R0"
};

// Initialize Firebase using compat syntax (global namespace)
const app = firebase.initializeApp(firebaseConfig);
const database = firebase.database(app);

// Sync Manager
window.FirebaseSync = {
    pushData: function (data) {
        return new Promise((resolve, reject) => {
            const dbRef = database.ref('erp_production_data');
            const metadataRef = database.ref('erp_metadata');

            // Set the main data
            dbRef.set(data).then(() => {
                // Set metadata for quick checks
                return metadataRef.set({
                    lastUpdated: new Date().toISOString(),
                    recordCount: data.length
                });
            }).then(() => {
                console.log("Successfully synced data to Firebase Realtime Database.");
                resolve(true);
            }).catch((error) => {
                console.error("Firebase Sync Error:", error);
                reject(error);
            });
        });
    },

    listenForChanges: function () {
        const metadataRef = database.ref('erp_metadata');

        metadataRef.on('value', (snapshot) => {
            if (snapshot.exists()) {
                const meta = snapshot.val();
                let localUpdateStr = localStorage.getItem('erp_last_upload');

                // If Firebase has a newer update timestamp than what we generated locally
                if (!localUpdateStr || new Date(meta.lastUpdated) > new Date(localUpdateStr)) {
                    console.log("Newer data detected in Firebase! Fetching...");

                    const dataRef = database.ref('erp_production_data');
                    dataRef.once('value').then((dataSnapshot) => {
                        if (dataSnapshot.exists()) {
                            const newData = dataSnapshot.val();

                            localStorage.setItem('erp_production_data', JSON.stringify(newData));
                            localStorage.setItem('erp_last_upload', meta.lastUpdated);

                            window.dispatchEvent(new CustomEvent('firebase-data-updated'));
                        }
                    }).catch((err) => {
                        console.error("Error fetching updated data from Firebase:", err);
                    });
                }
            } else {
                console.log("No remote data found in Firebase yet.");
            }
        });
    }
};
