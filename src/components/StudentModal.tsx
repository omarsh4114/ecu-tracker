import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, Save, ChevronDown, ChevronUp, CheckCircle2, BarChart2, Sparkles, ShieldCheck, Eye, ShieldAlert } from 'lucide-react';
import { db, doc, getDoc, setDoc, updateDoc, addDoc, collection, serverTimestamp, OperationType, handleFirestoreError, onSnapshot } from '../firebase';
import { useAuth } from './AuthProvider';
import { toast } from 'sonner';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, PieChart, Pie } from 'recharts';
import { getStudentSubjects } from '../data/curriculum';

interface Entry {
  score: number;
  maxScore: number;
}

interface SubjectRecord {
  assignments: boolean[];
  quizzes: Entry[];
  midterm: number;
  attendanceScore: number;
  attendanceMax: number;
  assignmentScore: number;
  assignmentMax: number;
  quizMax: number;
  hasProject: boolean;
  projectScore: number;
  projectMax: number;
  finalScore: number;
}

interface StudentData {
  uid: string;
  email?: string;
  name: string;
  studentId: string;
  department?: string;
  groupCode?: string | null;
  level?: number;
  semester?: number;
  major?: string | null;
  elective?: string;
  subjects?: Record<string, SubjectRecord>;
  content?: string;
  status?: 'pending' | 'approved';
}

interface StudentModalProps {
  student: { name: string; id: string };
  onClose: () => void;
}

