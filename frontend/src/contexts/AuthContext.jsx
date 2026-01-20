import { createContext, useContext, useEffect, useState } from 'react';
import { mockAuth } from '@/lib/mockAuth';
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

  useEffect(() => {
    const unsubscribe = mockAuth.onAuthStateChanged(async (authUser) => {
      setUser(authUser);
      setLoading(false);
      
      // Auto-init storage for existing user
      if (authUser) {
        try {
          await storage.init(authUser.uid);
          setStorageReady(true);
        } catch (error) {
          console.error('Error initializing storage:', error);
        }
      } else {
        setStorageReady(false);
      }
    });
    return unsubscribe;
  }, []);

  const initStorage = async (password) => {
    await storage.init(password);
    setStorageReady(true);
  };

  const login = async (email, password) => {
    const result = await mockAuth.signInWithEmailAndPassword(email, password);
    setUser(result.user);
    await initStorage(password);
    return result;
  };

  const register = async (email, password) => {
    const result = await mockAuth.createUserWithEmailAndPassword(email, password);
    setUser(result.user);
    await initStorage(password);
    return result;
  };

  const loginWithGoogle = async () => {
    const result = await mockAuth.signInWithPopup();
    setUser(result.user);
    const password = result.user.uid;
    await initStorage(password);
    return result;
  };

  const logout = async () => {
    storage.clearKey();
    setStorageReady(false);
    await mockAuth.signOut();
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
