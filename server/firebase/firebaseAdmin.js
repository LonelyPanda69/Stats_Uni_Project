import admin from "firebase-admin";
import { readFileSync } from "fs";

const serviceAccount = JSON.parse(
  readFileSync("./firebaseServiceAccountKey.json", "utf8")
);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  projectId: "statnerds-da823",
});

const db = admin.firestore();

db.settings({ ignoreUndefinedProperties: true });

export { db };
