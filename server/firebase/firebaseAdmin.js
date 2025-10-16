import admin from "firebase-admin";
import { readFileSync } from "fs";

const serviceAccount = JSON.parse(
  readFileSync("./firebaseServiceAccountKey.json", "utf8")
);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  projectId: "statnerds-da823",
});

db.settings({ ignoreUndefinedProperties: true });

export const db = admin.firestore();
