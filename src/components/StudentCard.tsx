import React from 'react';
import { User, Terminal, ArrowRight, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';

interface StudentCardProps {
  name: string;
  id: string;
  email?: string;
  status?: string;
  groupCode?: string;
  level?: number;
  semester?: number;
  major?: string;
  isAdmin?: boolean;
  onDelete?: (e: React.MouseEvent) => void;
}

const StudentCard: React.FC<StudentCardProps> = ({ name, id, email, status, groupCode, level, semester, major, isAdmin, onDelete }) => {
  return (
    <motion.div 
      whileHover={{ y: -8, scale: 1.02 }}
      className="group relative bg-surface-container/85 backdrop-blur-md rounded-2xl p-6 transition-all duration-300 cursor-pointer overflow-hidden shadow-xl shadow-black/40 hover:shadow-primary/20 border border-outline-variant/30"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
      
      <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-20 transition-opacity">
        <Terminal size={48} />
      </div>
      
      {isAdmin && onDelete && (
        <button 
          onClick={onDelete}
          className="absolute top-4 right-4 z-20 p-2 text-error/40 hover:text-error hover:bg-error/10 rounded-lg transition-all"
        >
          <Trash2 size={16} />
        </button>
      )}
      
      <div className="space-y-4">
        <div className="flex justify-between items-start">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary border border-primary/20">
            <User size={20} />
          </div>
        </div>
        
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-headline font-bold text-on-surface group-hover:text-primary transition-colors line-clamp-1">
              {name}
            </h3>
            {status === 'pending' && (
              <span className="px-2 py-0.5 bg-error/20 text-error text-[8px] font-bold rounded-full animate-pulse">
                PENDING
              </span>
            )}
          </div>
          <p className="text-xs font-mono text-outline mt-1 uppercase tracking-tighter">
            ID: {id} {groupCode && <span className="ml-2 px-1.5 py-0.5 bg-secondary/10 text-secondary rounded text-[9px]">G: {groupCode}</span>}
          </p>
          {(level || semester) && (
            <div className="flex flex-wrap gap-1 mt-2">
              {level && <span className="px-1.5 py-0.5 bg-surface-container-highest text-outline text-[9px] rounded font-bold">L{level}</span>}
              {semester && <span className="px-1.5 py-0.5 bg-surface-container-highest text-outline text-[9px] rounded font-bold">S{semester}</span>}
              {major && <span className="px-1.5 py-0.5 bg-accent/10 text-accent text-[9px] rounded font-bold truncate max-w-[100px]">{major}</span>}
            </div>
          )}
          {isAdmin && email && (
            <p className="text-[9px] font-mono text-secondary/60 mt-1 truncate">
              {email}
            </p>
          )}
        </div>
        
        <div className="pt-4 flex justify-between items-center border-t border-outline-variant/10">
          <span className="text-[10px] font-label text-primary/60 tracking-widest">
            {email ? 'REGISTERED' : 'INITIAL'}
          </span>
          <ArrowRight size={14} className="text-primary/40 group-hover:text-primary transition-colors" />
        </div>
      </div>
    </motion.div>
  );
};

export default StudentCard;
