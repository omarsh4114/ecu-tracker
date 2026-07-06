import React, { useState } from 'react';
import { X, LogIn, Mail, Lock } from 'lucide-react';
import { auth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, signInWithPopup, googleProvider, microsoftProvider } from '../firebase';
import { toast } from 'sonner';

export default function AuthModal({ onClose }: { onClose: () => void }) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
        toast.success("Logged in successfully!");
        onClose();
      } else {
        // Sign Up Flow: Generate random password
        const randomPassword = Math.random().toString(36).slice(-8) + Math.random().toString(36).slice(-8).toUpperCase() + "!1A";
        
        // Create user
        await createUserWithEmailAndPassword(auth, email, randomPassword);
        
        // Send email with password
        const res = await fetch('/api/send-password-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password: randomPassword })
        });
        
        if (!res.ok) {
          throw new Error("Account created, but failed to send password email. Please contact support.");
        }

        toast.success("Account created successfully! A password has been sent to your email. Please check your inbox and log in.", {
          duration: 10000
        });
        
        await signOut(auth);
        setIsLogin(true); // Switch to login view
        setPassword(''); // Clear password field
      }
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleOAuth = async (provider: any) => {
    try {
      setLoading(true);
      await signInWithPopup(auth, provider);
      toast.success("Logged in successfully!");
      onClose();
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-[99999] p-4">
      <div className="bg-surface-container w-full max-w-md rounded-3xl border border-outline-variant/20 shadow-2xl overflow-hidden relative">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-outline hover:text-on-surface bg-surface-container-highest/50 rounded-full transition-colors"
        >
          <X size={20} />
        </button>
        
        <div className="p-8">
          <h2 className="text-2xl font-headline font-bold text-on-surface mb-2">
            {isLogin ? 'Welcome Back' : 'Create Account'}
          </h2>
          <p className="text-on-surface-variant text-sm mb-6">
            {isLogin ? 'Sign in to access your portal' : 'Enter your email to receive a secure password'}
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="text-[10px] font-label font-bold text-secondary uppercase tracking-widest">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-outline" size={18} />
                <input 
                  type="email" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:border-primary"
                  placeholder="Enter your email"
                />
              </div>
            </div>

            {isLogin && (
              <div className="space-y-1">
                <label className="text-[10px] font-label font-bold text-secondary uppercase tracking-widest">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-outline" size={18} />
                  <input 
                    type="password" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:border-primary"
                    placeholder="Enter your password"
                  />
                </div>
              </div>
            )}

            <button 
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-primary text-on-primary rounded-xl font-label font-bold tracking-tight hover:brightness-110 transition-all disabled:opacity-50 mt-2"
            >
              {loading ? 'Processing...' : isLogin ? 'Sign In' : 'Send Password to Email'}
            </button>
          </form>

          <div className="mt-6 flex items-center gap-4">
            <div className="h-px bg-outline-variant/20 flex-1"></div>
            <span className="text-[10px] text-outline uppercase tracking-widest font-bold">OR</span>
            <div className="h-px bg-outline-variant/20 flex-1"></div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3">
            <button 
              type="button"
              onClick={() => handleOAuth(googleProvider)}
              className="py-2.5 bg-surface-container-high border border-outline-variant/20 rounded-xl text-sm font-bold text-on-surface hover:bg-surface-variant transition-colors"
            >
              Google
            </button>
            <button 
              type="button"
              onClick={() => handleOAuth(microsoftProvider)}
              className="py-2.5 bg-surface-container-high border border-outline-variant/20 rounded-xl text-sm font-bold text-on-surface hover:bg-surface-variant transition-colors"
            >
              Microsoft
            </button>
          </div>

          <div className="mt-6 text-center text-sm text-outline">
            {isLogin ? "Don't have an account? " : "Already have an account? "}
            <button 
              type="button"
              onClick={() => setIsLogin(!isLogin)}
              className="text-primary font-bold hover:underline"
            >
              {isLogin ? 'Sign Up' : 'Sign In'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
