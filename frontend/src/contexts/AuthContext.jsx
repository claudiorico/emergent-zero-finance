import { createContext, useContext, useEffect, useState } from 'react';
import { getFirebaseAuth } from '@/lib/firebase';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  GoogleAuthProvider,
  signInWithPopup
} from 'firebase/auth';
import { storage } from '@/lib/storage';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [storageReady, setStorageReady] = useState(false);
  const auth = getFirebaseAuth();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setLoading(false);
    });
    return unsubscribe;
  }, [auth]);

  const initStorage = async (password) => {
    await storage.init(password);
    setStorageReady(true);
  };

  const login = async (email, password) => {
    const result = await signInWithEmailAndPassword(auth, email, password);
    await initStorage(password);
    return result;
  };

  const register = async (email, password) => {
    const result = await createUserWithEmailAndPassword(auth, email, password);
    await initStorage(password);
    return result;
  };

  const loginWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    const result = await signInWithPopup(auth, provider);
    const password = prompt('Digite uma senha para criptografar seus dados localmente:');
    if (password) {
      await initStorage(password);
    }
    return result;
  };

  const logout = async () => {
    storage.clearKey();
    setStorageReady(false);
    await signOut(auth);
  };

  const value = {
    user,
    loading,
    storageReady,
    login,
    register,
    loginWithGoogle,
    logout,
    initStorage
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
