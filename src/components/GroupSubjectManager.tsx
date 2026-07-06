import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Book, Users, Sparkles, Database } from 'lucide-react';
import { db, collection, addDoc, deleteDoc, doc, setDoc, onSnapshot, query, OperationType, handleFirestoreError, serverTimestamp } from '../firebase';
import { Group, Subject } from '../types';
import { toast } from 'sonner';

export default function GroupSubjectManager() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');
  
  const [newSubName, setNewSubName] = useState('');
  const [newSubCode, setNewSubCode] = useState('');
  const [newSubType, setNewSubType] = useState<'mandatory' | 'elective'>('mandatory');
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    const qg = query(collection(db, 'groups'));
    const unsubG = onSnapshot(qg, (snap) => setGroups(snap.docs.map(d => ({ id: d.id, ...d.data() } as Group))), 
      (err) => handleFirestoreError(err, OperationType.LIST, 'groups')
    );

    const qs = query(collection(db, 'subjects'));
    const unsubS = onSnapshot(qs, (snap) => setSubjects(snap.docs.map(d => ({ id: d.id, ...d.data() } as Subject))),
      (err) => handleFirestoreError(err, OperationType.LIST, 'subjects')
    );

    return () => { unsubG(); unsubS(); };
  }, []);

  const seedGroups = async () => {
    if (groups.length > 0) {
      toast.warning('Groups already exist. Clear them first to re-seed.');
      return;
    }
    setSeeding(true);
    toast.info('Seeding A1..O4 groups...');
    try {
      const GROUPS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O'];
      const SUBGROUPS = ['1', '2', '3', '4'];
      const batchPromises: any[] = [];
      GROUPS.forEach(g => {
        SUBGROUPS.forEach(s => {
          const code = `${g}${s}`;
          batchPromises.push(setDoc(doc(db, 'groups', code), {
            name: `Group ${code}`,
            description: `Auto-generated academic group ${code}`,
            createdAt: serverTimestamp()
          }));
        });
      });
      await Promise.all(batchPromises);
      toast.success('Successfully seeded 60 groups.');
    } catch (e: any) {
      toast.error('Seed failed: ' + e.message);
    } finally {
      setSeeding(false);
    }
  };

  const addGroup = async () => {
    if (!newGroupName) return;
    try {
      await addDoc(collection(db, 'groups'), { name: newGroupName, description: newGroupDesc, createdAt: serverTimestamp() });
      setNewGroupName('');
      setNewGroupDesc('');
      toast.success('Group added');
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const deleteGroup = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'groups', id));
      toast.success('Group removed');
    } catch(e:any) { toast.error(e.message); }
  }

  const addSubject = async () => {
    if (!newSubName || !newSubCode) return;
    try {
      await addDoc(collection(db, 'subjects'), { name: newSubName, code: newSubCode, type: newSubType, createdAt: serverTimestamp() });
      setNewSubName('');
      setNewSubCode('');
      toast.success('Subject added');
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const deleteSubject = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'subjects', id));
      toast.success('Subject removed');
    } catch(e:any) { toast.error(e.message); }
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="bg-surface-container/60 backdrop-blur-md rounded-3xl border border-outline-variant/20 p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-primary/10 text-primary"><Users size={20} /></div>
            <h3 className="font-headline font-bold text-xl text-on-surface">Academic Groups</h3>
          </div>
          <button 
            onClick={seedGroups} 
            disabled={seeding || groups.length > 0}
            className="flex items-center gap-2 px-3 py-1.5 text-xs font-bold rounded-lg bg-surface-container-high border border-outline-variant/20 hover:bg-primary/10 hover:text-primary transition-colors disabled:opacity-50"
            title="Seed A1 to O4 Groups"
          >
            <Database size={14} />
            {seeding ? 'Seeding...' : 'Seed Standard Groups'}
          </button>
        </div>
        
        <div className="flex flex-col gap-3 mb-6">
          <input value={newGroupName} onChange={e => setNewGroupName(e.target.value)} placeholder="Group Name (e.g. Group A)" className="bg-surface-container-highest border border-outline-variant/10 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary/20 focus:outline-none" />
          <input value={newGroupDesc} onChange={e => setNewGroupDesc(e.target.value)} placeholder="Description (Optional)" className="bg-surface-container-highest border border-outline-variant/10 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary/20 focus:outline-none" />
          <button onClick={addGroup} className="bg-primary text-on-primary py-3 rounded-xl font-bold hover:brightness-110 flex justify-center items-center gap-2"><Plus size={16}/> Add Group</button>
        </div>

        <div className="space-y-2 max-h-64 overflow-y-auto pr-2">
          {groups.map(g => (
            <div key={g.id} className="flex items-center justify-between p-3 bg-surface-container-highest/50 rounded-xl border border-outline-variant/5">
              <div>
                <p className="font-bold text-sm text-on-surface">{g.name}</p>
                <p className="text-[10px] text-outline">{g.description}</p>
              </div>
              <button onClick={() => deleteGroup(g.id)} className="p-2 text-error hover:bg-error/10 rounded-lg"><Trash2 size={16}/></button>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-surface-container/60 backdrop-blur-md rounded-3xl border border-outline-variant/20 p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 rounded-2xl bg-tertiary/10 text-tertiary"><Book size={20} /></div>
          <h3 className="font-headline font-bold text-xl text-on-surface">Subjects</h3>
        </div>
        
        <div className="flex flex-col gap-3 mb-6">
          <input value={newSubName} onChange={e => setNewSubName(e.target.value)} placeholder="Subject Name" className="bg-surface-container-highest border border-outline-variant/10 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary/20 focus:outline-none" />
          <div className="flex gap-3">
            <input value={newSubCode} onChange={e => setNewSubCode(e.target.value)} placeholder="Code" className="flex-1 bg-surface-container-highest border border-outline-variant/10 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary/20 focus:outline-none" />
            <select value={newSubType} onChange={e => setNewSubType(e.target.value as any)} className="bg-surface-container-highest border border-outline-variant/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20">
              <option value="mandatory">Mandatory</option>
              <option value="elective">Elective</option>
            </select>
          </div>
          <button onClick={addSubject} className="bg-tertiary text-on-tertiary py-3 rounded-xl font-bold hover:brightness-110 flex justify-center items-center gap-2"><Plus size={16}/> Add Subject</button>
        </div>

        <div className="space-y-2 max-h-64 overflow-y-auto pr-2">
          {subjects.map(s => (
            <div key={s.id} className="flex items-center justify-between p-3 bg-surface-container-highest/50 rounded-xl border border-outline-variant/5">
              <div>
                <p className="font-bold text-sm text-on-surface flex items-center gap-2">{s.name} <span className="text-[9px] bg-tertiary/20 text-tertiary px-1.5 py-0.5 rounded">{s.code}</span></p>
                <p className="text-[10px] text-outline uppercase mt-1">{s.type}</p>
              </div>
              <button onClick={() => deleteSubject(s.id)} className="p-2 text-error hover:bg-error/10 rounded-lg"><Trash2 size={16}/></button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
