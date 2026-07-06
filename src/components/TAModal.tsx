import React, { useState, useEffect } from 'react';
import { X, ShieldCheck, User } from 'lucide-react';
import { motion } from 'motion/react';
import { db, collection, query, where, getDocs } from '../firebase';
import StudentCard from './StudentCard';

interface TAModalProps {
  ta: any;
  onClose: () => void;
  isAdmin: boolean;
  onSelectStudent: (s: any) => void;
}

export default function TAModal({ ta, onClose, isAdmin, onSelectStudent }: TAModalProps) {
  const [taStudents, setTaStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStudents = async () => {
      setLoading(true);
      try {
        if (!ta.selectedGroups || ta.selectedGroups.length === 0) {
          setTaStudents([]);
          return;
        }
        
        const q = query(
          collection(db, 'students'),
          where('groupCode', 'in', ta.selectedGroups)
        );
        const snap = await getDocs(q);
        setTaStudents(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (err) {
        console.error("Failed to fetch TA students:", err);
      } finally {
        setLoading(false);
      }
    };
    
    fetchStudents();
  }, [ta]);

  return (
    <div className="fixed inset-0 z-[5000] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" onClick={onClose} />
      
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="w-full max-w-4xl max-h-[90vh] bg-surface-container-low border border-outline-variant/20 rounded-3xl shadow-2xl relative overflow-hidden flex flex-col"
      >
        <div className="p-6 border-b border-outline-variant/10 flex justify-between items-start bg-surface-container relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 pt-12 transform translate-x-1/3 -translate-y-1/2 rounded-full blur-3xl opacity-20 pointer-events-none bg-secondary" />
          
          <div className="relative z-10 flex gap-4">
            <div className="w-16 h-16 rounded-2xl bg-secondary/10 flex items-center justify-center text-secondary border border-secondary/20">
              <ShieldCheck size={32} />
            </div>
            <div>
              <h2 className="text-2xl font-headline font-bold text-on-background">{ta.name}</h2>
              <p className="text-sm text-outline font-mono mb-2">{ta.email}</p>
              
              <div className="flex flex-wrap gap-4">
                 {ta.selectedLevels?.length > 0 && (
                   <div>
                      <p className="text-[10px] font-bold text-primary uppercase tracking-widest mb-1">Levels</p>
                      <div className="flex flex-wrap gap-1">
                        {ta.selectedLevels?.map((l: number) => (
                          <span key={l} className="px-2 py-0.5 bg-primary/20 text-primary text-[10px] font-bold rounded-md border border-primary/20">
                            Level {l}
                          </span>
                        ))}
                      </div>
                   </div>
                 )}
                 <div>
                    <p className="text-[10px] font-bold text-secondary uppercase tracking-widest mb-1">Groups</p>
                    <div className="flex flex-wrap gap-1">
                      {ta.selectedGroups?.map((g: string) => (
                        <span key={g} className="px-2 py-0.5 bg-secondary/20 text-secondary text-[10px] font-bold rounded-md border border-secondary/20">
                          {g}
                        </span>
                      ))}
                    </div>
                 </div>
                 {ta.selectedCourses?.length > 0 && (
                   <div>
                      <p className="text-[10px] font-bold text-secondary uppercase tracking-widest mb-1">Courses</p>
                      <div className="flex flex-wrap gap-1">
                        {ta.selectedCourses?.map((c: string) => (
                          <span key={c} className="px-2 py-0.5 bg-surface-container-highest text-outline text-[10px] font-bold rounded-md">
                            {c}
                          </span>
                        ))}
                      </div>
                   </div>
                 )}
              </div>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 text-outline hover:text-on-surface hover:bg-surface-container-high rounded-full transition-all relative z-10"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 bg-background">
          <div className="mb-6 flex items-center gap-2">
            <User size={18} className="text-primary" />
            <h3 className="font-headline font-bold text-lg text-primary">Assigned Students ({taStudents.length})</h3>
          </div>
          
          {loading ? (
             <div className="text-center py-10 opacity-50 text-sm">Loading students...</div>
          ) : taStudents.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {taStudents.map((student) => (
                <div key={student.id} onClick={() => { onClose(); onSelectStudent(student); }}>
                  <StudentCard 
                    name={student.name} 
                    id={student.id} 
                    email={isAdmin ? student.email : undefined}
                    status={student.status}
                    groupCode={student.groupCode}
                    level={student.level}
                    semester={student.semester}
                    major={student.major}
                    isAdmin={isAdmin}
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-10 opacity-50 text-sm">
              No students found in the assigned groups.
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
