import React, { createContext, useContext, useEffect, useState } from 'react';
import { auth, onAuthStateChanged, User, signInWithPopup, microsoftProvider, googleProvider, signOut, db, doc, getDoc, setDoc, serverTimestamp } from '../firebase';

interface UserProfile {
  uid: string;
  email: string;
  role: 'admin' | 'ta' | 'student';
  status?: 'pending' | 'approved';
  name?: string;
  studentId?: string;
  department?: string;
  groupCode?: string | null;
  selectedCourses?: string[];
  selectedGroups?: string[];
  assignedCourses?: string[]; // Legacy support
  createdAt: any;
}

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  login: (providerType?: 'google' | 'microsoft') => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  showAuthModal: boolean;
  setShowAuthModal: (show: boolean) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAuthModal, setShowAuthModal] = useState(false);

  const ADMIN_EMAILS = ['mahmoddawoud4@gmail.com', 'mhmodelmowafy940@gmail.com', 'mhmdelmowafy940@gmail.com', 'omarsherif4114@gmail.com'];

  const fetchProfile = async (currentUser: User) => {
    try {
      const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
      const isHardcodedAdmin = currentUser.email && ADMIN_EMAILS.includes(currentUser.email.toLowerCase());
      
      if (userDoc.exists()) {
        const data = userDoc.data() as UserProfile;
        // Don't force 'admin' role if they changed it, but keep them as super admins in App layer.
        setProfile(data);
        
        // Also check and update student record if it exists
        if (isHardcodedAdmin) {
          try {
            const studentRef = doc(db, 'students', `ADM-${currentUser.uid.slice(0, 5)}`.toUpperCase());
            const studentDoc = await getDoc(studentRef);
            if (studentDoc.exists()) {
              await setDoc(studentRef, { status: 'approved' }, { merge: true });
            }
          } catch (e) {
            // Non-critical
          }
        }
      } else {
        // Auto-create profile
        const newProfile: UserProfile = {
          uid: currentUser.uid,
          email: currentUser.email || '',
          role: isHardcodedAdmin ? 'admin' : 'student',
          name: currentUser.displayName || '',
          createdAt: serverTimestamp()
        };
        await setDoc(doc(db, 'users', currentUser.uid), newProfile);
        setProfile(newProfile);
      }
    } catch (error) {
      console.error("Error fetching profile:", error);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        await fetchProfile(currentUser);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const refreshProfile = async () => {
    if (user) {
      await fetchProfile(user);
    }
  };

  const login = async (providerType?: 'google' | 'microsoft') => {
    try {
      // If providerType is not a string (e.g. MouseEvent), default to google
      const type = typeof providerType === 'string' ? providerType : 'google';
      const provider = type === 'google' ? googleProvider : microsoftProvider;
      
      console.log(`[Auth] Attempting login with ${type}...`);
      await signInWithPopup(auth, provider);
    } catch (error: any) {
      console.error("Login failed", error);
      
      if (error.code === 'auth/popup-blocked') {
        alert("The login popup was blocked. Please allow popups for this site or open the app in a new tab.");
      } else if (error.code === 'auth/cancelled-popup-request' || error.code === 'auth/popup-closed-by-user') {
        // user closed the popup
      } else {
        alert(`Login error: ${error.message}\nPlease try again or open the site in a new tab.`);
      }
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout failed", error);
    }
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, login, logout, refreshProfile, showAuthModal, setShowAuthModal }}>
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
