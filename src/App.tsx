/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Plus, LogIn, UserPlus } from 'lucide-react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import StudentCard from './components/StudentCard';
import FooterMeta from './components/FooterMeta';
import MobileNav from './components/MobileNav';
import StudentModal from './components/StudentModal';
import { AuthProvider, useAuth } from './components/AuthProvider';
import { db, collection, onSnapshot, OperationType, handleFirestoreError, doc, getDoc, setDoc, updateDoc, deleteDoc, addDoc, serverTimestamp, query, orderBy, limit, where, getDocs, Timestamp } from './firebase';
import { Activity, ShieldCheck, History, Search, Trash2, X, Eye, User as UserIconIcon, ShieldAlert, Megaphone, Bell, Info, AlertTriangle, CheckCircle, Sparkles, Archive } from 'lucide-react';
import { Toaster, toast } from 'sonner';
import { motion, AnimatePresence } from 'motion/react';
import RegisterModal from './components/RegisterModal';
import AuthModal from './components/AuthModal';
import ParticleBackground from './components/ParticleBackground';
import SecurityGuard from './components/SecurityGuard';
import Markdown from 'react-markdown';
import GroupSubjectManager from './components/GroupSubjectManager';
import TAModal from './components/TAModal';

const ADMIN_EMAILS = ['mahmoddawoud4@gmail.com', 'mhmodelmowafy940@gmail.com', 'mhmdelmowafy940@gmail.com', 'omarsherif4114@gmail.com'];

const INITIAL_STUDENTS = [
  { name: 'Mahmoud Dawood', id: '692501397' },
];

