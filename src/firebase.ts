import { initializeApp } from 'firebase/app';
import { GoogleAuthProvider, getAuth, signInWithPopup, signOut } from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let connectionTested = false;
export async function testConnection(): Promise<void> {
  if (connectionTested) return;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export async function signInWithGoogleFirebase() {
  const result = await signInWithPopup(auth, googleProvider);
  const fbUser = result.user;
  const idToken = await fbUser.getIdToken();

  if (fbUser.emailVerified) {
    const publicPath = `users/${fbUser.uid}/public/profile`;
    const privatePath = `users/${fbUser.uid}/private/info`;
    const safeName = (fbUser.displayName || fbUser.email?.split('@')[0] || 'Thành viên').slice(0, 100);
    const safeNameFinal = safeName.length >= 2 ? safeName : `${safeName} User`;

    try {
      const publicRef = doc(db, 'users', fbUser.uid, 'public', 'profile');
      const existingSnap = await getDoc(publicRef);
      if (!existingSnap.exists()) {
        await setDoc(publicRef, {
          uid: fbUser.uid,
          name: safeNameFinal,
          avatar: (fbUser.photoURL || '').slice(0, 500),
          city: '',
          bio: 'Thành viên xác thực qua Google',
          ratingAvg: 0,
          ratingCount: 0,
          isLocked: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(
          publicRef,
          {
            name: safeNameFinal,
            avatar: (fbUser.photoURL || existingSnap.data().avatar || '').slice(0, 500),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      }

      const privateRef = doc(db, 'users', fbUser.uid, 'private', 'info');
      await setDoc(
        privateRef,
        {
          uid: fbUser.uid,
          email: (fbUser.email || '').slice(0, 180),
          phone: '',
          address: '',
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `${publicPath} | ${privatePath}`);
    }
  }

  return { user: fbUser, idToken };
}

export async function signOutFirebase() {
  if (auth.currentUser) {
    await signOut(auth);
  }
}

export async function mirrorItemToFirestore(item: {
  _id: string;
  title: string;
  description: string;
  category: string;
  pricePerDay: number;
  depositAmount: number;
  location: string;
  images?: string[];
  status?: string;
}) {
  const current = auth.currentUser;
  if (!current || !current.emailVerified || !item?._id) return;
  const itemPath = `items/${item._id}`;
  try {
    const ref = doc(db, 'items', item._id);
    const existing = await getDoc(ref);
    const ownerName = (current.displayName || 'Thành viên').slice(0, 100);
    const images =
      Array.isArray(item.images) && item.images.length > 0
        ? item.images.slice(0, 6).map((img) => String(img).slice(0, 500))
        : ['/uploads/seed/camera.jpg'];

    if (!existing.exists()) {
      await setDoc(ref, {
        ownerId: current.uid,
        ownerName: ownerName.length >= 2 ? ownerName : 'Thành viên',
        title: String(item.title || '').slice(0, 160),
        description: String(item.description || '').slice(0, 3000),
        category: item.category || 'other',
        pricePerDay: Math.max(10000, Number(item.pricePerDay) || 10000),
        depositAmount: Math.max(0, Number(item.depositAmount) || 0),
        location: String(item.location || '').slice(0, 150),
        images,
        status: item.status === 'draft' ? 'draft' : 'pending',
        adminNote: '',
        ratingAvg: 0,
        ratingCount: 0,
        rentCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(
        ref,
        {
          title: String(item.title || '').slice(0, 160),
          description: String(item.description || '').slice(0, 3000),
          category: item.category || 'other',
          pricePerDay: Math.max(10000, Number(item.pricePerDay) || 10000),
          depositAmount: Math.max(0, Number(item.depositAmount) || 0),
          location: String(item.location || '').slice(0, 150),
          images,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, itemPath);
  }
}

export async function mirrorChatMessageToFirestore(bookingId: string, text: string) {
  const current = auth.currentUser;
  if (!current || !current.emailVerified || !bookingId || !text.trim()) return;
  const colPath = `bookings/${bookingId}/messages`;
  try {
    const bookingSnap = await getDoc(doc(db, 'bookings', bookingId));
    if (!bookingSnap.exists()) return;
    await addDoc(collection(db, 'bookings', bookingId, 'messages'), {
      bookingId,
      senderId: current.uid,
      senderName: (current.displayName || 'Thành viên').slice(0, 100),
      text: text.trim().slice(0, 1500),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, colPath);
  }
}
