import React from 'react';
import { Home, BarChart3, Users, FileText, ShieldAlert, UserCheck, ShieldCheck } from 'lucide-react';
import { useAuth } from './AuthProvider';

export default function MobileNav({ onNavChange, activeTab }: { onNavChange: (tab: string) => void, activeTab: string }) {
  const { user, profile } = useAuth();
  const isAdmin = profile?.role === 'admin';
  const isTA = profile?.role === 'ta';
  const isStudent = profile?.role === 'student' || !profile?.role;

  return (
    <nav className="fixed bottom-0 left-0 w-full z-50 flex justify-around items-center px-4 pb-6 pt-3 md:hidden bg-background/80 backdrop-blur-xl border-t border-outline-variant/15 shadow-[0_-10px_30px_rgba(14,165,233,0.1)] rounded-t-xl">
      {isAdmin && (
        <MobileNavItem 
          icon={<Users size={20} />} 
          label="All" 
          active={activeTab === 'students'} 
          onClick={() => onNavChange('students')}
        />
      )}
      {user && profile && (
        <MobileNavItem 
          icon={<UserCheck size={20} />} 
          label={isAdmin ? "Executive" : (isTA ? "Hub" : "Profile")} 
          active={activeTab === 'me'} 
          onClick={() => onNavChange('me')}
        />
      )}
      {(isAdmin || isTA) && (
        <MobileNavItem 
          icon={<ShieldCheck size={20} />} 
          label="Staff" 
          active={activeTab === 'ta'} 
          onClick={() => onNavChange('ta')}
        />
      )}
      {isAdmin && (
        <MobileNavItem 
          icon={<ShieldAlert size={20} />} 
          label="Admin" 
          active={activeTab === 'admin'} 
          onClick={() => onNavChange('admin')}
        />
      )}
    </nav>
  );
}

function MobileNavItem({ icon, label, active = false, onClick }: { icon: React.ReactNode, label: string, active?: boolean, onClick?: () => void }) {
  return (
    <div 
      onClick={onClick}
      className={`flex flex-col items-center justify-center transition-transform duration-200 active:scale-95 ${
      active ? 'bg-primary-container/20 text-primary rounded-xl px-4 py-1' : 'text-secondary/40'
    }`}>
      {icon}
      <span className="font-headline text-[10px] mt-1">{label}</span>
    </div>
  );
}
