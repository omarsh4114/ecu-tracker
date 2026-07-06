import { supabase } from './supabaseClient';

// Exporting a generic User type so external files don't throw errors
export type User = any;

// Re-creating the Operation Types for Error Handling so other files don't break
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

// Mocking the Firestore Error Handler for Supabase
export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  console.error(`Supabase DB Error during ${operationType} on ${path}: `, error);
}

// --- AUTHENTICATION REPLACEMENTS ---

// Fixed arg signature to match Firebase's onAuthStateChanged(auth, callback)
export function onAuthStateChanged(authInstance: any, callback: (user: any | null) => void) {
  supabase.auth.getSession().then(({ data: { session } }) => {
    callback(session?.user || null);
  });

  const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
    callback(session?.user || null);
  });

  return () => subscription.unsubscribe();
}

// Sign in with Google / Microsoft
export async function signInWithPopup(authInstance: any, provider: any) {
  const providerName = provider?.providerId === 'google.com' ? 'google' : 'microsoft';
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: providerName as any,
  });
  if (error) throw error;
  return data;
}

// Sign Out (Fixed to accept any mock argument passed by old Firebase calls)
export async function signOut(authInstance?: any) {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

// Sign up with Email & Password
export async function createUserWithEmailAndPassword(authInstance: any, email: string, psw: string) {
  const { data, error } = await supabase.auth.signUp({ email, password: psw });
  if (error) throw error;
  return data;
}

// Sign in with Email & Password
export async function signInWithEmailAndPassword(authInstance: any, email: string, psw: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password: psw });
  if (error) throw error;
  return data;
}

// Fake handles for providers so config layers don't break
export const auth = { currentUser: null as any };
export const db = {};
export const googleProvider = { providerId: 'google.com' };
export const microsoftProvider = { providerId: 'microsoft.com' };


// --- DATABASE REPLACEMENTS (Translating Firestore calls to Supabase) ---

export const doc = (dbInstance: any, collectionName: string, docId?: any) => {
  return { table: collectionName, id: docId };
};

export const collection = (dbInstance: any, collectionName: string) => {
  return { table: collectionName };
};

export async function getDoc(docRef: any) {
  if (!docRef || !docRef.id) return { exists: () => false, data: () => null };
  
  const { data, error } = await supabase
    .from(docRef.table)
    .select('*')
    .eq('id', docRef.id)
    .single();
    
  if (error && error.code !== 'PGRST116') throw error; 
  return { exists: () => !!data, data: () => data };
}

export async function setDoc(docRef: any, data: any, options?: any) {
  const payload = options?.merge ? data : { id: docRef.id, ...data };
  const { error } = await supabase
    .from(docRef.table)
    .upsert(payload);
    
  if (error) throw error;
}

export async function updateDoc(docRef: any, data: any) {
  const { error } = await supabase
    .from(docRef.table)
    .update(data)
    .eq('id', docRef.id);
    
  if (error) throw error;
}

export async function deleteDoc(docRef: any) {
  const { error } = await supabase
    .from(docRef.table)
    .delete()
    .eq('id', docRef.id);
    
  if (error) throw error;
}

export async function addDoc(collectionRef: any, data: any) {
  const { data: insertedData, error } = await supabase
    .from(collectionRef.table)
    .insert(data)
    .select()
    .single();
    
  if (error) throw error;
  return { id: insertedData?.id, data: () => insertedData };
}

// Complex queries helpers
export const query = (collectionRef: any, ...constraints: any[]) => {
  return { table: collectionRef.table, constraints };
};

export const where = (field: string, operator: string, value: any) => {
  return { type: 'where', field, operator, value };
};

export const orderBy = (field: string, direction: 'asc' | 'desc' = 'asc') => {
  return { type: 'orderBy', field, direction };
};

export const limit = (num: number) => {
  return { type: 'limit', num };
};

export async function getDocs(queryRef: any) {
  let q: any = supabase.from(queryRef.table).select('*');
  
  if (queryRef.constraints) {
    for (const c of queryRef.constraints) {
      if (c.type === 'where') {
        if (c.operator === '==') q = q.eq(c.field, c.value);
        if (c.operator === '>=') q = q.gte(c.field, c.value);
        if (c.operator === '<=') q = q.lte(c.field, c.value);
      }
      if (c.type === 'orderBy') q = q.order(c.field, { ascending: c.direction === 'asc' });
      if (c.type === 'limit') q = q.limit(c.num);
    }
  }
  
  const { data, error } = await q;
  if (error) throw error;
  
  return {
    docs: (data || []).map((doc: any) => ({
      id: doc.id,
      data: () => doc
    }))
  };
}

export function onSnapshot(ref: any, callback: any) {
  const channelName = `realtime-${ref.table}-${ref.id || 'all'}`;
  
// 1. Remove the channel if it already exists to clear out old state/subscriptions
  const existingChannel = supabase.getChannels().find(c => c.name === channelName);
  if (existingChannel) {
    supabase.removeChannel(existingChannel);
  }

  // 2. Create a clean, brand-new channel instance
  const channel = supabase.channel(channelName);

  // 3. Attach the listener safely FIRST, then chain .subscribe() at the end
  channel
    .on('postgres_changes', { event: '*', schema: 'public', table: ref.table }, (payload) => {
      if (ref.id) {
        getDoc(ref).then(callback);
      } else {
        getDocs({ table: ref.table }).then(callback);
      }
    })
    .subscribe();

  if (ref.id) {
    getDoc(ref).then(callback);
  } else {
    getDocs({ table: ref.table }).then(callback);
  }

  return () => supabase.removeChannel(channel);
}

// Timestamps & Server Fallbacks
export const serverTimestamp = () => new Date().toISOString();
export const Timestamp = {
  now: () => new Date(),
  fromDate: (date: Date) => date
};