import React, { useState, useEffect } from 'react';
import { X, User, Hash, BookOpen, CheckCircle2, UserPlus, ShieldAlert } from 'lucide-react';
import { db, doc, getDoc, setDoc, addDoc, collection, serverTimestamp, handleFirestoreError, OperationType, query, where, getDocs, onSnapshot } from '../firebase';
import { toast } from 'sonner';

import { CURRICULUM, getStudentSubjects } from '../data/curriculum';

interface RegisterModalProps {
  user: any;
  onClose: () => void;
  onSuccess: () => void;
}

export default function RegisterModal({ user, onClose, onSuccess }: RegisterModalProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [role, setRole] = useState<'student' | 'ta'>('student');
  const [name, setName] = useState('');
  const [studentIdInput, setStudentIdInput] = useState('');
  const [groupCode, setGroupCode] = useState('');
  const [academicLevel, setAcademicLevel] = useState<number>(1);
  const [academicSemester, setAcademicSemester] = useState<number>(1);
  const [academicMajor, setAcademicMajor] = useState<'CS' | 'Cybersecurity' | 'AI' | 'Data Science' | 'Information Systems' | ''>('');
  
  // TA Specific
  const [selectedCourses, setSelectedCourses] = useState<string[]>([]);
  const [selectedGroups, setSelectedGroups] = useState<string[]>([]);
  const [selectedLevels, setSelectedLevels] = useState<number[]>([]);
  const [subjectSearch, setSubjectSearch] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [groups, setGroups] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);

  // Fallback data if DB is not seeded
  const FALLBACK_GROUPS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O']
    .flatMap(g => ['1', '2', '3', '4'].map(s => (`${g}${s}`)));
    
  const displayGroups = groups.length > 0 ? groups : FALLBACK_GROUPS.map(g => ({ id: g, name: `Group ${g}` }));
  
  const displaySubjects = subjects.length > 0 ? subjects : Array.from(new Set(CURRICULUM.map(s => s.name))).map(s => ({ id: s, name: s }));

  useEffect(() => {
    const unsubG = onSnapshot(query(collection(db, 'groups')), (snap) => {
      const gs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setGroups(gs);
      if (gs.length > 0 && !groupCode) setGroupCode(gs[0].id);
      else if (gs.length === 0 && !groupCode) setGroupCode(FALLBACK_GROUPS[0]);
    }, (err) => console.log('groups listener error', err));
    
    const unsubS = onSnapshot(query(collection(db, 'subjects')), (snap) => {
      setSubjects(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (err) => console.log('subjects listener error', err));
    
    return () => { unsubG(); unsubS(); };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (role === 'student') {
      if (!/^\d{9}$/.test(studentIdInput)) {
        toast.error("Invalid ID. Please enter exactly 9 digits.");
        return;
      }
      if (academicLevel >= 3 && academicSemester === 2 || academicLevel === 4) {
        if (!academicMajor) {
          toast.error("Please select a major.");
          return;
        }
      }
    }
    
    if (role === 'ta') {
      if (selectedCourses.length === 0 || selectedCourses.length > 3) {
        toast.error("Select between 1 and 3 courses.");
        return;
      }
      if (selectedGroups.length === 0) {
        toast.error("Select at least one group.");
        return;
      }
      if (selectedLevels.length === 0) {
        toast.error("Select at least one academic level.");
        return;
      }
    }

    const fullStudentId = role === 'student' ? studentIdInput : `TA-${user.uid.slice(0, 5)}`;
    setLoading(true);

    try {
      const userEmail = (user?.email || '').trim().toLowerCase();
      console.log(`[Registration] Starting process for ${userEmail}`);
      
      // Check if user is banned
      try {
        const bannedDoc = await getDoc(doc(db, 'banned_users', userEmail));
        if (bannedDoc.exists()) {
          toast.error("Account suspended. Please contact administrator.");
          setLoading(false);
          return;
        }
      } catch (e: any) {
        console.warn("Could not verify ban status, proceeding...", e);
      }

      // Admin check
      const ADMIN_EMAILS = ['mahmoddawoud4@gmail.com', 'mhmodelmowafy940@gmail.com', 'mhmdelmowafy940@gmail.com', 'omarsherif4114@gmail.com'];
      const isUserAdmin = userEmail && ADMIN_EMAILS.includes(userEmail);


      // 1. Create/Update User Profile
      console.log("[Registration] Syncing user profile...");
      const userProfilePayload = {
        uid: user.uid,
        email: user.email || "",
        name: name,
        role: role,
        status: 'approved',
        groupCode: role === 'student' ? groupCode : null,
        level: role === 'student' ? academicLevel : null,
        semester: role === 'student' ? academicSemester : null,
        major: role === 'student' ? academicMajor : null,
        selectedCourses: role === 'ta' ? selectedCourses : [],
        selectedGroups: role === 'ta' ? selectedGroups : [],
        selectedLevels: role === 'ta' ? selectedLevels : [],
        studentIdInput: role === 'student' ? studentIdInput : null,
        fullStudentId: role === 'student' ? fullStudentId : null,
        setupCompleted: true,
        updatedAt: serverTimestamp()
      };
      
      try {
        await setDoc(doc(db, 'users', user.uid), userProfilePayload, { merge: true });
      } catch (e: any) {
        console.error("[Registration] Profile sync failed for UID:", user.uid, "Error:", e.message || e);
        if (e.code === 'permission-denied') {
          toast.error("Profile sync blocked by security. Please check your data.");
        } else {
          toast.error(`Profile error: ${e.message || 'Unknown failure'}`);
        }
        setLoading(false);
        return;
      }

      // 2. Create Student Record (Legacy support for students/admins as students)
      // Only create if the role selected is 'student' OR if the admin SPECIFICALLY chooses to be a student
      if (role === 'student') {
        console.log("[Registration] Creating student record...");
        const finalId = fullStudentId;
        
        try {
          const studentDocRef = doc(db, 'students', finalId);
          const studentDocSnap = await getDoc(studentDocRef);
          
          if (studentDocSnap.exists() && studentDocSnap.data().uid && studentDocSnap.data().uid !== user.uid) {
            toast.error("This Student ID is already registered to another account.");
            setLoading(false);
            return;
          }

          const studentPayload: any = {
            uid: user.uid,
            email: user.email || "",
            name: name,
            studentId: finalId,
            groupCode: groupCode,
            level: academicLevel,
            semester: academicSemester,
            major: academicMajor || null,
            content: '',
            status: isUserAdmin ? 'approved' : 'pending',
            updatedAt: serverTimestamp()
          };

          if (!studentDocSnap.exists() || !studentDocSnap.data().subjects) {
            const studentSubjects = getStudentSubjects(academicLevel, academicSemester, academicMajor);
            const initialSubjectsObject: Record<string, any> = {};
            studentSubjects.forEach(sub => {
              initialSubjectsObject[sub.name] = {
                quizzes: [{ score: 0, maxScore: 10 }],
                assignments: new Array(10).fill(false),
                midterm: 0,
                finalScore: 0,
                attendanceScore: 0,
                attendanceMax: 5,
                assignmentScore: 0,
                assignmentMax: 10,
                hasProject: sub.name.toLowerCase().includes('project'),
                projectScore: 0,
                projectMax: 10
              };
            });
            studentPayload.subjects = initialSubjectsObject;
          }

          await setDoc(studentDocRef, studentPayload, { merge: true });
        } catch (e: any) {
          console.error("[Registration] Student record creation failed for ID:", finalId, "Error:", e.message || e);
          if (e.code === 'permission-denied') {
            toast.error("Security blocked student record creation. Contact admin.");
          } else {
            toast.error(`Registry error: ${e.message || 'Check ID format'}`);
          }
          setLoading(false);
          return;
        }
      }

      let successMessage = "Registration Successful!";
      let description = "Your account is ready.";

      if (isUserAdmin) {
        successMessage = "Welcome Admin! Access granted.";
      } else if (role === 'ta') {
        successMessage = "Professional Profile Created!";
        description = "You can now access your Teaching Assistant hub.";
      } else {
        successMessage = "Student Registration Successful!";
        description = "An admin will verify your account shortly.";
      }
      
      toast.success(successMessage, {
        description: description,
        duration: 8000
      });
      onSuccess();
    } catch (error: any) {
      console.error("[Registration] Fatal Error:", error);
      handleFirestoreError(error, OperationType.WRITE, `registration/${user.uid}`);
      toast.error(error.message || "An unexpected error occurred during registration.");
    } finally {
      setLoading(false);
    }
  };

  const toggleSelection = (item: string, list: string[], setter: (val: string[]) => void, limit?: number) => {
    if (list.includes(item)) {
      setter(list.filter(i => i !== item));
    } else {
      if (limit && list.length >= limit) {
        toast.warning(`Maximum ${limit} items allowed.`);
        return;
      }
      setter([...list, item]);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-surface-container-high/95 backdrop-blur-2xl w-full max-w-xl rounded-2xl border border-outline-variant/30 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 z-10 p-6 border-b border-outline-variant/10 flex justify-between items-center bg-surface-container-high/80 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
              <UserPlus size={24} />
            </div>
            <div>
              <h2 className="text-xl font-headline font-bold text-on-surface">Registration</h2>
              <p className="text-[10px] text-outline uppercase tracking-widest font-bold">
                {step === 1 ? 'Step 1: Choose Role' : `Step 2: ${role === 'student' ? 'Student' : 'TA'} Setup`}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-surface-variant rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>

        {step === 1 ? (
          <div className="p-8 space-y-8 animate-in fade-in slide-in-from-bottom-4">
            <div className="text-center space-y-2">
              <h3 className="text-lg font-bold text-on-surface">Identify Your Academic Role</h3>
              <p className="text-sm text-outline">Select how you will use the Academic Tracker portal.</p>
            </div>
            <div className="flex flex-col gap-4">
              <button
                onClick={() => { setRole('student'); setStep(2); }}
                className="group p-6 rounded-3xl border-2 border-outline-variant/20 hover:border-primary bg-surface-container/50 hover:bg-primary/5 transition-all flex items-center gap-6 text-left w-full"
              >
                <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary group-hover:scale-110 transition-transform flex-shrink-0">
                  <User size={28} />
                </div>
                <div>
                  <p className="font-bold text-on-surface text-lg">Student</p>
                  <p className="text-[10px] text-outline uppercase tracking-widest mt-1">Access My Grades & Profile</p>
                </div>
              </button>
              
              <button
                onClick={() => { setRole('ta'); setStep(2); }}
                className="group p-6 rounded-3xl border-2 border-outline-variant/20 hover:border-secondary bg-surface-container/50 hover:bg-secondary/5 transition-all flex items-center gap-6 text-left w-full"
              >
                <div className="w-14 h-14 rounded-2xl bg-secondary/10 flex items-center justify-center text-secondary group-hover:scale-110 transition-transform flex-shrink-0">
                  <ShieldAlert size={28} />
                </div>
                <div>
                  <p className="font-bold text-on-surface text-lg">Teaching Assistant</p>
                  <p className="text-[10px] text-outline uppercase tracking-widest mt-1">Manage Students & Enter Grades</p>
                </div>
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-6 animate-in slide-in-from-right-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-[10px] font-label font-bold text-secondary uppercase tracking-widest flex items-center gap-2">
                  <User size={12} /> Full Name
                </label>
                <input
                  required
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary transition-all"
                />
              </div>

              {role === 'student' ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-label font-bold text-secondary uppercase tracking-widest flex items-center gap-2">
                        <Hash size={12} /> Student ID
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          required
                          type="text"
                          maxLength={9}
                          value={studentIdInput}
                          onChange={(e) => setStudentIdInput(e.target.value.replace(/\D/g, ''))}
                          placeholder="xxxxxxxxx"
                          className="flex-1 bg-surface-container-low border border-outline-variant/30 rounded-xl px-4 py-3 text-sm font-mono focus:outline-none focus:border-primary transition-all"
                        />
                      </div>
                      <p className="text-[9px] text-outline italic">Enter full 9-digit student ID.</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <label className="text-[10px] font-label font-bold text-secondary uppercase tracking-widest block">Group Code</label>
                        <select
                          value={groupCode}
                          onChange={e => setGroupCode(e.target.value)}
                          className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary"
                        >
                          {displayGroups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                        </select>
                      </div>
                      
                      <div className="space-y-2">
                        <label className="text-[10px] font-label font-bold text-secondary uppercase tracking-widest block">Academic Level</label>
                        <select
                          value={academicLevel}
                          onChange={e => setAcademicLevel(Number(e.target.value))}
                          className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary"
                        >
                          {[1, 2, 3, 4].map(l => <option key={l} value={l}>Level {l}</option>)}
                        </select>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="space-y-2">
                        <label className="text-[10px] font-label font-bold text-secondary uppercase tracking-widest block">Semester</label>
                        <select
                          value={academicSemester}
                          onChange={e => setAcademicSemester(Number(e.target.value))}
                          className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary"
                        >
                          <option value={1}>Semester 1</option>
                          <option value={2}>Semester 2</option>
                        </select>
                      </div>

                      {((academicLevel === 3 && academicSemester === 2) || academicLevel === 4) && (
                        <div className="space-y-2">
                          <label className="text-[10px] font-label font-bold text-secondary uppercase tracking-widest block">Major / Specialization</label>
                          <select
                            value={academicMajor}
                            onChange={e => setAcademicMajor(e.target.value as any)}
                            className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary"
                          >
                            <option value="">Select Major</option>
                            <option value="CS">Computer Science</option>
                            <option value="Cybersecurity">Cybersecurity</option>
                            <option value="AI">Artificial Intelligence</option>
                            <option value="Data Science">Data Science</option>
                            <option value="Information Systems">Information Systems</option>
                          </select>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <label className="text-[10px] font-label font-bold text-secondary uppercase tracking-widest block">Assigned Subjects</label>
                      <span className="text-[10px] font-mono text-outline">{selectedCourses.length}/3 Selected</span>
                    </div>
                    <input
                      type="text"
                      placeholder="Search subjects..."
                      value={subjectSearch}
                      onChange={(e) => setSubjectSearch(e.target.value)}
                      className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 overflow-y-auto max-h-60 p-2 border border-outline-variant/20 rounded-xl bg-surface-container-low">
                      {displaySubjects.filter(c => c.name.toLowerCase().includes(subjectSearch.toLowerCase())).map(course => {
                        const curDetails = CURRICULUM.find(c => c.name === course.name);
                        return (
                          <button
                            key={course.id}
                            type="button"
                            onClick={() => toggleSelection(course.id, selectedCourses, setSelectedCourses, 3)}
                            className={`flex flex-col items-start p-3 rounded-lg border transition-all text-left ${
                              selectedCourses.includes(course.id) ? 'bg-primary text-on-primary border-primary shadow-md' : 'bg-surface-container-high border-outline-variant/10 text-outline hover:bg-surface-variant/50'
                            }`}
                          >
                            <span className="font-bold text-xs">{course.name}</span>
                            {curDetails && (
                              <div className="flex flex-wrap gap-1 mt-1 opacity-80">
                                <span className="text-[8px] bg-black/10 px-1 rounded">L{curDetails.level} S{curDetails.semester}</span>
                                {curDetails.major && <span className="text-[8px] bg-black/10 px-1 rounded truncate max-w-[80px]">{curDetails.major}</span>}
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="space-y-3">
                    <label className="text-[10px] font-label font-bold text-secondary uppercase tracking-widest block">Assigned Levels</label>
                    <div className="flex flex-wrap gap-2 p-3 border border-outline-variant/20 rounded-xl bg-surface-container-low">
                      {[1, 2, 3, 4].map(level => (
                        <button
                          key={level}
                          type="button"
                          onClick={() => toggleSelection(level as any, selectedLevels as any, setSelectedLevels as any, 4)}
                          className={`px-3 py-2 flex items-center justify-center rounded-lg border text-[10px] font-bold transition-all ${
                            selectedLevels.includes(level) ? 'bg-primary text-on-primary border-primary' : 'bg-surface-container-high border-outline-variant/10 text-outline'
                          }`}
                        >
                          Level {level}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-3">
                    <label className="text-[10px] font-label font-bold text-secondary uppercase tracking-widest block">Assigned Groups</label>
                    <div className="flex flex-wrap gap-2 overflow-y-auto max-h-40 p-3 border border-outline-variant/20 rounded-xl bg-surface-container-low">
                      {displayGroups.map(g => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => toggleSelection(g.id, selectedGroups, setSelectedGroups, 10)}
                          className={`px-3 py-2 flex items-center justify-center rounded-lg border text-[10px] font-bold transition-all ${
                            selectedGroups.includes(g.id) ? 'bg-secondary text-on-secondary border-secondary' : 'bg-surface-container-high border-outline-variant/10 text-outline'
                          }`}
                        >
                          {g.name}
                        </button>
                      ))}
                    </div>
                    <p className="text-[9px] text-outline italic">Select all groups you are responsible for.</p>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-4 flex gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="flex-1 bg-surface-container text-on-surface py-4 rounded-xl font-bold text-xs hover:bg-surface-container-highest transition-all"
              >
                Back to Role Selection
              </button>
              <button
                disabled={loading}
                type="submit"
                className={`flex-[2] py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] disabled:opacity-50 shadow-lg ${
                  role === 'student' ? 'bg-primary text-on-primary shadow-primary/20' : 'bg-secondary text-on-secondary shadow-secondary/20'
                }`}
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <CheckCircle2 size={20} />
                    <span>Complete Setup</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

