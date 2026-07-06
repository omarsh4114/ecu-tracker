import React, { useState, useEffect } from 'react';
import { LayoutGrid, BarChart3, Users, Archive, LogOut, ShieldAlert, User as UserIcon, UserCheck, LogIn, ShieldCheck } from 'lucide-react';
import { useAuth } from './AuthProvider';
import { motion } from 'motion/react';
import { db, collection, query, where, onSnapshot, handleFirestoreError, OperationType } from '../firebase';

export default function Sidebar({ onNavChange, activeTab }: { onNavChange: (tab: string) => void, activeTab: string }) {
  const { user, profile, logout, setShowAuthModal } = useAuth();
  const isAdmin = profile?.role === 'admin';
  const isTA = profile?.role === 'ta';
  const isStudent = profile?.role === 'student' || !profile?.role;

  const [tas, setTas] = useState<any[]>([]);
  const [groups, setGroups] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);

  useEffect(() => {
    const unsubG = onSnapshot(collection(db, 'groups'), (snap) => setGroups(snap.docs.map(d => ({ id: d.id, ...d.data() }))), (err) => console.log(err));
    const unsubS = onSnapshot(collection(db, 'subjects'), (snap) => setSubjects(snap.docs.map(d => ({ id: d.id, ...d.data() }))), (err) => console.log(err));
    return () => { unsubG(); unsubS(); };
  }, []);

  useEffect(() => {
    if (user && isStudent && profile?.groupCode) {
      const q = query(collection(db, 'users'), where('role', '==', 'ta'));
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const allTas = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() as any }));
        // Filter TAs who have the student's group in their selectedGroups
        const responsibleTas = allTas.filter(ta => 
          ta.selectedGroups?.includes(profile.groupCode)
        );
        setTas(responsibleTas);
      }, (error) => {
        if (!error.message.includes('permission')) {
          handleFirestoreError(error, OperationType.LIST, 'users/role/ta');
        }
      });
      return () => unsubscribe();
    }
  }, [user, isStudent, profile?.groupCode]);

  return (
    <aside 
      className="hidden md:flex flex-col h-screen w-64 fixed left-0 top-0 bg-surface-container/90 backdrop-blur-xl font-headline uppercase tracking-widest text-[10px] z-[9997] border-r border-outline-variant/20 shadow-2xl overflow-y-auto scrollbar-none"
      style={{ transform: 'translateZ(0)' }}
    >
      <div className="p-8 sticky top-0 bg-surface-container/50 backdrop-blur-sm z-10 shadow-sm shadow-black/5">
        <div className="flex items-center gap-3">
          <div className="w-2 h-8 bg-primary rounded-full" />
          <div className="text-on-surface font-black text-xl tracking-tighter">ECU<span className="text-primary">_TRACKER</span></div>
        </div>
      </div>
      
      <div className="px-6 py-4 space-y-2 flex-1">
        <p className="text-[9px] font-bold text-outline-variant mb-4 ml-2">Main Navigation</p>
        
        {isAdmin && (
          <NavItem 
            icon={<Users size={18} />} 
            label="All Students" 
            active={activeTab === 'students'} 
            onClick={() => onNavChange('students')}
          />
        )}

        {(isAdmin || isTA) && (
          <NavItem 
            icon={<ShieldCheck size={18} />} 
            label="Academic Staff" 
            active={activeTab === 'ta'} 
            onClick={() => onNavChange('ta')}
          />
        )}

        {user && profile && (
          <NavItem 
            icon={<UserCheck size={18} />} 
            label={isAdmin ? "Executive Workspace" : (isTA ? "Professional Hub" : "My Profile (Portal)")} 
            active={activeTab === 'me'} 
            onClick={() => onNavChange('me')}
          />
        )}

        {/* Level Navigation for Admins and TAs */}
        {(isAdmin || isTA) && (
          <div className="pt-4">
            <p className="text-[9px] font-bold text-outline-variant mb-2 ml-2">Academic Levels</p>
            <div className="space-y-1">
              {(isAdmin ? [1, 2, 3, 4] : (profile?.selectedLevels || [])).map((level: number) => (
                <NavItem 
                  key={`level-${level}`}
                  icon={<LayoutGrid size={18} />} 
                  label={`Level ${level} Students`} 
                  active={activeTab === `level-${level}`} 
                  onClick={() => onNavChange(`level-${level}`)}
                />
              ))}
              {isTA && (!profile?.selectedLevels || profile.selectedLevels.length === 0) && (
                <p className="text-[8px] text-outline italic ml-2 mt-2">No levels assigned</p>
              )}
            </div>
          </div>
        )}

        {isAdmin && (
          <div className="pt-4">
            <NavItem 
              icon={<ShieldAlert size={18} />} 
              label="Admin Panel" 
              active={activeTab === 'admin'} 
              onClick={() => onNavChange('admin')}
            />
          </div>
        )}

        {isStudent && user && (
          <div className="pt-8">
            <p className="text-[9px] font-bold text-outline-variant mb-4 ml-2">Teaching Assistants</p>
            <div className="space-y-3">
              {tas.length === 0 ? (
                <p className="text-[8px] text-outline italic ml-2">No TAs found</p>
              ) : (
                tas.map(ta => (
                  <div key={ta.id} className="px-4 py-3 bg-surface-container-highest/20 rounded-xl border border-outline-variant/5">
                    <p className="text-on-surface font-bold">{ta.name}</p>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {ta.selectedLevels?.map((l: number) => (
                        <span key={`l-${l}`} className="text-[7px] bg-secondary/10 text-secondary px-1 rounded uppercase tracking-wider">L{l}</span>
                      ))}
                      {ta.selectedCourses?.map((c: string) => {
                        const sub = subjects.find(s => s.id === c);
                        return <span key={c} className="text-[7px] bg-primary/10 text-primary px-1 rounded uppercase tracking-wider">{sub ? sub.code : c}</span>;
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      <div className="p-6 border-t border-outline-variant/5 mb-4">
        {user ? (
          <div className="space-y-4">
            <div className="px-4 py-3 bg-surface-container-highest/30 rounded-2xl border border-outline-variant/10 flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                <UserIcon size={16} />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-on-surface font-bold truncate text-[10px]">{user.displayName?.split(' ')[0]}</span>
                <span className="text-primary text-[8px] font-mono tracking-normal text-uppercase">{profile?.role || 'STUDENT'}</span>
              </div>
            </div>
            
            <button 
              onClick={logout}
              className="group flex items-center justify-center gap-2 px-4 py-4 bg-error/5 text-error hover:bg-error hover:text-on-error rounded-2xl transition-all duration-300 w-full font-bold shadow-lg shadow-error/5"
            >
              <LogOut size={18} className="transition-transform group-hover:-translate-x-1" />
              <span>LOGOUT</span>
            </button>
          </div>
        ) : (
          <button 
            onClick={() => setShowAuthModal(true)}
            className="w-full bg-primary text-on-primary py-4 rounded-2xl font-bold hover:brightness-110 transition-all text-center shadow-lg shadow-primary/20"
          >
            LOGIN
          </button>
        )}
      </div>
    </aside>
  );
}

function NavItem({ icon, label, active = false, onClick }: { icon: React.ReactNode, label: string, active?: boolean, onClick?: () => void }) {
  return (
    <div 
      onClick={onClick}
      className={`relative group flex items-center gap-3 px-4 py-3.5 rounded-xl transition-colors duration-300 cursor-pointer overflow-hidden ${
      active 
        ? 'bg-primary/10 text-primary border border-primary/20 shadow-[0_0_20px_rgba(137,206,255,0.05)]' 
        : 'text-outline/60 hover:bg-surface-container-highest hover:text-on-surface'
    }`}>
      {/* Active Indicator Bar - Absolute positioned so it doesn't push text */}
      {active && (
        <motion.div 
          layoutId="activeNav"
          className="absolute left-0 w-1 h-6 bg-primary rounded-r-full"
        />
      )}
      
      <span className={`transition-transform duration-300 ${active ? 'translate-x-1' : ''}`}>
        {icon}
      </span>
      <span className={`font-bold transition-all duration-300 ${active ? 'translate-x-1' : ''}`}>{label}</span>
    </div>
  );
}