export default function StudentModal({ student, onClose }: StudentModalProps) {
  const { user, profile } = useAuth();
  const [data, setData] = useState<StudentData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [expandedSubject, setExpandedSubject] = useState<string | null>(null);
  const [dbSubjects, setDbSubjects] = useState<any[]>([]);

  // Use roles from profile
  const isAdmin = profile?.role === 'admin';
  const isTA = profile?.role === 'ta';
  
  // Privacy
  const isRegistered = !!data?.uid;
  const isOwner = isAdmin; // Only admin starts as "owner" of everything for now
  
  // New combined permission logic
  const canEditGrades = isAdmin || isTA;
  // If TA, can only edit assigned courses AND matching groups
  const canEditSubject = (subjectName: string) => {
    if (isAdmin) return true;
    if (isTA) {
      const taCourses = profile?.selectedCourses || [];
      const taGroups = profile?.selectedGroups || [];
      
      const subjectObj = dbSubjects.find(s => s.name === subjectName);
      const subjectId = subjectObj ? subjectObj.id : subjectName;
      
      const isAssignedCourse = taCourses.includes(subjectId) || taCourses.includes(subjectName);
      const isAssignedGroup = taGroups.includes(data?.groupCode || '');
      return isAssignedCourse && isAssignedGroup;
    }
    return false;
  };

  const validateScore = (score: number, max: number) => {
    return Math.max(0, Math.min(score, max));
  };

  const canView = isAdmin || isTA || (user && isRegistered && data?.uid === user.uid) || (user && !isRegistered);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'subjects'), (snap) => {
      setDbSubjects(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (err) => console.log(err));
    return () => unsub();
  }, []);

  useEffect(() => {
    if (dbSubjects.length === 0) {
      // Just set loading to false and continue with no subjects, handling offline/unseeded gracefully
      setLoading(false);
      // We can also create a basic fallback if really needed, but let's just use empty subjects for now
      // Or maybe fallback subjects?
    }

    const fetchData = async () => {
      try {
        const docRef = doc(db, 'students', student.id);
        const docSnap = await getDoc(docRef);
        
        const existingData = docSnap.exists() ? docSnap.data() as StudentData : null;
        
        const elective = existingData?.elective || '';

        // Fallback static subjects if db is empty, matching what we generated in RegisterModal
        const currentSubjects = dbSubjects.length > 0 ? dbSubjects : ['Programming 2', 'Math 2', 'OR (Operations Research)', 'Logic', 'Ethical', 'Report', 'Probability'].map(s => ({ id: s, name: s, hasProject: s !== 'Ethical' && s !== 'Report' }));

        const initialSubjects: Record<string, SubjectRecord> = {};
        currentSubjects.forEach(s => {
          const isProjectSubject = s.type === 'elective' || s.hasProject;
          initialSubjects[s.id] = { 
            assignments: new Array(10).fill(false), 
            quizzes: [{ score: 0, maxScore: 10 }],
            midterm: 0,
            attendanceScore: 0,
            attendanceMax: 5,
            assignmentScore: 0,
            assignmentMax: 10,
            quizMax: 25,
            hasProject: isProjectSubject,
            projectScore: 0,
            projectMax: 10,
            finalScore: 0
          };
        });

        if (existingData) {
          // Ensure structure is correct for the student's assigned subjects
          const mergedSubjects: Record<string, SubjectRecord> = {};
          if (existingData.subjects && Object.keys(existingData.subjects).length > 0) {
            Object.keys(existingData.subjects).forEach(s => {
              const sub = existingData.subjects![s];
              const defaultStructure = initialSubjects[s] || {
                assignments: new Array(10).fill(false), 
                quizzes: [{ score: 0, maxScore: 10 }],
                midterm: 0,
                attendanceScore: 0,
                attendanceMax: 5,
                assignmentScore: 0,
                assignmentMax: 10,
                quizMax: 25,
                hasProject: false,
                projectScore: 0,
                projectMax: 10,
                finalScore: 0
              };
              
              mergedSubjects[s] = {
                assignments: sub.assignments?.length === 10 ? sub.assignments : defaultStructure.assignments,
                quizzes: sub.quizzes || defaultStructure.quizzes,
                midterm: sub.midterm ?? 0,
                attendanceScore: sub.attendanceScore ?? 0,
                attendanceMax: sub.attendanceMax ?? 5,
                assignmentScore: sub.assignmentScore ?? 0,
                assignmentMax: sub.assignmentMax ?? 10,
                quizMax: sub.quizMax || 25,
                hasProject: sub.hasProject ?? defaultStructure.hasProject,
                projectScore: sub.projectScore ?? 0,
                projectMax: sub.projectMax ?? 10,
                finalScore: sub.finalScore ?? 0
              };
            });
          } else {
            // Fallback for students with no subjects
            const studentSubjects = getStudentSubjects(existingData.level || 1, existingData.semester || 1, existingData.major || undefined);
            
            if (studentSubjects.length > 0) {
              studentSubjects.forEach(sub => {
                mergedSubjects[sub.name] = {
                  assignments: new Array(10).fill(false),
                  quizzes: [{ score: 0, maxScore: 10 }],
                  midterm: 0,
                  attendanceScore: 0,
                  attendanceMax: 5,
                  assignmentScore: 0,
                  assignmentMax: 10,
                  quizMax: 25,
                  hasProject: sub.name.toLowerCase().includes('project'),
                  projectScore: 0,
                  projectMax: 10,
                  finalScore: 0
                };
              });
            } else {
               Object.assign(mergedSubjects, initialSubjects);
            }
          }
          setData({ ...existingData, subjects: mergedSubjects });
        } else {
          setData({
            uid: '',
            name: student.name,
            studentId: student.id,
            elective: elective,
            subjects: initialSubjects,
            content: ''
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `students/${student.id}`);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [student.id, dbSubjects]); // Add dbSubjects back

  const handleSave = async () => {
    if (!user || !canEditGrades) return;
    setSaving(true);
    try {
      const docRef = doc(db, 'students', student.id);
      const payload = {
        ...data,
        uid: data?.uid || user.uid,
        email: data?.email || user.email,
        status: data?.status || (isAdmin ? 'approved' : 'pending'),
        updatedAt: serverTimestamp()
      };
      
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const oldData = docSnap.data();
        await updateDoc(docRef, payload as any);
        
        // Audit log
        await addDoc(collection(db, 'auditLogs'), {
          action: 'grade_update',
          actorUid: user.uid,
          actorRole: profile?.role,
          targetStudentId: student.id,
          oldValue: oldData.subjects || {},
          newValue: payload.subjects || {},
          timestamp: serverTimestamp()
        });
      } else {
        await setDoc(docRef, payload as any);
      }
      toast.success(isAdmin ? "Data saved successfully!" : "Data updated. Changes logged.");
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `students/${student.id}`);
      toast.error("Failed to save changes.");
    } finally {
      setSaving(false);
    }
  };

  const approveStudent = async () => {
    if (!isAdmin) return;
    setSaving(true);
    try {
      const docRef = doc(db, 'students', student.id);
      await updateDoc(docRef, { status: 'approved' });
      
      // Sync their profile in users table so they can login
      if (data?.uid) {
        try {
          await updateDoc(doc(db, 'users', data.uid), {
            status: 'approved',
            updatedAt: serverTimestamp()
          });
        } catch(e) {
          console.warn("User profile sync warning:", e);
        }
      }

      setData(prev => prev ? { ...prev, status: 'approved' } : null);
      
      // Send email notification
      if (data?.email) {
        try {
          const response = await fetch('/api/send-approval-email', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: data.email,
              name: data.name,
              studentId: student.id,
              type: 'approval',
              baseUrl: window.location.origin
            })
          });
          
          const result = await response.json();
          
          if (response.ok) {
            toast.success("Student approved and notification email sent!");
          } else {
            toast.warning(`Approved, but email failed: ${result.message || 'Check Gmail Settings'}`);
          }
        } catch (emailError) {
          console.error("Failed to send email:", emailError);
          toast.warning("Student approved, but email service is unreachable.");
        }
      } else {
        toast.success("Student approved! (No email address found to notify)");
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `students/${student.id}`);
      toast.error("Failed to approve student.");
    } finally {
      setSaving(false);
    }
  };

  const resendEmail = async () => {
    if (!isAdmin || !data?.email) return;
    setSaving(true);
    try {
      const response = await fetch('/api/send-approval-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: data.email,
          name: data.name,
          studentId: student.id,
          type: 'approval',
          baseUrl: window.location.origin
        })
      });
      
      const result = await response.json();
      if (response.ok) {
        toast.success("Approval email resent successfully!");
      } else {
        toast.error(`Failed to resend: ${result.message}`);
      }
    } catch (error) {
      toast.error("Could not connect to email service.");
    } finally {
      setSaving(false);
    }
  };

  const toggleAssignment = (subject: string, index: number) => {
    if (!canEditSubject(subject)) return;
    setData(prev => {
      if (!prev) return prev;
      const subjects = { ...prev.subjects };
      if (!subjects[subject]) return prev;
      
      const assignments = [...subjects[subject].assignments];
      assignments[index] = !assignments[index];
      subjects[subject] = { ...subjects[subject], assignments };
      return { ...prev, subjects };
    });
  };

  const updateQuiz = (subject: string, index: number, field: 'score' | 'maxScore', value: number) => {
    if (!canEditSubject(subject)) return;
    setData(prev => {
      if (!prev) return prev;
      const subjects = { ...prev.subjects };
      if (!subjects[subject]) return prev;

      const quizzes = [...subjects[subject].quizzes];
      let finalValue = value;
      
      if (field === 'maxScore') {
        // Enforce 5 or 10 as options
        const newMax = Math.max(5, Math.min(value, 15)); // Basic clamp, but UI select will handle 5/10
        quizzes[index] = { ...quizzes[index], maxScore: newMax };
        // Clamping current score to new max
        if (quizzes[index].score > newMax) {
          quizzes[index].score = newMax;
        }
      } else {
        const maxLimit = quizzes[index].maxScore || 10;
        finalValue = Math.max(0, Math.min(finalValue, maxLimit));
        quizzes[index] = { ...quizzes[index], score: finalValue };
      }

      subjects[subject] = { ...subjects[subject], quizzes };
      return { ...prev, subjects };
    });
  };

  const updateMidterm = (subject: string, value: number) => {
    if (!canEditSubject(subject)) return;
    const finalValue = Math.max(0, Math.min(value, 20)); // Limit to 20
    setData(prev => {
      if (!prev) return prev;
      const subjects = { ...prev.subjects };
      if (!subjects[subject]) return prev;

      subjects[subject] = { ...subjects[subject], midterm: finalValue };
      return { ...prev, subjects };
    });
  };

  const updateAcademicField = (subject: string, field: keyof SubjectRecord, value: number | boolean, max?: number) => {
    if (!canEditSubject(subject)) return;
    let finalValue = value;
    if (typeof value === 'number' && max !== undefined) {
      finalValue = Math.max(0, Math.min(value, max));
    }
    setData(prev => {
      if (!prev) return prev;
      const subjects = { ...prev.subjects || {} };
      if (!subjects[subject]) return prev;

      subjects[subject] = { ...subjects[subject], [field]: finalValue };
      return { ...prev, subjects };
    });
  };

  const addQuiz = (subject: string) => {
    if (!canEditSubject(subject)) return;
    setData(prev => {
      if (!prev || !prev.subjects) return prev;
      const subjects = { ...prev.subjects };
      if (!subjects[subject]) return prev;
      
      // Limit to 5 quizzes maximum
      if (subjects[subject].quizzes.length >= 5) {
        toast.error("Maximum 5 quizzes allowed per subject");
        return prev;
      }
      
      const quizzes = [...subjects[subject].quizzes, { score: 0, maxScore: 10 }];
      subjects[subject] = { ...subjects[subject], quizzes };
      return { ...prev, subjects };
    });
  };

  const removeQuiz = (subject: string, index: number) => {
    if (!canEditSubject(subject)) return;
    setData(prev => {
      if (!prev || !prev.subjects) return prev;
      const subjects = { ...prev.subjects };
      if (!subjects[subject]) return prev;
      
      const quizzes = subjects[subject].quizzes.filter((_, i) => i !== index);
      subjects[subject] = { ...subjects[subject], quizzes };
      return { ...prev, subjects };
    });
  };

  const calculateSubjectTotal = (subjectData: SubjectRecord) => {
    // Component 1: Year Work (Target Total: 60)
    // Component 2: Final Exam (Fixed: 40)
    // Combined Total: 100
    
    const midterm = subjectData.midterm || 0;
    const attendanceWeight = subjectData.attendanceMax || 5;
    const assignmentWeight = subjectData.assignmentMax || 10;
    const projectWeight = subjectData.hasProject ? (subjectData.projectMax || 10) : 0;
    const quizWeight = subjectData.quizMax || 25;
    const finalScore = subjectData.finalScore || 0;
    
    // Scale scores to their weights
    const attendance = (subjectData.attendanceScore / (attendanceWeight || 1)) * attendanceWeight;
    const assignment = (subjectData.assignmentScore / (assignmentWeight || 1)) * assignmentWeight;
    const project = subjectData.hasProject ? (subjectData.projectScore / (projectWeight || 1)) * projectWeight : 0;
    
    let quizPoints = 0;
    if (subjectData.quizzes.length > 0) {
      const avgPercent = subjectData.quizzes.reduce((acc, q) => acc + (q.score / (q.maxScore || 1)), 0) / subjectData.quizzes.length;
      quizPoints = avgPercent * quizWeight;
    }
    
    const workTotal = midterm + attendance + assignment + project + quizPoints;
    const clampedWorkTotal = Math.min(workTotal, 60);
    const total = clampedWorkTotal + finalScore;
    
    const configTotal = 20 + attendanceWeight + assignmentWeight + quizWeight + projectWeight;
    
    return {
      quizzes: quizPoints,
      quizWeight,
      midterm,
      assignments: assignment,
      assignmentWeight,
      attendance,
      attendanceWeight,
      project,
      projectWeight,
      workTotal: clampedWorkTotal,
      finalScore,
      total: Math.min(total, 100),
      configTotal,
      hasProject: subjectData.hasProject
    };
  };

  const calculateOverallGPA = () => {
    if (!data?.subjects) return "0.00";
    const subjects = Object.values(data.subjects) as SubjectRecord[];
    if (subjects.length === 0) return "0.00";

    let totalPoints = 0;
    subjects.forEach(s => {
      const { total } = calculateSubjectTotal(s);
      // Grading Scale out of 100:
      // A (90%+) -> 90+
      // A- (85%+) -> 85+
      // B+ (80%+) -> 80+
      // B (75%+) -> 75+
      // B- (70%+) -> 70+
      // C+ (65%+) -> 65+
      // C (60%+) -> 60+
      
      const percentage = (total / 100) * 100;
      
      if (percentage >= 90) totalPoints += 4.0;
      else if (percentage >= 85) totalPoints += 3.7;
      else if (percentage >= 80) totalPoints += 3.3;
      else if (percentage >= 75) totalPoints += 3.0;
      else if (percentage >= 70) totalPoints += 2.7;
      else if (percentage >= 65) totalPoints += 2.3;
      else if (percentage >= 60) totalPoints += 2.0;
      else totalPoints += 0;
    });

    return (totalPoints / subjects.length).toFixed(2);
  };

  if (loading) return null;

  const getChartData = (subject: string) => {
    const subjectData = data?.subjects?.[subject];
    if (!subjectData) return [];
    
    return [
      ...subjectData.quizzes.map((q, i) => ({
        name: `Q${i + 1}`,
        score: (q.score / q.maxScore) * 100,
        type: 'Quiz'
      })),
      {
        name: 'Midterm',
        score: (subjectData.midterm / 20) * 100,
        type: 'Exam'
      },
      {
        name: 'Final',
        score: (subjectData.finalScore / 40) * 100,
        type: 'Exam'
      }
    ];
  };

  if (!canView && isRegistered) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
        <div className="bg-surface-container p-10 rounded-2xl border border-error/20 text-center space-y-4">
          <div className="w-16 h-16 bg-error/10 text-error rounded-full flex items-center justify-center mx-auto">
            <X size={32} />
          </div>
          <h2 className="text-xl font-headline font-bold text-on-surface">Access Denied</h2>
          <p className="text-sm text-outline max-w-xs">
            This record is private. Only the owner or an administrator can view these academic details.
          </p>
          <button onClick={onClose} className="px-6 py-2 bg-primary text-on-primary rounded-xl font-bold">
            Close
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/60 backdrop-blur-sm">
      <div className="bg-surface-container-high/95 backdrop-blur-2xl w-full max-w-3xl rounded-2xl border border-outline-variant/30 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-6 border-b border-outline-variant/10 flex justify-between items-center bg-surface-container-high/50 backdrop-blur-sm">
          <div className="flex-1 mr-4">
            {isAdmin ? (
              <div className="space-y-1">
                <input
                  type="text"
                  value={data?.name || ''}
                  onChange={e => setData(prev => prev ? { ...prev, name: e.target.value } : null)}
                  className="text-2xl font-headline font-bold text-primary bg-surface-container-low border border-primary/20 rounded-lg px-3 py-1 w-full focus:outline-none focus:border-primary"
                  placeholder="Student Name"
                />
            <div className="flex flex-col gap-0.5">
              <p className="text-xs font-mono text-outline uppercase">Student ID: {student.id}</p>
              {(data?.level || data?.semester) && (
                <div className="flex items-center gap-2 mt-1">
                  {data?.level && <span className="px-2 py-0.5 bg-surface-container-highest text-outline text-[10px] font-bold rounded-md border border-outline-variant/10">Level {data.level}</span>}
                  {data?.semester && <span className="px-2 py-0.5 bg-surface-container-highest text-outline text-[10px] font-bold rounded-md border border-outline-variant/10">Semester {data.semester}</span>}
                  {data?.major && <span className="px-2 py-0.5 bg-accent/10 text-accent text-[10px] font-bold rounded-md">{data.major}</span>}
                </div>
              )}
              <div className="flex items-center gap-2 mt-1">
                {data?.status === 'approved' && (
                  <span className="px-2 py-0.5 bg-success/20 text-success text-[10px] font-bold rounded-md">ACTIVE</span>
                )}
              </div>
            </div>
              </div>
            ) : (
              <>
                <h2 className="text-2xl font-headline font-bold text-primary">{data?.name || student.name}</h2>
            <div className="flex flex-col gap-0.5">
              <p className="text-xs font-mono text-outline uppercase">Student ID: {student.id}</p>
              {(data?.level || data?.semester) && (
                <div className="flex items-center gap-2 mt-1">
                  {data?.level && <span className="px-2 py-0.5 bg-surface-container-highest text-outline text-[10px] font-bold rounded-md border border-outline-variant/10">Level {data.level}</span>}
                  {data?.semester && <span className="px-2 py-0.5 bg-surface-container-highest text-outline text-[10px] font-bold rounded-md border border-outline-variant/10">Semester {data.semester}</span>}
                  {data?.major && <span className="px-2 py-0.5 bg-accent/10 text-accent text-[10px] font-bold rounded-md">{data.major}</span>}
                </div>
              )}
              <div className="flex items-center gap-2 mt-1">
                {data?.status === 'approved' && (
                  <span className="px-2 py-0.5 bg-success/20 text-success text-[10px] font-bold rounded-md">ACTIVE</span>
                )}
              </div>
            </div>
              </>
            )}
          </div>
          <button onClick={onClose} className="p-2 hover:bg-surface-variant rounded-full transition-colors">
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Permission State Indicator */}
          <div className={`p-4 rounded-3xl flex flex-col sm:flex-row items-center justify-between border transition-all ${
            isAdmin || isTA 
              ? 'bg-primary/5 border-primary/20 shadow-lg shadow-primary/5' 
              : 'bg-secondary/5 border-secondary/20 shadow-lg shadow-secondary/5'
          }`}>
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-inner ${
                isAdmin || isTA ? 'bg-primary/20 text-primary' : 'bg-secondary/20 text-secondary'
              }`}>
                {isAdmin || isTA ? <ShieldCheck size={24} /> : <Eye size={24} />}
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-outline mb-0.5">Control Authority</p>
                <div className="flex items-center gap-2">
                  <p className={`text-sm font-black tracking-tight ${isAdmin || isTA ? 'text-primary' : 'text-secondary'}`}>
                    {isAdmin ? 'ADMINISTRATIVE PRIVILEGE' : (isTA ? 'TA PROFESSIONAL WORKSPACE' : 'READ-ONLY ACADEMIC PORTAL')}
                  </p>
                  {isAdmin && <Sparkles size={14} className="text-primary animate-pulse" />}
                </div>
              </div>
            </div>
            
            <div className="mt-4 sm:mt-0 flex items-center gap-2 bg-surface-container-highest/50 px-4 py-2 rounded-2xl border border-outline-variant/10">
              {isAdmin || isTA ? (
                <>
                  <div className="w-2 h-2 rounded-full bg-success animate-pulse" />
                  <span className="text-[10px] font-black text-success uppercase tracking-widest">Live Management Active</span>
                </>
              ) : (
                <>
                  <ShieldAlert size={14} className="text-warning" />
                  <span className="text-[10px] font-black text-warning uppercase tracking-widest">Entry Restricted</span>
                </>
              )}
            </div>
          </div>

          {/* Overall Performance Summary Chart */}
          <div className="bg-surface-container-low p-6 rounded-2xl border border-outline-variant/20 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles size={16} className="text-primary" />
                <h3 className="text-[10px] font-label font-bold text-secondary uppercase tracking-widest">Academic Overview (All Subjects)</h3>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-primary" />
                <span className="text-[10px] font-bold text-outline uppercase">Academic Standing / 100</span>
              </div>
            </div>
            
            <div className="h-64 w-full bg-surface-container-highest/5 rounded-xl p-2">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="80%" data={Object.entries(data?.subjects || {}).map(([id, s]) => {
                  const subjectName = dbSubjects.find(sub => sub.id === id)?.name || id;
                  return {
                    subject: subjectName.length > 10 ? subjectName.substring(0, 8) + '..' : subjectName,
                    fullName: subjectName,
                    score: calculateSubjectTotal(s).total
                  };
                })}>
                  <PolarGrid stroke="#ffffff10" />
                  <PolarAngleAxis 
                    dataKey="subject" 
                    tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 'bold' }} 
                  />
                  <PolarRadiusAxis 
                    angle={30} 
                    domain={[0, 100]} 
                    tick={false}
                    axisLine={false}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#1e293b', 
                      border: '1px solid #ffffff10',
                      borderRadius: '12px',
                      fontSize: '11px',
                      color: '#fff'
                    }}
                    formatter={(value: any, name: any, props: any) => [`${parseFloat(value).toFixed(1)} / 100`, props.payload.fullName]}
                  />
                  <Radar
                    name="Score"
                    dataKey="score"
                    stroke="#3b82f6"
                    fill="#3b82f6"
                    fillOpacity={0.5}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
            
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              <div className="bg-surface-container p-3 rounded-xl border border-outline-variant/10 text-center">
                <p className="text-[9px] font-bold text-outline uppercase mb-1">GPA (Est.)</p>
                <div className="flex items-baseline justify-center mb-1">
                  <span className="text-xl font-black text-primary">{calculateOverallGPA()}</span>
                  <span className="text-[9px] font-bold text-outline ml-0.5">/ 4.0</span>
                </div>
              </div>
              <div className="bg-surface-container p-3 rounded-xl border border-outline-variant/10 text-center">
                <p className="text-[9px] font-bold text-outline uppercase mb-1">Subjects</p>
                <p className="text-xl font-black text-on-surface">{Object.keys(data?.subjects || {}).length}</p>
              </div>
              <div className="bg-surface-container p-3 rounded-xl border border-outline-variant/10 text-center">
                <p className="text-[9px] font-bold text-outline uppercase mb-1">Total Pts</p>
                <p className="text-xl font-black text-secondary">
                  {Object.values(data?.subjects || {}).reduce((acc, s) => acc + calculateSubjectTotal(s).total, 0).toFixed(0)}
                </p>
              </div>
              <div className="bg-surface-container p-3 rounded-xl border border-outline-variant/10 text-center">
                <p className="text-[9px] font-bold text-outline uppercase mb-1">Status</p>
                <p className={`text-[10px] font-black mt-2 inline-block px-2 py-0.5 rounded-md ${
                  calculateOverallGPA() >= '3.00' ? 'bg-success/20 text-success' : 'bg-warning/20 text-warning'
                }`}>
                  {calculateOverallGPA() >= '3.00' ? 'EXCELLENT' : 'STABLE'}
                </p>
              </div>
            </div>
          </div>

          {Object.keys(data?.subjects || {})
            .filter(subject => {
              if (isAdmin) return true;
              if (isTA) {
                // Professional TA View: Only see subjects you are assigned to
                const taCourses = profile?.selectedCourses || [];
                const isAssignedCourse = taCourses.includes(subject);
                return isAssignedCourse;
              }
              return true; // Students see all their own subjects
            })
            .map(subject => (
            <div key={subject} className="border border-outline-variant/10 rounded-xl overflow-hidden">
              <button 
                onClick={() => setExpandedSubject(expandedSubject === subject ? null : subject)}
                className="w-full flex items-center justify-between p-4 bg-surface-container hover:bg-surface-container-high transition-colors"
              >
                <span className="font-headline font-bold text-on-surface">{dbSubjects.find(s => s.id === subject)?.name || subject}</span>
                {expandedSubject === subject ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
              </button>

              {expandedSubject === subject && (
                <div className="p-4 bg-surface-container space-y-8">
                  {/* Performance Charts */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {/* Linear Performance Chart */}
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <BarChart2 size={14} className="text-primary" />
                        <h4 className="text-[10px] font-label font-bold text-secondary uppercase tracking-widest">Component Percentages</h4>
                      </div>
                      <div className="h-48 w-full bg-surface-container-low rounded-xl p-4 border border-outline-variant/10">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={getChartData(subject)}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                            <XAxis 
                              dataKey="name" 
                              axisLine={false} 
                              tickLine={false} 
                              tick={{ fill: '#94a3b8', fontSize: 10 }} 
                            />
                            <YAxis 
                              hide 
                              domain={[0, 100]} 
                            />
                            <Tooltip 
                              cursor={{ fill: '#ffffff05' }}
                              contentStyle={{ 
                                backgroundColor: '#1e293b', 
                                border: '1px solid #ffffff10',
                                borderRadius: '8px',
                                fontSize: '10px'
                              }}
                            />
                            <Bar dataKey="score" radius={[4, 4, 0, 0]}>
                              {getChartData(subject).map((entry, index) => (
                                <Cell 
                                  key={`cell-${index}`} 
                                  fill={entry.type === 'Exam' ? '#89ceff' : '#3b82f6'} 
                                  fillOpacity={0.8}
                                />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* Weight Distribution Pie Chart */}
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <Sparkles size={14} className="text-secondary" />
                        <h4 className="text-[10px] font-label font-bold text-secondary uppercase tracking-widest">Points Breakdown (/100)</h4>
                      </div>
                      <div className="h-48 w-full bg-surface-container-low rounded-xl p-4 border border-outline-variant/10 flex items-center justify-center relative">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={[
                                { name: 'Final Exam', value: calculateSubjectTotal(data!.subjects![subject]).finalScore, fill: '#8b5cf6' },
                                { name: 'Midterm', value: calculateSubjectTotal(data!.subjects![subject]).midterm, fill: '#3b82f6' },
                                { name: 'Quizzes', value: calculateSubjectTotal(data!.subjects![subject]).quizzes, fill: '#60a5fa' },
                                { name: 'Assignments', value: calculateSubjectTotal(data!.subjects![subject]).assignments, fill: '#93c5fd' },
                                { name: 'Attendance', value: calculateSubjectTotal(data!.subjects![subject]).attendance, fill: '#bfdbfe' },
                                ...(calculateSubjectTotal(data!.subjects![subject]).hasProject ? [{ name: 'Project', value: calculateSubjectTotal(data!.subjects![subject]).project, fill: '#818cf8' }] : [])
                              ]}
                              innerRadius={45}
                              outerRadius={65}
                              paddingAngle={5}
                              dataKey="value"
                            />
                            <Tooltip 
                              contentStyle={{ 
                                backgroundColor: '#1e293b', 
                                border: '1px solid #ffffff10',
                                borderRadius: '8px',
                                fontSize: '10px'
                              }}
                              formatter={(value: any) => [`${parseFloat(value).toFixed(1)} Pts`]}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="absolute flex flex-col items-center pointer-events-none">
                          <span className="text-[10px] font-black text-on-surface">{calculateSubjectTotal(data!.subjects![subject]).total.toFixed(0)}</span>
                          <span className="text-[8px] text-outline">/ 100</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Grading Configuration */}
                  <div className="bg-surface-container-low p-5 rounded-2xl border border-outline-variant/20 space-y-5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <BarChart2 size={16} className="text-primary" />
                        <h4 className="text-[10px] font-bold text-primary uppercase tracking-widest">Grading Configuration</h4>
                      </div>
                      <div className={`text-[9px] font-black px-2 py-1 rounded-md transition-colors ${
                        calculateSubjectTotal(data!.subjects![subject]).configTotal === 60 
                          ? 'bg-success/20 text-success' 
                          : 'bg-warning/20 text-warning'
                      }`}>
                        Total Weight: {calculateSubjectTotal(data!.subjects![subject]).configTotal}/60
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {/* Assignment Weight */}
                      <div className="space-y-1.5">
                        <label className="text-[9px] text-secondary font-bold uppercase tracking-tighter">Assignment Weight</label>
                        <select
                          disabled={!canEditSubject(subject)}
                          value={data?.subjects?.[subject]?.assignmentMax || 10}
                          onChange={e => updateAcademicField(subject, 'assignmentMax', parseInt(e.target.value))}
                          className="w-full bg-surface-container-highest border border-outline-variant/10 rounded-lg px-2 py-1 text-[10px] font-bold focus:outline-none focus:border-primary/50"
                        >
                          {[0, 5, 10, 15, 20].map(v => <option key={v} value={v}>{v} Pts</option>)}
                        </select>
                      </div>

                      {/* Attendance Weight */}
                      <div className="space-y-1.5">
                        <label className="text-[9px] text-secondary font-bold uppercase tracking-tighter">Attendance Weight</label>
                        <select
                          disabled={!canEditSubject(subject)}
                          value={data?.subjects?.[subject]?.attendanceMax || 5}
                          onChange={e => updateAcademicField(subject, 'attendanceMax', parseInt(e.target.value))}
                          className="w-full bg-surface-container-highest border border-outline-variant/10 rounded-lg px-2 py-1 text-[10px] font-bold focus:outline-none focus:border-primary/50"
                        >
                          {[0, 5, 10, 15].map(v => <option key={v} value={v}>{v} Pts</option>)}
                        </select>
                      </div>

                      {/* Quiz Weight */}
                      <div className="space-y-1.5">
                        <label className="text-[9px] text-secondary font-bold uppercase tracking-tighter">Quiz Weight</label>
                        <select
                          disabled={!canEditSubject(subject)}
                          value={data?.subjects?.[subject]?.quizMax || 25}
                          onChange={e => updateAcademicField(subject, 'quizMax', parseInt(e.target.value))}
                          className="w-full bg-surface-container-highest border border-outline-variant/10 rounded-lg px-2 py-1 text-[10px] font-bold focus:outline-none focus:border-primary/50"
                        >
                          {[5, 10, 15, 20, 25, 30, 35, 40].map(v => <option key={v} value={v}>{v} Pts</option>)}
                        </select>
                      </div>

                      {/* Project Toggle/Weight */}
                      <div className="space-y-1.5">
                        <label className="text-[9px] text-secondary font-bold uppercase tracking-tighter">Project (Optional)</label>
                        <div className="flex gap-1">
                          <button
                            disabled={!canEditSubject(subject)}
                            onClick={() => updateAcademicField(subject, 'hasProject', !data?.subjects?.[subject]?.hasProject)}
                            className={`px-2 py-1 rounded-lg text-[9px] font-black border transition-colors ${
                              data?.subjects?.[subject]?.hasProject 
                                ? 'bg-primary/20 border-primary text-primary' 
                                : 'bg-surface-container-highest border-outline-variant/20 text-outline'
                            }`}
                          >
                            {data?.subjects?.[subject]?.hasProject ? 'ON' : 'OFF'}
                          </button>
                          {data?.subjects?.[subject]?.hasProject && (
                            <select
                              disabled={!canEditSubject(subject)}
                              value={data?.subjects?.[subject]?.projectMax || 10}
                              onChange={e => updateAcademicField(subject, 'projectMax', parseInt(e.target.value))}
                              className="flex-1 bg-surface-container-highest border border-outline-variant/10 rounded-lg px-2 py-1 text-[10px] font-bold focus:outline-none"
                            >
                              {[5, 10, 15, 20].map(v => <option key={v} value={v}>{v} Pts</option>)}
                            </select>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Quizzes List */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="text-[10px] font-label font-bold text-secondary uppercase tracking-widest">Individual Quizzes</h4>
                      {canEditSubject(subject) && (data?.subjects?.[subject]?.quizzes?.length || 0) < 5 && (
                        <button 
                          onClick={() => addQuiz(subject)}
                          className="text-[10px] font-bold text-primary flex items-center gap-1 hover:brightness-110 px-3 py-1 bg-primary/10 rounded-lg"
                        >
                          <Plus size={12} /> Add Quiz
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {data?.subjects?.[subject]?.quizzes.map((quiz, i) => (
                        <div key={i} className="flex items-center gap-3 bg-surface-container-low p-3 rounded-xl border border-outline-variant/20 group">
                          <span className="text-[9px] font-black text-outline uppercase">Quiz {i + 1}</span>
                          <div className="flex-1 flex items-center gap-2">
                            <input 
                              type="number"
                              disabled={!canEditSubject(subject)}
                              value={quiz.score}
                              min={0}
                              max={quiz.maxScore}
                              onChange={e => updateQuiz(subject, i, 'score', parseFloat(e.target.value) || 0)}
                              className="w-14 bg-surface-container-highest border border-outline-variant/20 rounded-lg px-2 py-1 text-xs text-center font-bold focus:border-primary/50 outline-none"
                            />
                            <span className="text-outline text-xs">/</span>
                            <select
                              disabled={!canEditSubject(subject)}
                              value={quiz.maxScore}
                              onChange={e => updateQuiz(subject, i, 'maxScore', parseInt(e.target.value) || 10)}
                              className="w-16 bg-surface-container-highest border border-outline-variant/20 rounded-lg px-1 py-1 text-[10px] font-bold text-center focus:border-primary/50 outline-none cursor-pointer"
                            >
                              <option value={5}>5 Pts</option>
                              <option value={10}>10 Pts</option>
                            </select>
                          </div>
                          {canEditSubject(subject) && data?.subjects?.[subject]?.quizzes.length > 1 && (
                            <button 
                              onClick={() => removeQuiz(subject, i)}
                              className="p-1 text-error/40 hover:text-error transition-colors"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Assignments Checklist - Not for Ethical/Report */}
                  {subject !== 'Ethical' && subject !== 'Report' && (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 size={14} className="text-primary" />
                        <h4 className="text-[10px] font-label font-bold text-secondary uppercase tracking-widest">Assignments Checklist (Progress)</h4>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {data?.subjects?.[subject]?.assignments.map((checked, idx) => (
                          <button
                            key={idx}
                            onClick={() => toggleAssignment(subject, idx)}
                            disabled={!canEditSubject(subject)}
                            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all border font-mono text-[10px] font-bold ${
                              checked 
                                ? 'bg-primary border-primary text-on-primary shadow-lg shadow-primary/20' 
                                : 'bg-surface-container-highest border-outline-variant/10 text-outline hover:border-primary/40'
                            } ${!canEditSubject(subject) && 'cursor-not-allowed opacity-60'}`}
                          >
                            {idx + 1}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Score Inputs */}
                  <div className="space-y-4 pt-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      {/* Attendance */}
                      <div className="space-y-2">
                        <h4 className="text-[10px] font-label font-bold text-secondary uppercase tracking-widest">Attendance ({data?.subjects?.[subject]?.attendanceMax})</h4>
                        <div className="bg-surface-container-low p-3 rounded-xl border border-outline-variant/30 shadow-inner">
                          <input 
                            type="number"
                            disabled={!canEditSubject(subject)}
                            value={data?.subjects?.[subject]?.attendanceScore || 0}
                            min={0}
                            max={data?.subjects?.[subject]?.attendanceMax || 5}
                            onChange={e => updateAcademicField(subject, 'attendanceScore', parseFloat(e.target.value) || 0, data?.subjects?.[subject]?.attendanceMax)}
                            className="w-full bg-surface-container-highest border border-outline-variant/10 rounded-lg px-2 py-1.5 text-sm text-center font-bold"
                          />
                        </div>
                      </div>

                      {/* Assignment Score */}
                      <div className="space-y-2">
                        <h4 className="text-[10px] font-label font-bold text-secondary uppercase tracking-widest">Assignments ({data?.subjects?.[subject]?.assignmentMax || 10})</h4>
                        <div className="bg-surface-container-low p-3 rounded-xl border border-outline-variant/30 shadow-inner">
                          <input 
                            type="number"
                            disabled={!canEditSubject(subject)}
                            value={data?.subjects?.[subject]?.assignmentScore || 0}
                            min={0}
                            max={data?.subjects?.[subject]?.assignmentMax || 10}
                            onChange={e => updateAcademicField(subject, 'assignmentScore', parseFloat(e.target.value) || 0, data?.subjects?.[subject]?.assignmentMax)}
                            className="w-full bg-surface-container-highest border border-outline-variant/10 rounded-lg px-2 py-1.5 text-sm text-center font-bold"
                          />
                        </div>
                      </div>

                      {/* Project Score */}
                      {data?.subjects?.[subject]?.hasProject && (
                        <div className="space-y-2">
                          <h4 className="text-[10px] font-label font-bold text-secondary uppercase tracking-widest">Project ({data?.subjects?.[subject]?.projectMax})</h4>
                          <div className="bg-surface-container-low p-3 rounded-xl border border-outline-variant/30 shadow-inner">
                            <input 
                              type="number"
                              disabled={!canEditSubject(subject)}
                              value={data?.subjects?.[subject]?.projectScore || 0}
                              min={0}
                              max={data?.subjects?.[subject]?.projectMax || 10}
                              onChange={e => updateAcademicField(subject, 'projectScore', parseFloat(e.target.value) || 0, data?.subjects?.[subject]?.projectMax)}
                              className="w-full bg-surface-container-highest border border-outline-variant/10 rounded-lg px-2 py-1.5 text-sm text-center font-bold text-secondary"
                            />
                          </div>
                        </div>
                      )}

                      {/* Quiz Summary View */}
                      <div className="space-y-2">
                        <h4 className="text-[10px] font-label font-bold text-secondary uppercase tracking-widest">Quiz Points Summary</h4>
                        <div className="flex items-center justify-center bg-primary/5 p-3 rounded-xl border border-primary/10 h-[46px]">
                          <span className="text-xs font-black text-primary">
                            {calculateSubjectTotal(data!.subjects![subject]).quizzes.toFixed(1)} <span className="text-[10px] font-normal opacity-60">/ {calculateSubjectTotal(data!.subjects![subject]).quizWeight}</span>
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Academic Results Card - Grouping Years Work and Final Exam */}
                    <div className="bg-gradient-to-br from-surface-container-high to-surface-container p-6 rounded-3xl border border-outline-variant/20 space-y-6 shadow-xl shadow-black/20">
                      <div className="flex flex-col md:flex-row justify-between items-start gap-6">
                        <div className="space-y-4 flex-1 w-full">
                          <div className="flex items-center gap-2">
                            <div className="w-1 h-6 bg-primary rounded-full" />
                            <h4 className="text-[10px] font-black text-primary uppercase tracking-[0.2em]">Academic Results</h4>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-4">
                            {/* Midterm Input */}
                            <div className="space-y-2">
                              <label className="text-[9px] text-secondary font-bold uppercase tracking-tighter block">Midterm (/20)</label>
                              <div className="relative">
                                <input 
                                  type="number"
                                  disabled={!canEditSubject(subject)}
                                  value={data?.subjects?.[subject]?.midterm || 0}
                                  min={0}
                                  max={20}
                                  onChange={e => updateAcademicField(subject, 'midterm', parseFloat(e.target.value) || 0, 20)}
                                  className="w-full bg-surface-container-highest/40 border border-outline-variant/20 rounded-xl px-3 py-2 text-sm text-center font-black text-primary focus:border-primary/50 outline-none transition-all"
                                />
                              </div>
                            </div>
                            {/* Final Exam Input */}
                            <div className="space-y-2">
                              <label className="text-[9px] text-accent font-bold uppercase tracking-tighter block">Final Exam (/40)</label>
                              <div className="relative">
                                <input 
                                  type="number"
                                  disabled={!canEditSubject(subject)}
                                  value={data?.subjects?.[subject]?.finalScore || 0}
                                  min={0}
                                  max={40}
                                  onChange={e => updateAcademicField(subject, 'finalScore', parseFloat(e.target.value) || 0, 40)}
                                  className="w-full bg-surface-container-highest/40 border border-accent/30 rounded-xl px-3 py-2 text-sm text-center font-black text-accent focus:border-accent outline-none transition-all"
                                />
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-col items-center md:items-end min-w-[140px] w-full md:w-auto">
                          <span className="text-[10px] font-black text-outline uppercase tracking-widest mb-1">Year Work Total</span>
                          <div className="flex items-baseline gap-1">
                            <span className="text-4xl font-black text-on-surface tracking-tighter leading-none">
                              {calculateSubjectTotal(data!.subjects![subject]).workTotal.toFixed(0)}
                            </span>
                            <span className="text-sm font-bold text-outline">/ 60</span>
                          </div>
                          <div className="mt-3 h-1.5 w-full md:w-32 rounded-full bg-surface-container-highest overflow-hidden">
                            <div 
                              className={`h-full transition-all duration-700 rounded-full ${
                                calculateSubjectTotal(data!.subjects![subject]).workTotal >= 30 ? 'bg-success shadow-[0_0_8px_rgba(34,197,94,0.4)]' : 'bg-warning shadow-[0_0_8px_rgba(234,179,8,0.4)]'
                              }`}
                              style={{ width: `${(calculateSubjectTotal(data!.subjects![subject]).workTotal / 60) * 100}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="pt-5 border-t border-outline-variant/10 flex flex-col sm:flex-row justify-between items-center gap-6">
                        <div className="flex items-center gap-6">
                          <div className="text-center group">
                            <p className="text-[8px] font-bold text-outline uppercase mb-0.5 group-hover:text-primary transition-colors">Classwork</p>
                            <div className="bg-primary/10 px-3 py-1 rounded-full">
                              <p className="text-xs font-black text-primary">{calculateSubjectTotal(data!.subjects![subject]).workTotal.toFixed(1)}</p>
                            </div>
                          </div>
                          <div className="w-px h-6 bg-outline-variant/30 hidden sm:block" />
                          <div className="text-center group">
                            <p className="text-[8px] font-bold text-outline uppercase mb-0.5 group-hover:text-accent transition-colors">Final Exam</p>
                            <div className="bg-accent/10 px-3 py-1 rounded-full">
                              <p className="text-xs font-black text-accent">{calculateSubjectTotal(data!.subjects![subject]).finalScore.toFixed(1)}</p>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-col items-center sm:items-end bg-surface-container-highest/30 px-5 py-3 rounded-2xl border border-outline-variant/10">
                          <div className="flex items-baseline gap-2">
                            <span className="text-[11px] font-black text-outline uppercase tracking-wider">Total:</span>
                            <span className="text-3xl font-black text-secondary tracking-tighter leading-none">
                              {calculateSubjectTotal(data!.subjects![subject]).total.toFixed(0)}
                            </span>
                            <span className="text-[11px] font-black text-outline">/ 100</span>
                          </div>
                          <p className="text-[9px] font-bold text-secondary/60 uppercase mt-1">Final Academic Standing</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}

          <section className="space-y-2 pt-4">
            <h3 className="text-[10px] font-label font-bold text-secondary uppercase tracking-widest">Notes</h3>
            <textarea 
              disabled={!isAdmin && !(isTA && profile?.selectedGroups?.includes(data?.groupCode || ''))}
              value={data?.content || ''}
              onChange={e => setData(prev => ({ ...prev!, content: e.target.value }))}
              placeholder={(!isAdmin && !(isTA && profile?.selectedGroups?.includes(data?.groupCode || ''))) ? "Notes are read-only" : "Academic notes..."}
              className="w-full h-24 bg-surface-container-low border border-outline-variant/10 rounded-xl p-3 text-xs focus:outline-none focus:border-primary/30 resize-none disabled:opacity-50"
            />
          </section>
        </div>

        {/* Footer */}
        {canEditGrades && (
          <div className="p-6 border-t border-outline-variant/10 bg-surface-container-low flex flex-wrap justify-end gap-3">
            {isAdmin && data?.status === 'approved' && data?.email && (
              <button 
                onClick={resendEmail}
                disabled={saving}
                className="flex items-center gap-2 px-4 py-2 bg-secondary/10 text-secondary rounded-xl font-bold hover:bg-secondary hover:text-on-secondary transition-all disabled:opacity-50"
              >
                <Plus size={18} />
                Resend Email
              </button>
            )}
            {isAdmin && isRegistered && data?.status !== 'approved' && (
              <button 
                onClick={approveStudent}
                disabled={saving}
                className="flex items-center gap-2 px-6 py-2 bg-success text-on-success rounded-xl font-bold hover:brightness-110 transition-all disabled:opacity-50"
              >
                Approve Student
              </button>
            )}
            <button 
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 px-6 py-2 bg-primary text-on-primary rounded-xl font-bold hover:brightness-110 transition-all disabled:opacity-50"
            >
              <Save size={18} />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
