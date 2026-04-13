import React, { createContext, useContext, useState, useEffect } from 'react';
import { auth } from '../firebase';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  sendPasswordResetEmail, 
  signOut,
  GoogleAuthProvider,
  signInWithPopup
} from 'firebase/auth';

interface AuthContextType {
  user: any | null;
  loading: boolean;
  loginWithGoogle: () => void;
  loginWithEmail: (email: string, pass: string, requestedRole?: string) => Promise<boolean>;
  registerWithEmail: (userData: { name: string, email: string, pass: string, role: string, specialty?: string, licenseNumber?: string, phone?: string }) => Promise<boolean>;
  verifyOTP: (email: string, otp: string) => Promise<boolean>;
  forgotPassword: (email: string) => Promise<boolean>;
  resetPassword: (email: string, otp: string, newPassword: string) => Promise<boolean>;
  deleteAccount: (email: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<any>(() => {
    const saved = localStorage.getItem('MEDIGO_auth');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
        localStorage.setItem('MEDIGO_auth', JSON.stringify(user));
    } else {
        localStorage.removeItem('MEDIGO_auth');
    }
  }, [user]);

  const loginWithGoogle = async () => {
    setLoading(true);
    try {
        const provider = new GoogleAuthProvider();
        const result = await signInWithPopup(auth, provider);
        
        // Fetch real role from clinical backend
        const resp = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: result.user.email, isGoogle: true, uid: result.user.uid })
        });
        const data = await resp.json();
        
        if (data.success) {
            setUser({ ...data.user, photoURL: result.user.photoURL });
        } else if (data.status === 403 || data.error?.includes('Suspended')) {
            alert('Your Clinical Identity is suspended by MediGo Admin.');
            setUser(null);
            await signOut(auth);
        } else {
            // Not registered yet, create default patient
            const regResp = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/register`, {
                 method: 'POST',
                 headers: { 'Content-Type': 'application/json' },
                 body: JSON.stringify({ name: result.user.displayName, email: result.user.email, password: 'GOOGLE_AUTH', role: 'patient', uid: result.user.uid })
            });
            const regData = await regResp.json();
            if (regData.success) setUser({ ...regData.user, photoURL: result.user.photoURL });
        }
        setLoading(false);
    } catch (e) {
        console.error(e);
        setLoading(false);
    }
  };

  const loginWithEmail = async (email: string, pass: string, requestedRole?: string) => {
    setLoading(true);
    try {
        // Try MediGo Clinical Gateway First (Unified Auth)
        const resp = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password: pass, requestedRole })
        });
        const data = await resp.json();
        
        if (data.success) {
            setUser(data.user);
            setLoading(false);
            return true;
        }

        // Fallback to Firebase for legacy patient accounts if needed
        try {
            const cred = await signInWithEmailAndPassword(auth, email, pass);
            const fbResp = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password: pass, uid: cred.user.uid })
            });
            const fbData = await fbResp.json();
            if (fbData.success) {
                setUser(fbData.user);
                setLoading(false);
                return true;
            }
        } catch (fbErr) {
            console.warn('Clinical Auth & Firebase both failed.');
        }

        setLoading(false);
        alert(data.error || 'Clinical Identity Verification Failed');
        return false;
    } catch (e: any) {
        setLoading(false);
        alert('MediGo Protocol Error: ' + e.message);
        return false;
    }
  };

  const registerWithEmail = async (userData: { name: string, email: string, pass: string, role: string, specialty?: string, licenseNumber?: string, phone?: string }) => {
    try {
        setLoading(true);
        const cred = await createUserWithEmailAndPassword(auth, userData.email, userData.pass);
        const resp = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...userData, password: userData.pass, uid: cred.user.uid })
        });
        const data = await resp.json();
        setLoading(false);
        if (data.success) {
            setUser(data.user);
            return true;
        }
        return false;
    } catch (e: any) {
        setLoading(false);
        alert(e.message);
        return false;
    }
  };

  const verifyOTP = async (email: string, otp: string) => {
    try {
        const resp = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/verify-otp`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, otp })
        });
        const data = await resp.json();
        return data.success;
    } catch (e) {
        console.error(e);
        return false;
    }
  };

  const forgotPassword = async (email: string) => {
      try {
          setLoading(true);
          await sendPasswordResetEmail(auth, email);
          setLoading(false);
          alert('MediGo Recovery: Password reset link sent to your email.');
          return true;
      } catch (e: any) { 
          setLoading(false);
          alert(e.message);
          return false; 
      }
  };

  const resetPassword = async (email: string, otp: string, newPassword: string) => {
      try {
          const resp = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/reset-password`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ email, otp, newPassword })
          });
          const data = await resp.json();
          if (!data.success) alert(data.error);
          return data.success;
      } catch { return false; }
  };

  const deleteAccount = async (email: string) => {
      const confirmText = prompt(`CLINICAL ID DELETION\n\nPermanently delete medical profile and history? Type "PURGE" to confirm destruction of ${email}:`);
      if (confirmText !== "PURGE") {
          alert('Deletion sequence aborted.');
          return;
      }
      try {
          await fetch(`${import.meta.env.VITE_API_URL}/api/auth/delete`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ email })
          });
          logout();
          alert('Identity purged from MediGo Hub.');
      } catch {
          alert('Failed to connect to Clinical Gateway.');
      }
  };

  const logout = async () => {
    await signOut(auth);
    setUser(null);
    localStorage.removeItem('MEDIGO_auth');
    localStorage.removeItem('active_visit');
  };

  return (
    <AuthContext.Provider value={{ user, loading, loginWithGoogle, loginWithEmail, registerWithEmail, verifyOTP, forgotPassword, resetPassword, deleteAccount, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
