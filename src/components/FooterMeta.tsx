import React from 'react';
import { Database, Clock, Fingerprint } from 'lucide-react';

export default function FooterMeta() {
  return (
    <div className="mt-auto border-t border-outline-variant/10 pt-10 pb-6 grid grid-cols-1 md:grid-cols-3 gap-8 text-on-surface-variant/60">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-surface-container-highest flex items-center justify-center text-outline">
          <Database size={14} />
        </div>
        <div className="flex flex-col">
          <span className="text-[10px] font-mono tracking-widest uppercase font-bold text-on-surface/40">Database Engine</span>
          <span className="text-[9px] font-mono text-primary/60">Google Cloud Firestore</span>
        </div>
      </div>
      <div className="flex items-center gap-3 md:justify-center">
        <div className="w-8 h-8 rounded-lg bg-surface-container-highest flex items-center justify-center text-outline">
          <Clock size={14} />
        </div>
        <div className="flex flex-col">
          <span className="text-[10px] font-mono tracking-widest uppercase font-bold text-on-surface/40">Academic Cycle</span>
          <span className="text-[9px] font-mono text-secondary/60">Spring 2026 Season</span>
        </div>
      </div>
      <div className="flex items-center gap-3 md:justify-end">
        <div className="w-8 h-8 rounded-lg bg-surface-container-highest flex items-center justify-center text-outline">
          <Fingerprint size={14} />
        </div>
        <div className="flex flex-col items-end">
          <span className="text-[10px] font-mono tracking-widest uppercase font-bold text-on-surface/40">Security Status</span>
          <span className="text-[9px] font-mono text-success/60">V3_ENCRYPTED_ID</span>
        </div>
      </div>
    </div>
  );
}
