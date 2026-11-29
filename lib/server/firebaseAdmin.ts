import "server-only";
import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

let adminDb: Firestore | null = null;

/** 서버 전용 Firestore. Admin SDK는 보안 규칙을 우회하므로 Route Handler에서만 쓴다 */
export function getAdminDb(): Firestore {
  if (adminDb) return adminDb;

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  // Vercel 환경변수에 넣으면 줄바꿈이 \n 문자열로 들어오므로 복원
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error("Firebase Admin 환경변수(FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY)가 없습니다.");
  }

  const app: App = getApps()[0] ?? initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });
  adminDb = getFirestore(app);
  return adminDb;
}
