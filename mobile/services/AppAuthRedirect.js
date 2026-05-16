// AppAuthRedirect.js (or inside App.js / root layout)
import { useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, firestore } from './firebase';
import { useRouter } from 'expo-router';

export default function AppAuthRedirect() {
  const router = useRouter();

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        // not logged in -> show auth screens
        router.replace('/');
        return;
      }
      try {
        const snap = await getDoc(doc(firestore, 'users', user.uid));
        if (snap.exists()) {
          const role = snap.data().role;
          if (role === 'admin') router.replace('/adminhomepage');
          else router.replace('/userhomepage');
        } else {
          // no user doc: fallback to signup flow
          router.replace('/(auth)');
        }
      } catch (err) {
        console.log('Auth redirect err', err);
        router.replace('/(auth)');
      }
    });
    return unsub;
  }, []);

  return null; // only run for side-effects
}