function Dashboard() {
  const { user, profile, login, logout, loading, refreshProfile, showAuthModal, setShowAuthModal } = useAuth();
  const [selectedStudent, setSelectedStudent] = useState<{ name: string; id: string } | null>(null);
  const [students, setStudents] = useState<{ name: string; id: string; email?: string; status?: string; groupCode?: string; createdAt?: any }[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [showLogs, setShowLogs] = useState(false);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [showUserManagement, setShowUserManagement] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [showPendingOnly, setShowPendingOnly] = useState(false);
  const [activeTab, setActiveTab] = useState('students');
  const [selectedTA, setSelectedTA] = useState<any>(null);
  const [taList, setTaList] = useState<any[]>([]);
  const [groups, setGroups] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);

  useEffect(() => {
    const unsubG = onSnapshot(query(collection(db, 'groups')), (snap) => setGroups(snap.docs.map(skip => ({ id: skip.id, ...skip.data() }))), (err) => console.log(err));
    const unsubS = onSnapshot(query(collection(db, 'subjects')), (snap) => setSubjects(snap.docs.map(skip => ({ id: skip.id, ...skip.data() }))), (err) => console.log(err));

    let unsubscribe = () => {};
    // Sync TAs list for admin view
    if (profile?.role === 'admin') {
      const q = query(collection(db, 'users'), where('role', '==', 'ta'));
      unsubscribe = onSnapshot(q, (snapshot) => {
        setTaList(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      }, (error) => {
        if (!error.message.includes('permission')) {
          handleFirestoreError(error, OperationType.LIST, 'users/ta');
        }
      });
    }
    return () => { unsubscribe(); unsubG(); unsubS(); };
  }, [profile?.role]);

  useEffect(() => {
    // Automatically switch to 'me' tab if user is a student or TA
    if ((profile?.role === 'student' || profile?.role === 'ta') && activeTab === 'students') {
      setActiveTab('me');
    }
    
    // Switch to 'me' tab if user comes from email link (?tab=me)
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('tab') === 'me') {
      setActiveTab('me');
    }
  }, [profile?.role, activeTab]);
  const [bannedUsers, setBannedUsers] = useState<string[]>([]);
  const [banInput, setBanInput] = useState('');
  const [lookupEmail, setLookupEmail] = useState('');
  const [lookupResult, setLookupResult] = useState<any>(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [visits, setVisits] = useState<any[]>([]);
  const [manualDeleteId, setManualDeleteId] = useState('');
  const [bulletins, setBulletins] = useState<any[]>([]);
  const [newBulletin, setNewBulletin] = useState({ 
    title: '', 
    content: '', 
    type: 'info',
    targetEmail: '',
    expiresInHours: '24' // Default 24 hours
  });
  const [isPostingBulletin, setIsPostingBulletin] = useState(false);

  const isAdmin = profile?.role === 'admin';
  const isTA = profile?.role === 'ta';
  const isPending = profile?.status === 'pending';

  useEffect(() => {
    if (isAdmin) {
      const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'));
      const unsubscribe = onSnapshot(q, (snapshot) => {
        setAllUsers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      }, (error) => {
        handleFirestoreError(error, OperationType.LIST, 'users');
      });
      return () => unsubscribe();
    }
  }, [isAdmin]);

  const COURSES = [
    'Programming 2',
    'Math 2',
    'OR (Operations Research)',
    'Logic',
    'Ethical',
    'Report',
    'Probability'
  ];

  const approveUser = async (u: any) => {
    try {
      // If it's a student, approve their student record too
      if (u.role === 'student' && u.fullStudentId) {
        try {
          await updateDoc(doc(db, 'students', u.fullStudentId), {
            status: 'approved',
            updatedAt: serverTimestamp()
          });
        } catch (e) {
          console.warn("Could not find/update linked student doc", e);
        }
      }

      await updateDoc(doc(db, 'users', u.id), { 
        status: 'approved',
        updatedAt: serverTimestamp() 
      });
      toast.success("User account approved successfully");
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${u.id}`);
      toast.error("Failed to approve user");
    }
  };

  const updateUserRole = async (uid: string, newRole: string) => {
    try {
      await updateDoc(doc(db, 'users', uid), { role: newRole });
      toast.success(`User role updated to ${newRole}`);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
      toast.error("Failed to update role");
    }
  };

  const updateTAAssignments = async (uid: string, assignedCourses: string[]) => {
    try {
      await updateDoc(doc(db, 'users', uid), { assignedCourses });
      toast.success("TA assignments updated");
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
      toast.error("Failed to update assignments");
    }
  };

  // Seed logic: If the database is empty, add the initial students once
  useEffect(() => {
    const checkAndSeed = async () => {
      if (isAdmin && !loading) {
        try {
          const studentsSnap = await getDocs(collection(db, 'students'));
          // Only seed if the collection is completely empty
          if (studentsSnap.empty) {
            console.log("Seeding initial students...");
            for (const s of INITIAL_STUDENTS) {
              await setDoc(doc(db, 'students', s.id), {
                name: s.name,
                studentId: s.id,
                status: 'approved',
                createdAt: serverTimestamp(),
                subjects: {},
                content: ''
              });
            }
            toast.success("Initial student records synchronized.");
          }
        } catch (error) {
          console.error("Seed failed:", error);
        }
      }
    };
    checkAndSeed();
  }, [isAdmin, loading]);

  useEffect(() => {
    document.title = "ECU Tracker | Academic Monitoring System";
    
    // Log visit
    const logVisit = async () => {
      try {
        await addDoc(collection(db, 'visits'), {
          timestamp: serverTimestamp(),
          userAgent: navigator.userAgent,
          language: navigator.language,
          referrer: document.referrer,
          path: window.location.pathname,
          email: user?.email || 'anonymous',
          uid: user?.uid || 'anonymous'
        });
      } catch (e) {
        // Silent fail for visit logging to not disturb user
      }
    };
    logVisit();
  }, [user]);

  useEffect(() => {
    if (user) {
      const q = query(collection(db, 'students'), where('uid', '==', user.uid));
      const unsubscribe = onSnapshot(q, (snapshot) => {
        if (!snapshot.empty) {
          const studentData = snapshot.docs[0].data();
          if (studentData.status === 'approved') {
            const hasSeenNotify = localStorage.getItem(`approved_notify_${user.uid}`);
            if (!hasSeenNotify) {
              toast.success(`Welcome back ${studentData.name}! Your account has been approved.`, {
                duration: 10000,
                icon: <ShieldCheck className="text-primary" />
              });
              localStorage.setItem(`approved_notify_${user.uid}`, 'true');
            }
          }
        }
      }, (error) => {
        handleFirestoreError(error, OperationType.LIST, `students/uid/${user.uid}`);
      });
      return () => unsubscribe();
    }
  }, [user]);

  useEffect(() => {
    // Sync students from Firestore with role-based filtering
    let q = query(collection(db, 'students'));
    
    if (isTA && profile?.selectedGroups && profile.selectedGroups.length > 0) {
      // Limit to matching groups
      q = query(collection(db, 'students'), where('groupCode', 'in', profile.selectedGroups));
    } else if (isTA) {
      // TA with no groups selected shouldn't see anything
      setStudents([]);
      return;
    } else if (!isAdmin && !isTA && user) {
      // A Student user should only fetch their own document
      q = query(collection(db, 'students'), where('uid', '==', user.uid));
    } else if (!isAdmin && !isTA && !user) {
      // Unauthenticated users see nothing
      setStudents([]);
      return;
    }

    const unsubscribe = onSnapshot(q, (snapshot) => {
      let firestoreStudents = snapshot.docs.map(doc => ({
        ...doc.data(),
        id: doc.id,
        name: doc.data().name,
        email: doc.data().email,
        createdAt: doc.data().createdAt,
        elective: doc.data().elective,
        groupCode: doc.data().groupCode,
        status: doc.data().status
      }));
      
      // Sort: Mahmoud Dawood first, then by registration time (oldest first as requested)
      firestoreStudents.sort((a, b) => {
        if (a.name === 'Mahmoud Dawood') return -1;
        if (b.name === 'Mahmoud Dawood') return 1;
        
        const timeA = a.createdAt?.seconds || 0;
        const timeB = b.createdAt?.seconds || 0;
        return timeA - timeB;
      });

      setStudents(firestoreStudents);
    }, (error) => {
      // Permission errors are expected if rules are not yet updated
      if (!error.message.includes('insufficient permissions')) {
        handleFirestoreError(error, OperationType.LIST, 'students');
      }
    });

    return unsubscribe;
  }, [isAdmin, isTA, profile?.selectedGroups, user]);

  useEffect(() => {
    if (isAdmin) {
      const qLogs = query(collection(db, 'logs'), orderBy('timestamp', 'desc'), limit(20));
      const unsubscribe = onSnapshot(qLogs, (snapshot) => {
        setLogs(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      }, (error) => {
        handleFirestoreError(error, OperationType.LIST, 'logs');
      });

      const banUnsubscribe = onSnapshot(collection(db, 'banned_users'), (snapshot) => {
        setBannedUsers(snapshot.docs.map(doc => doc.id));
      }, (error) => {
        handleFirestoreError(error, OperationType.LIST, 'banned_users');
      });

      const visitsQuery = query(collection(db, 'visits'), orderBy('timestamp', 'desc'), limit(50));
      const visitsUnsubscribe = onSnapshot(visitsQuery, (snapshot) => {
        setVisits(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      }, (error) => {
        handleFirestoreError(error, OperationType.LIST, 'visits');
      });

      return () => {
        unsubscribe();
        banUnsubscribe();
        visitsUnsubscribe();
      };
    }
  }, [isAdmin]);

  // Global Bulletins Listener
  useEffect(() => {
    console.log("Starting Bulletins Listener...");
    const q = query(collection(db, 'bulletins'), limit(20));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetched = snapshot.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data(),
        isPending: doc.metadata.hasPendingWrites
      }));
      
      // Strict memory sort: Pending on top, then newest first
      fetched.sort((a: any, b: any) => {
        if (a.isPending && !b.isPending) return -1;
        if (!a.isPending && b.isPending) return 1;
        const timeA = a.createdAt?.seconds || 0;
        const timeB = b.createdAt?.seconds || 0;
        return timeB - timeA;
      });
      
      console.log("Bulletins updated:", fetched.length);
      setBulletins(fetched);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'bulletins');
    });
    return () => unsubscribe();
  }, [user?.email]);

  const addStudent = async () => {
    if (!user) return;
    const name = prompt("Enter your full name:");
    const idSuffix = prompt("Enter the last 4 digits of your ID (69250xxxx):");
    
    if (!idSuffix || !/^\d{4}$/.test(idSuffix)) {
      alert("Invalid ID. Please enter exactly 4 digits.");
      return;
    }

    const id = `69250${idSuffix}`;
    const elective = prompt("Choose your elective subject:\nType '1' for Ethical\nType '2' for Report");
    
    if (name && id) {
      const electiveName = elective === '2' ? 'Report' : 'Ethical';
      try {
        const docRef = doc(db, 'students', id);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          alert("This ID is already registered to another student. Please check your ID or contact admin.");
          return;
        }

        // Create initial record
        const isUserAdmin = isAdmin; // Status already computed based on user.email
        
        await setDoc(docRef, {
          uid: user.uid,
          email: user.email,
          name: name,
          studentId: id,
          elective: electiveName,
          subjects: {},
          content: '',
          status: isUserAdmin ? 'approved' : 'pending',
          createdAt: serverTimestamp()
        });

        // Trigger notification email via server if not admin
        if (!isUserAdmin) {
          try {
            fetch('/api/send-approval-email', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ email: user.email, name: name, studentId: id, type: 'received' })
            }).catch(e => console.error("Email notification failed", e));
          } catch (e) {}
        }

        // Log the registration
        await addDoc(collection(db, 'logs'), {
          type: 'registration',
          studentName: name,
          studentId: id,
          email: user.email,
          timestamp: serverTimestamp()
        });
        
        alert(`Registration successful! Your elective is set to: ${electiveName}`);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `students/${id}`);
      }
    }
  };

  const deleteStudent = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!isAdmin) return;
    
    toast.custom((t) => (
      <div className="bg-surface-container border border-outline-variant/20 p-4 rounded-2xl shadow-2xl flex flex-col gap-4 min-w-[300px]">
        <div className="space-y-1">
          <p className="text-sm font-bold text-on-surface">Delete Student Record?</p>
          <p className="text-[10px] text-outline leading-tight">
            This will remove their academic data, but they can register again if they wish.
          </p>
        </div>
        <div className="flex justify-end gap-2">
          <button 
            onClick={() => toast.dismiss(t)}
            className="px-4 py-2 text-xs font-bold text-outline hover:bg-surface-variant rounded-lg"
          >
            Cancel
          </button>
          <button 
            onClick={async () => {
              toast.dismiss(t);
              try {
                // Find student doc to get uid
                const studentDoc = await getDoc(doc(db, 'students', id));
                if (studentDoc.exists()) {
                  const data = studentDoc.data();
                  if (data.uid) {
                    await deleteDoc(doc(db, 'users', data.uid));
                  }
                }
                
                await deleteDoc(doc(db, 'students', id));
                toast.success("Student record reset. They can now re-register.");
              } catch (error) {
                handleFirestoreError(error, OperationType.DELETE, `students/${id}`);
                toast.error("Failed to delete record.");
              }
            }}
            className="px-4 py-2 text-xs font-bold bg-error text-on-error rounded-lg"
          >
            Delete
          </button>
        </div>
      </div>
    ), { duration: 5000 });
  };

  const deleteLog = async (id: string) => {
    if (!isAdmin) return;
    try {
      await deleteDoc(doc(db, 'logs', id));
      toast.success("Log entry removed.");
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `logs/${id}`);
      toast.error("Failed to delete log. Check permissions.");
    }
  };

  const banUser = async (email: string) => {
    if (!isAdmin || !email) return;
    try {
      await setDoc(doc(db, 'banned_users', (email || '').trim().toLowerCase()), {
        bannedAt: serverTimestamp(),
        bannedBy: user?.email
      });
      toast.success(`${email} has been banned.`);
      setBanInput('');
    } catch (error) {
      toast.error("Failed to ban user.");
    }
  };

  const unbanUser = async (email: string) => {
    if (!isAdmin) return;
    try {
      await deleteDoc(doc(db, 'banned_users', email));
      toast.success(`${email} has been unbanned.`);
    } catch (error) {
      toast.error("Failed to unban user.");
    }
  };

  const handleLookup = async () => {
    if (!isAdmin || !lookupEmail) return;
    setLookupLoading(true);
    setLookupResult(null);
    try {
      const q = query(collection(db, 'students'), where('email', '==', (lookupEmail || '').trim().toLowerCase()));
      const querySnapshot = await getDocs(q);
      if (!querySnapshot.empty) {
        setLookupResult(querySnapshot.docs[0].data());
      } else {
        setLookupResult('not_found');
      }
    } catch (error) {
      toast.error("Lookup failed.");
    } finally {
      setLookupLoading(false);
    }
  };

  const handleManualDelete = async () => {
    if (!isAdmin || !manualDeleteId) return;
    if (!confirm(`Are you sure you want to delete student with ID: ${manualDeleteId}?`)) return;
    
    try {
      const studentDoc = await getDoc(doc(db, 'students', manualDeleteId));
      if (studentDoc.exists()) {
        const data = studentDoc.data();
        if (data.uid) {
          await deleteDoc(doc(db, 'users', data.uid));
        }
      }
      await deleteDoc(doc(db, 'students', manualDeleteId));
      toast.success(`Student ${manualDeleteId} deleted successfully.`);
      setManualDeleteId('');
    } catch (error) {
      toast.error("Failed to delete student. Check ID.");
    }
  };

  const exportStudentsToCSV = () => {
    if (!isAdmin || students.length === 0) return;
    
    try {
      // Define CSV headers
      const headers = ['Name', 'StudentId', 'Email', 'Status', 'Elective', 'Programming 2', 'Math 2', 'OR', 'Logic', 'Probability'];
      
      const csvRows = [headers.join(',')];
      
      students.forEach(s => {
        // Find subject scores if detail exists
        // Note: Full grades are in the sub-collection or detail, but we can export basic registry info + status here
        // If we want full grades, we'd need to fetch detail for each, which is heavy. 
        // For now, let's export the main registry.
        const row = [
          `"${s.name}"`,
          `"${s.id}"`,
          `"${s.email || ''}"`,
          `"${s.status}"`,
          `"${(s as any).elective || ''}"`
        ];
        csvRows.push(row.join(','));
      });
      
      const csvContent = csvRows.join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `ECU_Students_Export_${new Date().toLocaleDateString()}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast.success("CSV file generated and downloading...");
    } catch (error) {
      toast.error("Failed to export data.");
    }
  };

  const handlePostBulletin = async () => {
    if (!isAdmin) {
      toast.error("Admin access required.");
      return;
    }
    if (!newBulletin.title || !newBulletin.content) {
      toast.error("Please fill title and content.");
      return;
    }
    
    setIsPostingBulletin(true);
    try {
      console.log("Attempting to post bulletin:", newBulletin);
      const expiresAt = newBulletin.expiresInHours === 'never' 
        ? null 
        : new Date(Date.now() + parseInt(newBulletin.expiresInHours) * 60 * 60 * 1000);

      await addDoc(collection(db, 'bulletins'), {
        title: newBulletin.title,
        content: newBulletin.content,
        type: newBulletin.type,
        targetEmail: (newBulletin.targetEmail || '').trim().toLowerCase() || null,
        expiresAt: expiresAt ? Timestamp.fromDate(expiresAt) : null,
        author: user?.email,
        createdAt: serverTimestamp()
      });
      toast.success("Bulletin broadcasted successfully!");
      setNewBulletin({ title: '', content: '', type: 'info', targetEmail: '', expiresInHours: '24' });
    } catch (error: any) {
      console.error("Post bulletin error:", error);
      handleFirestoreError(error, OperationType.CREATE, 'bulletins');
      toast.error(`Broadcast failed: ${error.message || 'Unknown error'}`);
    } finally {
      setIsPostingBulletin(false);
    }
  };

  const deleteBulletin = async (id: string) => {
    if (!isAdmin) return;
    try {
      await deleteDoc(doc(db, 'bulletins', id));
      toast.success("Bulletin deleted.");
    } catch (error) {
      toast.error("Failed to delete bulletin.");
    }
  };

  const filteredStudents = students.filter(s => {
    const name = s.name || '';
    const id = s.id || '';
    const q = (searchQuery || '').toLowerCase();
    
    const matchesSearch = name.toLowerCase().includes(q) || 
                         id.toLowerCase().includes(q);
    const matchesPending = (isAdmin && showPendingOnly) ? s.status === 'pending' : true;
    
    // Role-based visibility
    const isVisibleToUser = isAdmin || 
                           (isTA ? (profile?.selectedGroups?.includes(s.groupCode || '') || s.groupCode === null) : true);
    
    // "Me" filter logic
    const isMeTab = activeTab === 'me';
    let matchesMe = true;
    if (isMeTab) {
      if (profile?.role === 'student' || !profile?.role) {
        matchesMe = s.uid === user?.uid || (!!s.email && !!user?.email && s.email.toLowerCase() === user.email.toLowerCase());
      } else if (profile?.role === 'ta') {
        // For TA, Workspace tab strictly shows students in their assigned groups
        matchesMe = profile?.selectedGroups?.includes(s.groupCode || '') || false;
      }
    }

    // Level filter logic
    let matchesLevel = true;
    if (activeTab.startsWith('level-')) {
      const level = parseInt(activeTab.replace('level-', ''));
      matchesLevel = Number(s.level) === level;
    }

    return matchesSearch && matchesPending && matchesMe && isVisibleToUser && matchesLevel;
  });

  if (loading) {
    return (
      <div className="fixed inset-0 bg-background flex items-center justify-center z-[10000]">
        <div className="flex flex-col items-center gap-6">
          <div className="relative">
            <div className="w-16 h-16 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-8 h-8 bg-primary/10 rounded-full animate-pulse" />
            </div>
          </div>
          <div className="flex flex-col items-center gap-2">
            <h2 className="text-xl font-headline font-bold text-on-background tracking-tighter">ECU_TRACKER</h2>
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce [animation-delay:-0.3s]" />
              <span className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce [animation-delay:-0.15s]" />
              <span className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (user && profile && isPending && !isAdmin) {
    return (
      <div className="fixed inset-0 bg-background flex flex-col items-center justify-center z-[10000] p-6 text-center">
        <ParticleBackground />
        <div className="relative z-10 flex flex-col items-center gap-8 max-w-sm">
          <div className="w-24 h-24 bg-primary/10 rounded-3xl flex items-center justify-center text-primary animate-pulse border border-primary/20">
            <ShieldAlert size={48} />
          </div>
          <div className="space-y-3">
            <h1 className="text-3xl font-headline font-bold text-on-background">Approval Required</h1>
            <p className="text-on-surface-variant text-sm leading-relaxed">
              Your registration as a <strong>{profile.role.toUpperCase()}</strong> is currently pending.
              An administrator must verify and approve your account before you can access the portal.
            </p>
          </div>
          <div className="w-full h-px bg-outline-variant/20" />
          <button 
            onClick={() => {
              void logout();
              window.location.reload();
            }} 
            className="w-full py-4 bg-surface-container rounded-2xl font-bold text-sm tracking-widest uppercase hover:bg-surface-container-highest transition-all"
          >
            Switch Account
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Sidebar is now a direct sibling of the root, fully outside the main container */}
      <Sidebar activeTab={activeTab} onNavChange={setActiveTab} />

      <div className="min-h-screen bg-background text-on-background selection:bg-primary/30">
        <Toaster position="top-center" richColors />
        {user?.email && ADMIN_EMAILS.includes(user.email.toLowerCase()) && profile?.role !== 'admin' && (
          <button
            onClick={async () => {
              if (!confirm("Restore your Admin role?")) return;
              await setDoc(doc(db, 'users', user.uid), { role: 'admin' }, { merge: true });
              window.location.reload();
            }}
            className="fixed bottom-24 right-5 md:bottom-10 md:right-10 z-[9999] flex items-center justify-center gap-2 px-5 py-4 bg-primary text-on-primary rounded-full font-label font-bold tracking-tight shadow-[0_0_20px_rgba(var(--primary),0.3)] hover:brightness-110 transition-all hover:scale-105 active:scale-95 border border-white/20"
          >
            <ShieldAlert size={20} />
            <span>Restore Admin Powers</span>
          </button>
        )}
        <ParticleBackground />
        <Header />
        
        <main className="md:ml-64 min-h-screen flex flex-col relative">
          {/* Background Decoration */}
          <div className="absolute inset-0 circuit-bg pointer-events-none" />
          
          <div className="relative z-10 p-6 md:p-10 max-w-7xl mx-auto pb-32 md:pb-10 flex-1 flex flex-col">
            {(activeTab === 'students' || activeTab === 'me' || activeTab.startsWith('level-') || (isTA && activeTab === 'ta') || (isAdmin && activeTab === 'ta')) ? (
            <>
              {/* Header Section */}
              <div className="mb-10 space-y-6">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                  <div className="space-y-2">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20">
                      <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                      <span className="text-[10px] font-label font-bold text-primary tracking-widest uppercase">
                        {isAdmin ? 'System Intelligence' : isTA ? 'Teaching Suite' : 'Academic Portal'}
                      </span>
                    </div>
                    <h2 className="text-4xl font-headline font-bold text-on-background tracking-tight">
                      {activeTab.startsWith('level-') ? `Level ${activeTab.replace('level-', '')} Students`
                        : isAdmin 
                        ? (activeTab === 'ta' ? 'Academic Staff Directory' : (activeTab === 'me' ? 'Executive Control Hub' : `Administrative Suite | Welcome ${profile?.name || 'Admin'}`)) 
                        : (isTA && activeTab === 'me') ? 'Professional Hub | My Students'
                        : isTA ? 'Teaching Staff Directory' 
                        : 'Academic Profile Portal'}
                    </h2>
                    <p className="text-on-surface-variant max-w-md text-sm leading-relaxed">
                      {activeTab.startsWith('level-') ? `Viewing students in Level ${activeTab.replace('level-', '')}.`
                        : isAdmin 
                        ? (activeTab === 'ta' ? 'Managing teaching assistants and their assigned courses/groups.' : 'Global oversight of student records, logs, and system users.')
                        : isTA ? `Monitoring students in ${profile?.selectedGroups?.join(', ') || 'assigned groups'}.`
                        : 'Quick access to your assignments, scores, and academic standing.'}
                    </p>
                  </div>
                  
                  <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                    {!user ? (
                      <button 
                        onClick={() => setShowAuthModal(true)}
                        className="flex items-center justify-center gap-2 px-6 py-3 bg-primary text-on-primary rounded-xl font-label font-bold tracking-tight hover:brightness-110 transition-all active:scale-95 shadow-lg shadow-primary/20"
                      >
                        <LogIn size={20} />
                        <span>LOGIN_TO_START</span>
                      </button>
                    ) : (
                      <>
                        {(!profile?.setupCompleted && !isAdmin) ? (
                          <button 
                            onClick={() => setShowRegisterModal(true)}
                            className="flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-primary to-primary-container text-on-primary rounded-xl font-label font-bold tracking-tight hover:brightness-110 transition-all active:scale-95 shadow-lg shadow-primary/20"
                          >
                            <UserPlus size={20} />
                            <span>Complete Profile Setup</span>
                          </button>
                        ) : profile?.role === 'student' && profile?.level ? (
                          <div className="px-6 py-3 bg-surface-container border border-outline-variant/20 rounded-xl flex items-center justify-center gap-2 shadow-sm">
                            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                            <span className="text-sm font-label font-bold tracking-tight text-on-surface">Level {profile.level} Student</span>
                          </div>
                        ) : profile?.role === 'ta' ? (
                          <div className="px-6 py-3 bg-surface-container border border-outline-variant/20 rounded-xl flex items-center justify-center gap-2 shadow-sm">
                            <span className="w-2 h-2 rounded-full bg-secondary animate-pulse" />
                            <span className="text-sm font-label font-bold tracking-tight text-on-surface">Teaching Assistant</span>
                          </div>
                        ) : null}
                      </>
                    )}
                    {isAdmin && (
                      <div className="flex gap-2">
                        <button 
                          onClick={() => setShowRegisterModal(true)}
                          className="flex items-center justify-center gap-2 px-4 py-3 bg-surface-container-highest text-on-surface rounded-xl font-label font-bold tracking-tight hover:bg-surface-variant transition-all active:scale-95 border border-outline-variant/20"
                        >
                          <Plus size={20} />
                          <span>Register New</span>
                        </button>
                        <button 
                          onClick={async () => {
                            if (!confirm("EMERGENCY WIPE: This will delete ALL student records and user profiles (except admins). Are you sure?")) return;
                            const studentsSnap = await getDocs(collection(db, 'students'));
                            for (const d of studentsSnap.docs) await deleteDoc(d.ref);
                            
                            const usersSnap = await getDocs(collection(db, 'users'));
                            for (const d of usersSnap.docs) {
                              if (!ADMIN_EMAILS.includes((d.data().email || '').toLowerCase())) {
                                await deleteDoc(d.ref);
                              }
                            }
                            toast.success("System Data Wiped Successfully.");
                            window.location.reload();
                          }}
                          className="flex items-center justify-center gap-2 px-4 py-3 bg-error/10 text-error rounded-xl font-label font-bold tracking-tight hover:bg-error/20 transition-all active:scale-95 border border-error/20"
                        >
                          <Archive size={18} />
                          <span>Wipe All</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Bulletins Section */}
                {bulletins.filter(b => {
                  // Filter out expired bulletins
                  if (b.expiresAt) {
                    const expireDate = b.expiresAt.toDate();
                    if (expireDate < new Date()) return false;
                  }
                  return true;
                }).length > 0 && (
                  <div className="space-y-4">
                    {bulletins
                      .filter(b => {
                        if (b.expiresAt) {
                          const expireDate = b.expiresAt.toDate();
                          if (expireDate < new Date()) return false;
                        }
                        return true;
                      })
                      .map((bulletin) => (
                      <motion.div 
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        key={bulletin.id} 
                        className={`relative overflow-hidden rounded-2xl border p-4 shadow-lg ${
                          bulletin.type === 'warning' ? 'bg-warning/10 border-warning/30 text-warning' :
                          bulletin.type === 'error' ? 'bg-error/10 border-error/30 text-error' :
                          bulletin.type === 'success' ? 'bg-success/10 border-success/30 text-success' :
                          'bg-indigo-500/10 border-indigo-500/30 text-indigo-400'
                        }`}
                      >
                        <div className="flex items-start gap-4">
                          <div className={`p-2 rounded-xl bg-surface-container shadow-sm`}>
                            {bulletin.type === 'warning' ? <AlertTriangle size={20} /> :
                             bulletin.type === 'error' ? <Bell size={20} /> :
                             bulletin.type === 'success' ? <CheckCircle size={20} /> :
                             <Info size={20} />}
                          </div>
                          <div className="flex-1 space-y-1">
                            <h4 className="font-headline font-bold text-sm tracking-tight">{bulletin.title}</h4>
                            <div className="text-xs text-on-surface opacity-80 prose prose-invert prose-xs max-w-none">
                              <Markdown>{bulletin.content}</Markdown>
                            </div>
                            <div className="pt-2 flex items-center justify-between">
                              <span className="text-[10px] font-mono opacity-50 uppercase">
                                {bulletin.createdAt?.toDate?.()?.toLocaleDateString() || 'Just now'} • {bulletin.author?.toLowerCase() === 'mahmoddawoud4@gmail.com' ? 'ADMIN' : 'SYSTEM'}
                              </span>
                              {isAdmin && (
                                <button onClick={() => deleteBulletin(bulletin.id)} className="text-error/60 hover:text-error transition-colors">
                                  <Trash2 size={12} />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                        {/* Animated background element */}
                        <div className="absolute top-0 right-0 -mr-4 -mt-4 w-24 h-24 bg-current opacity-[0.03] rounded-full blur-2xl" />
                      </motion.div>
                    ))}
                  </div>
                )}                {/* Redesigned Search and Admin Controls Panel */}
                <div className="flex flex-col lg:flex-row gap-4 items-stretch lg:items-center p-3 bg-surface-container/40 backdrop-blur-xl rounded-3xl border border-white/5 shadow-2xl">
                  <div className="relative flex-1 group">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-outline group-focus-within:text-primary transition-all duration-300" size={18} />
                    <input 
                      type="text"
                      placeholder={activeTab === 'ta' ? "Search academic staff..." : "Search students, IDs, or credits..."}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="bg-surface-container-highest/50 border border-outline-variant/5 rounded-2xl pl-12 pr-4 py-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40 transition-all w-full shadow-inner placeholder:text-outline-variant"
                    />
                  </div>

                  {(isAdmin || isTA) && (
                    <div className="flex flex-wrap items-center gap-2 lg:pl-2">
                      <button 
                        onClick={() => setShowPendingOnly(!showPendingOnly)}
                        className={`relative group flex items-center gap-2 px-5 py-3 rounded-2xl font-label font-bold text-[11px] uppercase tracking-wider transition-all active:scale-95 border ${
                          showPendingOnly 
                            ? 'bg-error text-on-error border-error shadow-lg shadow-error/30' 
                            : 'bg-surface-container-low text-error border-error/10 hover:bg-error/5'
                        }`}
                      >
                        <ShieldAlert size={16} className={showPendingOnly ? 'animate-pulse' : ''} />
                        <span>{showPendingOnly ? 'Pending View' : 'Pending'}</span>
                        {students.filter(s => s.status === 'pending').length > 0 && (
                          <span className={`flex items-center justify-center min-w-[18px] h-[18px] rounded-full text-[10px] ${
                            showPendingOnly ? 'bg-on-error text-error' : 'bg-error text-on-error animate-bounce'
                          }`}>
                            {students.filter(s => s.status === 'pending').length}
                          </span>
                        )}
                      </button>

                      {isAdmin && (
                        <button 
                          onClick={() => setShowLogs(!showLogs)}
                          className={`flex items-center gap-2 px-5 py-3 rounded-2xl font-label font-bold text-[11px] uppercase tracking-wider transition-all active:scale-95 border ${
                            showLogs 
                              ? 'bg-primary text-on-primary border-primary shadow-lg shadow-primary/30' 
                              : 'bg-surface-container-low text-primary border-primary/10 hover:bg-primary/5 text-primary/80'
                          }`}
                        >
                          <History size={16} />
                          <span>System Logs</span>
                        </button>
                      )}

                      {isAdmin && (
                        <button 
                          onClick={() => setShowUserManagement(!showUserManagement)}
                          className={`flex items-center gap-2 px-5 py-3 rounded-2xl font-label font-bold text-[11px] uppercase tracking-wider transition-all active:scale-95 border ${
                            showUserManagement 
                              ? 'bg-secondary text-on-secondary border-secondary shadow-lg shadow-secondary/30' 
                              : 'bg-surface-container-low text-secondary border-secondary/10 hover:bg-secondary/5'
                          }`}
                        >
                          <UserIconIcon size={16} />
                          <span>User Management</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

               {/* User Management Section */}
               {isAdmin && showUserManagement && (
                <div className="mb-10 bg-surface-container/80 backdrop-blur-sm rounded-2xl border border-secondary/20 overflow-hidden animate-in fade-in slide-in-from-top-4 duration-300">
                  <div className="p-4 bg-secondary/10 border-b border-secondary/20 flex items-center gap-2 justify-between">
                    <div className="flex items-center gap-2">
                      <UserIconIcon size={18} className="text-secondary" />
                      <h3 className="text-xs font-label font-bold text-secondary uppercase tracking-widest">User Roles & TA Assignments</h3>
                    </div>
                  </div>
                  <div className="p-4 space-y-4 max-h-[500px] overflow-y-auto">
                    {allUsers.filter(u => {
                      const q = (searchQuery || '').toLowerCase();
                      const matchesSearch = (u.name || '').toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q);
                      const matchesPending = showPendingOnly ? u.status === 'pending' : true;
                      return matchesSearch && matchesPending;
                    }).length === 0 ? (
                      <p className="text-xs text-outline text-center py-4">No matching users found.</p>
                    ) : (
                      allUsers
                        .filter(u => {
                          const q = (searchQuery || '').toLowerCase();
                          const matchesSearch = (u.name || '').toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q);
                          const matchesPending = showPendingOnly ? u.status === 'pending' : true;
                          return matchesSearch && matchesPending;
                        })
                        .map((u) => (
                        <div key={u.id} className="flex flex-col md:flex-row md:items-center gap-4 p-4 bg-surface-container-low rounded-xl border border-outline-variant/5">
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-on-surface">{u.name || 'No Name'}</p>
                            <div className="flex items-center gap-2">
                              <p className="text-[10px] text-outline font-mono">{u.email}</p>
                              {u.status === 'pending' && (
                                <span className="flex items-center gap-1 px-2 py-0.5 bg-error/10 text-error text-[8px] font-black uppercase tracking-tighter rounded-full border border-error/20">
                                  <ShieldAlert size={8} />
                                  Pending Approval
                                </span>
                              )}
                            </div>
                          </div>
                            <div className="flex flex-wrap items-center gap-4">
                              {u.status === 'pending' && (
                                <button 
                                  onClick={() => approveUser(u)}
                                  className="flex items-center gap-1 px-3 py-1.5 bg-success text-on-success rounded-lg font-black text-[9px] uppercase tracking-widest hover:scale-105 transition-transform"
                                >
                                  <CheckCircle size={12} />
                                  Approve
                                </button>
                              )}
                              <div className="flex items-center gap-2">
                                <span className="text-[9px] font-bold text-outline uppercase">Role:</span>
                                <select 
                                  value={u.role}
                                  onChange={(e) => updateUserRole(u.id, e.target.value)}
                                  className="bg-surface-container-highest border border-outline-variant/10 rounded-lg px-2 py-1 text-[10px] font-bold focus:outline-none"
                                >
                                  <option value="student">Student</option>
                                  <option value="ta">TA</option>
                                  <option value="admin">Admin</option>
                                </select>
                              </div>
                              
                              {u.role === 'ta' && (
                                <div className="flex flex-col gap-1 border-l border-outline-variant/10 pl-4">
                                  <span className="text-[9px] font-bold text-outline uppercase font-mono">Assigned Assets:</span>
                                  <div className="space-y-1">
                                    <div className="flex flex-wrap gap-1">
                                      {u.selectedCourses?.map(course => {
                                        const sub = subjects.find(s => s.id === course);
                                        return <span key={course} className="px-1.5 py-0.5 bg-primary/10 text-primary text-[8px] font-bold rounded border border-primary/20">{sub ? sub.name : course}</span>;
                                      })}
                                    </div>
                                    <div className="flex flex-wrap gap-1">
                                      {u.selectedGroups?.map(group => {
                                        const grp = groups.find(g => g.id === group);
                                        const fallbackGroups = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O'].flatMap(g => ['1', '2', '3', '4'].map(s => (`${g}${s}`)));
    const gName = grp ? grp.name : (fallbackGroups.includes(group) ? `Group ${group}` : group);
    return <span key={group} className="px-1.5 py-0.5 bg-secondary/10 text-secondary text-[8px] font-bold rounded border border-secondary/20">{gName}</span>;
                                      })}
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* Admin Logs Section */}
              {isAdmin && showLogs && (
                <div className="mb-10 bg-surface-container/80 backdrop-blur-sm rounded-2xl border border-primary/20 overflow-hidden animate-in fade-in slide-in-from-top-4 duration-300">
                  <div className="p-4 bg-primary/10 border-b border-primary/20 flex items-center gap-2 justify-between">
                    <div className="flex items-center gap-2">
                      <Activity size={18} className="text-primary" />
                      <h3 className="text-xs font-label font-bold text-primary uppercase tracking-widest">Recent Activity Logs</h3>
                    </div>
                    <span className="text-[10px] font-mono text-primary/40">ADMIN_ONLY_VIEW</span>
                  </div>
                  <div className="p-4 space-y-3 max-h-64 overflow-y-auto">
                    {logs.length === 0 ? (
                      <p className="text-xs text-outline text-center py-4">No recent activity detected.</p>
                    ) : (
                      logs.map((log) => (
                        <div key={log.id} className="flex items-start gap-3 p-3 bg-surface-container-low rounded-xl border border-outline-variant/5">
                          <div className="mt-1">
                            <ShieldCheck size={14} className="text-primary/60" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs text-on-surface">
                              <span className="font-bold text-primary">{log.email}</span> 
                              {log.type === 'registration' ? ' registered as ' : ' attempted access as '}
                              <span className="font-bold"> {log.studentName}</span> (ID: {log.studentId})
                            </p>
                            <p className="text-[10px] text-outline mt-1 font-mono">
                              {log.timestamp?.toDate().toLocaleString() || 'Syncing...'}
                            </p>
                          </div>
                          <button 
                            onClick={() => deleteLog(log.id)}
                            className="p-2 text-outline hover:text-error transition-colors"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* Main List Rendering */}
              {activeTab === 'ta' && (isAdmin || isTA) ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {taList.filter(ta => (ta.name || '').toLowerCase().includes(searchQuery.toLowerCase())).map(ta => (
                    <motion.div 
                      key={ta.id}
                      onClick={() => setSelectedTA(ta)}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="bg-surface-container/60 backdrop-blur-md rounded-3xl border border-outline-variant/20 p-6 flex flex-col gap-4 shadow-xl cursor-pointer hover:bg-surface-container-high transition-all"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-secondary/10 flex items-center justify-center text-secondary">
                          <ShieldCheck size={24} />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-bold text-on-surface truncate">{ta.name}</h3>
                          <p className="text-[10px] text-outline uppercase font-mono truncate">{ta.email}</p>
                        </div>
                      </div>
                      
                      <div className="space-y-3">
                        <div>
                          <p className="text-[9px] font-bold text-secondary uppercase tracking-widest mb-1">Managed Courses</p>
                          <div className="flex flex-wrap gap-1">
                            {ta.selectedCourses?.map((c: string) => {
                              const sub = subjects.find(s => s.id === c);
                              return <span key={c} className="text-[8px] bg-secondary/10 text-secondary px-2 py-0.5 rounded-full font-bold">{sub ? sub.name : c}</span>;
                            })}
                          </div>
                        </div>
                        <div>
                          <p className="text-[9px] font-bold text-secondary uppercase tracking-widest mb-1">Assigned Groups</p>
                          <div className="flex flex-wrap gap-1">
                            {ta.selectedGroups?.map((g: string) => {
                              const group = groups.find(gr => gr.id === g);
                              const fallbackGroups = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O'].flatMap(g => ['1', '2', '3', '4'].map(s => (`${g}${s}`)));
    const gName = group ? group.name : (fallbackGroups.includes(g) ? `Group ${g}` : g);
    return <span key={g} className="text-[8px] bg-surface-container-highest text-outline px-2 py-0.5 rounded-full font-bold border border-outline-variant/5">{gName}</span>;
                            })}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {filteredStudents.length === 0 ? (
                    <div className="col-span-full py-20 text-center space-y-6">
                      <div className="w-24 h-24 bg-surface-container rounded-3xl flex items-center justify-center mx-auto text-outline-variant/30 border border-outline-variant/10 shadow-inner">
                        <UserIconIcon size={48} />
                      </div>
                      <div className="space-y-2">
                        <h3 className="text-xl font-headline font-bold text-on-surface">No Records Found</h3>
                        <p className="text-sm text-outline max-w-xs mx-auto leading-relaxed">
                          {isTA 
                            ? (activeTab === 'me' 
                               ? "You haven't been assigned any students in your current groups, or no matching students found in your hub."
                               : "No students match your search criteria.")
                            : (activeTab === 'me'
                               ? (!profile?.setupCompleted ? "Please complete your profile setup using the button above." : "Your student record could not be found. You may need to retry the setup.")
                               : "No students matching your search were found.")}
                        </p>
                      </div>
                      {activeTab === 'me' && profile?.role === 'student' && profile?.setupCompleted && (
                        <button 
                          onClick={() => setShowRegisterModal(true)}
                          className="px-8 py-3.5 bg-gradient-to-r from-primary to-primary-container text-on-primary rounded-xl font-label font-bold tracking-tight flex items-center justify-center gap-2 hover:brightness-110 transition-all active:scale-95 shadow-lg shadow-primary/20 mx-auto w-full sm:w-auto"
                        >
                          <UserPlus size={20} />
                          <span>Retry Profile Setup</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    filteredStudents.map((student) => {
                      return (
                        <div key={student.id} onClick={() => setSelectedStudent(student)}>
                          <StudentCard 
                            name={student.name} 
                            id={student.id} 
                            email={isAdmin ? student.email : undefined}
                            status={student.status}
                            groupCode={(student as any).groupCode}
                            level={(student as any).level}
                            semester={(student as any).semester}
                            major={(student as any).major}
                            isAdmin={isAdmin || (isTA && profile?.selectedGroups?.includes((student as any).groupCode || ''))}
                            onDelete={(e) => deleteStudent(e, student.id)}
                          />
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="space-y-2">
                <h2 className="text-3xl font-headline font-bold text-on-background">Admin Panel</h2>
                <p className="text-on-surface-variant text-sm">System management and user monitoring.</p>
              </div>

              {/* Groups & Subjects Management (Admin Only) */}
              <GroupSubjectManager />

              {/* Bulletins Management Section (Admin Only) - MOVED TO TOP */}
              <div className="bg-surface-container-high rounded-2xl border border-outline-variant/20 p-6 space-y-4 shadow-xl">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Bell size={20} className="text-secondary" />
                    <h3 className="text-xs font-label font-bold text-secondary uppercase tracking-widest">Active Bulletins</h3>
                  </div>
                  <span className="text-[10px] font-mono opacity-50">{bulletins.length} Active Broadcasts</span>
                </div>
                
                <div className="space-y-3">
                  {bulletins.length === 0 ? (
                    <p className="text-xs text-outline text-center py-6 border-2 border-dashed border-outline-variant/10 rounded-2xl">
                      No active announcements found. Share something with the university!
                    </p>
                  ) : (
                    bulletins.map((bulletin) => (
                      <div key={bulletin.id} className="flex items-center justify-between p-4 bg-surface-container-low rounded-xl border border-outline-variant/10 hover:border-primary/20 transition-all group">
                        <div className="flex items-center gap-4">
                          <div className={`w-3 h-3 rounded-full shadow-lg ${
                            bulletin.type === 'warning' ? 'bg-warning shadow-warning/20' :
                            bulletin.type === 'error' ? 'bg-error shadow-error/20' :
                            bulletin.type === 'success' ? 'bg-success shadow-success/20' :
                            'bg-indigo-400 shadow-indigo-400/20'
                          }`} />
                          <div>
                            <p className="text-sm font-bold text-on-surface">{bulletin.title}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <p className="text-[10px] text-outline truncate max-w-[150px]">{bulletin.content}</p>
                              {!bulletin.targetEmail ? (
                                <span className="text-[9px] bg-emerald-500/10 text-emerald-500 px-1.5 py-0.5 rounded border border-emerald-500/20 font-bold uppercase tracking-tighter">
                                  Global Broadcast
                                </span>
                              ) : (
                                <span className="text-[9px] bg-primary/10 text-primary px-1.5 py-0.5 rounded border border-primary/20 font-mono">
                                  To: {bulletin.targetEmail}
                                </span>
                              )}
                              {bulletin.expiresAt && (
                                <span className={`text-[9px] px-1.5 py-0.5 rounded border font-mono ${
                                  bulletin.expiresAt.toDate() < new Date() 
                                    ? 'bg-error/10 text-error border-error/20' 
                                    : 'bg-surface-container-highest text-outline border-outline-variant/30'
                                }`}>
                                  Exp: {bulletin.expiresAt.toDate().toLocaleString()}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <button 
                          onClick={() => deleteBulletin(bulletin.id)}
                          className="p-2 text-outline/40 hover:text-error hover:bg-error/10 rounded-lg transition-all"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Bulletin Posting Section */}
              <div className="bg-gradient-to-br from-surface-container-high to-surface-container rounded-2xl border border-indigo-500/30 p-6 space-y-4 shadow-2xl relative overflow-hidden">
                <div className="relative z-10 space-y-4">
                  <div className="flex items-center gap-2">
                    <Megaphone size={20} className="text-indigo-400" />
                    <h3 className="text-xs font-label font-bold text-indigo-400 uppercase tracking-widest">Broadcast New Announcement</h3>
                  </div>
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <input 
                        type="text"
                        placeholder="Bulletin Title"
                        value={newBulletin.title}
                        onChange={(e) => setNewBulletin(prev => ({ ...prev, title: e.target.value }))}
                        className="bg-surface-container-low border border-outline-variant/20 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-500/50"
                      />
                      <select 
                        value={newBulletin.type}
                        onChange={(e) => setNewBulletin(prev => ({ ...prev, type: e.target.value }))}
                        className="bg-surface-container-low border border-outline-variant/20 rounded-xl px-4 py-3 text-sm focus:outline-none"
                      >
                        <option value="info">Information (Blue)</option>
                        <option value="success">Success (Green)</option>
                        <option value="warning">Warning (Yellow)</option>
                        <option value="error">Critical (Red)</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-indigo-300/60 uppercase ml-2">Target Student (Email - Optional)</label>
                        <input 
                          type="email"
                          placeholder="Global (Default)"
                          value={newBulletin.targetEmail}
                          onChange={(e) => setNewBulletin(prev => ({ ...prev, targetEmail: e.target.value }))}
                          className="w-full bg-surface-container-low border border-indigo-500/30 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                        />
                        <p className="text-[9px] text-indigo-300/40 ml-2 italic">※ Leave empty to send to all users</p>
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-indigo-300/60 uppercase ml-2">Expires in</label>
                        <select 
                          value={newBulletin.expiresInHours}
                          onChange={(e) => setNewBulletin(prev => ({ ...prev, expiresInHours: e.target.value }))}
                          className="w-full bg-surface-container-low border border-outline-variant/20 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-500/50"
                        >
                          <option value="1">1 Hour</option>
                          <option value="4">4 Hours</option>
                          <option value="12">12 Hours</option>
                          <option value="24">24 Hours (1 Day)</option>
                          <option value="48">48 Hours (2 Days)</option>
                          <option value="168">1 Week</option>
                          <option value="never">Never (Manual Delete)</option>
                        </select>
                      </div>
                    </div>

                    <textarea 
                      placeholder="Content (Markdown supported)..."
                      rows={3}
                      value={newBulletin.content}
                      onChange={(e) => setNewBulletin(prev => ({ ...prev, content: e.target.value }))}
                      className="w-full bg-surface-container-low border border-outline-variant/20 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-500/50 resize-none"
                    />
                    <button 
                      onClick={handlePostBulletin}
                      disabled={isPostingBulletin}
                      className="w-full py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all active:scale-95 disabled:opacity-50 shadow-lg shadow-indigo-600/20"
                    >
                      {isPostingBulletin ? 'Broadcasting...' : 'Broadcast Bulletin'}
                    </button>
                  </div>
                </div>
                {/* Decorative element */}
                <Sparkles className="absolute -bottom-4 -right-4 w-24 h-24 text-indigo-500/10 pointer-events-none" />
              </div>


              {/* Security & Management Tools */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-10 overflow-hidden">
                {/* User Lookup */}
                <div className="bg-surface-container-high rounded-2xl border border-primary/20 p-6 space-y-4 shadow-xl flex flex-col">
                  <div className="flex items-center gap-2">
                    <Eye size={18} className="text-primary" />
                    <h3 className="text-xs font-label font-bold text-primary uppercase tracking-widest">User Lookup</h3>
                  </div>
                  <div className="flex gap-2">
                    <input 
                      type="email"
                      placeholder="Email..."
                      value={lookupEmail}
                      onChange={(e) => setLookupEmail(e.target.value)}
                      className="flex-1 bg-surface-container-low border border-outline-variant/20 rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:border-primary/50 transition-all"
                    />
                    <button 
                      onClick={handleLookup}
                      disabled={lookupLoading}
                      className="px-4 py-2.5 bg-primary text-on-primary rounded-xl font-bold text-xs hover:brightness-110 transition-all active:scale-95 disabled:opacity-50"
                    >
                      {lookupLoading ? '...' : 'Search'}
                    </button>
                  </div>
                  {lookupResult && (
                    <div className="mt-auto p-3 bg-primary/5 rounded-xl border border-primary/10 animate-in zoom-in-95 duration-200">
                      {lookupResult === 'not_found' ? (
                        <p className="text-[10px] text-error font-bold text-center">User not found.</p>
                      ) : (
                        <div className="space-y-1 text-[10px]">
                          <p className="font-bold text-on-surface truncate">{lookupResult.name}</p>
                          <p className="font-mono text-primary">{lookupResult.studentId}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Ban Management */}
                <div className="bg-surface-container-high rounded-2xl border border-error/20 p-6 space-y-4 shadow-xl">
                  <div className="flex items-center gap-2">
                    <ShieldCheck size={18} className="text-error" />
                    <h3 className="text-xs font-label font-bold text-error uppercase tracking-widest">Ban User</h3>
                  </div>
                  <div className="flex gap-2">
                    <input 
                      type="email"
                      placeholder="Email to ban..."
                      value={banInput}
                      onChange={(e) => setBanInput(e.target.value)}
                      className="flex-1 bg-surface-container-low border border-outline-variant/20 rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:border-error/50 transition-all"
                    />
                    <button 
                      onClick={() => banUser(banInput)}
                      className="px-4 py-2.5 bg-error text-on-error rounded-xl font-bold text-xs hover:brightness-110 transition-all active:scale-95"
                    >
                      Ban
                    </button>
                  </div>
                  <div className="overflow-y-auto max-h-[80px] space-y-1">
                    {bannedUsers.length > 0 ? (
                      bannedUsers.map(email => (
                        <div key={email} className="flex items-center justify-between p-2 bg-error/5 rounded-lg border border-error/10">
                          <span className="text-[10px] font-mono truncate max-w-[120px]">{email}</span>
                          <button onClick={() => unbanUser(email)} className="text-[9px] font-bold text-error hover:underline">Unban</button>
                        </div>
                      ))
                    ) : <p className="text-[9px] text-outline italic text-center py-2">No banned users.</p>}
                  </div>
                </div>

                {/* Force Delete */}
                <div className="bg-surface-container-high rounded-2xl border border-error/30 p-6 space-y-4 shadow-xl">
                  <div className="flex items-center gap-2">
                    <Trash2 size={18} className="text-error" />
                    <h3 className="text-xs font-label font-bold text-error uppercase tracking-widest">Force Delete</h3>
                  </div>
                  <div className="flex gap-2">
                    <input 
                      type="text"
                      placeholder="Student ID..."
                      value={manualDeleteId}
                      onChange={(e) => setManualDeleteId(e.target.value)}
                      className="flex-1 bg-surface-container-low border border-outline-variant/20 rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:border-error/50 transition-all"
                    />
                    <button 
                      onClick={handleManualDelete}
                      className="px-4 py-2.5 bg-error text-on-error rounded-xl font-bold text-xs hover:brightness-110 transition-all active:scale-95"
                    >
                      Delete
                    </button>
                  </div>
                  <p className="text-[9px] text-outline text-center leading-tight italic">
                    Irreversible removal of all academic data for this ID.
                  </p>
                </div>
              </div>

              {/* Visit History Section */}
              <div className="bg-surface-container-low rounded-2xl border border-outline-variant/20 p-6 space-y-6 shadow-sm">
                <div className="flex items-center gap-2 mb-2">
                  <Activity size={20} className="text-secondary" />
                  <h3 className="text-xs font-label font-bold text-secondary uppercase tracking-widest">System Access Logs</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[300px] overflow-y-auto pr-2">
                  {visits.length === 0 ? (
                    <p className="text-xs text-outline py-4 col-span-full text-center">No recent traffic logs.</p>
                  ) : (
                    visits.map((visit) => (
                      <div key={visit.id} className="p-3 bg-surface-container-low rounded-xl border border-outline-variant/10 space-y-2 hover:border-primary/30 transition-colors">
                        <div className="flex justify-between items-start gap-2">
                          <span className="text-[10px] font-bold text-primary truncate flex-1">{visit.email}</span>
                          <span className="text-[9px] font-mono text-outline whitespace-nowrap">
                            {visit.timestamp?.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) || 'Now'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[9px] text-outline-variant">
                          <span className="bg-surface-container-highest px-1.5 py-0.5 rounded border border-outline-variant/20">{visit.path}</span>
                          <span className="opacity-50">{visit.language}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
        <FooterMeta />
      </main>

      <MobileNav onNavChange={setActiveTab} activeTab={activeTab} />
      <div className="fixed bottom-2 left-2 text-[8px] text-outline/20 pointer-events-none z-[9999]">
        SYSTEM_V3_ACTIVE
      </div>

      {selectedStudent && (
        <StudentModal 
          student={selectedStudent} 
          onClose={() => setSelectedStudent(null)} 
        />
      )}

      {showAuthModal && !user && (
        <AuthModal onClose={() => setShowAuthModal(false)} />
      )}

      {showRegisterModal && user && (
        <RegisterModal 
          user={user} 
          onClose={() => setShowRegisterModal(false)} 
          onSuccess={() => {
            setShowRegisterModal(false);
            refreshProfile();
          }}
        />
      )}

      {selectedTA && (
        <TAModal
          ta={selectedTA}
          isAdmin={isAdmin}
          onClose={() => setSelectedTA(null)}
          onSelectStudent={(s) => setSelectedStudent(s)}
        />
      )}
      </div>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <SecurityGuard />
      <Dashboard />
    </AuthProvider>
  );
}
