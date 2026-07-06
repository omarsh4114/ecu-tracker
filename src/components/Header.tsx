import React, { useState, useEffect } from 'react';
import { Clock, Calendar, User, LogOut } from 'lucide-react';
import { useAuth } from './AuthProvider';

export default function Header() {
  const { user, profile, logout } = useAuth();
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    });
  };

  return (
    <header className="w-full top-0 sticky bg-background/80 backdrop-blur-md z-30 md:pl-64">
      <div className="flex justify-between items-center px-6 py-4 w-full bg-surface-container border-b border-outline-variant/20 shadow-lg">
        <div className="flex items-center gap-4">
          <span className="text-xl font-bold tracking-tighter text-primary font-headline md:hidden">ECU_TRACKER</span>
          <div className="hidden md:flex flex-col">
            <h1 className="text-sm font-label uppercase tracking-widest text-primary font-bold">Egyptian Chinese University</h1>
            <p className="text-[10px] text-on-surface-variant/60 font-mono">ACADEMIC_MONITORING_SYSTEM</p>
          </div>
        </div>

        <div className="flex items-center gap-3 md:gap-6">
          {/* Real-time Clock & Date */}
          <div className="hidden lg:flex items-center gap-4">
            <div className="flex items-center gap-2 bg-surface-container-highest px-3 py-1.5 rounded-xl border border-outline-variant/10">
              <Calendar size={14} className="text-primary" />
              <span className="text-[10px] font-mono font-bold text-on-surface-variant uppercase">
                {formatDate(currentTime)}
              </span>
            </div>
            <div className="flex items-center gap-2 bg-surface-container-highest px-3 py-1.5 rounded-xl border border-outline-variant/10">
              <Clock size={14} className="text-primary" />
              <span className="text-[10px] font-mono font-bold text-on-surface-variant uppercase">
                {formatTime(currentTime)}
              </span>
            </div>
          </div>

          {/* User Profile Section */}
          <div className="flex items-center gap-3 pl-3 border-l border-outline-variant/20">
            <div className="hidden sm:flex flex-col items-end">
              <span className="text-[10px] font-bold text-on-surface truncate max-w-[120px]">
                {profile?.name || user?.displayName || 'Guest User'}
              </span>
              <span className={`text-[8px] font-mono uppercase tracking-widest ${profile?.role === 'admin' ? 'text-error font-black border border-error/20 px-1 rounded bg-error/5' : 'text-primary'}`}>
                {profile?.role || (user ? 'Authenticated' : 'Public Access')}
              </span>
            </div>
            
            <div className="group relative">
              <div className="w-9 h-9 rounded-xl overflow-hidden border-2 border-primary/20 bg-surface-container-highest flex items-center justify-center transition-transform group-hover:scale-105">
                {user?.photoURL ? (
                  <img 
                    alt={user.displayName || 'User'} 
                    className="w-full h-full object-cover" 
                    src={user.photoURL}
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <User size={18} className="text-outline" />
                )}
              </div>
              
              {user && (
                <button 
                  onClick={logout}
                  className="absolute -bottom-1 -right-1 w-5 h-5 bg-error text-on-error rounded-lg flex items-center justify-center shadow-lg hover:scale-110 transition-transform"
                  title="Logout"
                >
                  <LogOut size={10} />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
