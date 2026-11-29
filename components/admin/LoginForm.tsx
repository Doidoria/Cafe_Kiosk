"use client";

import { useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../../app/firebase";

export default function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch {
      setError('이메일 또는 비밀번호가 올바르지 않습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-6">
      <form onSubmit={handleLogin} className="w-full max-w-sm bg-white p-8 rounded-2xl shadow-sm border border-gray-200 flex flex-col gap-4">
        <h1 className="text-2xl font-black text-brand">로컬커피 관리자 로그인</h1>
        <input type="email" required autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} placeholder="이메일" className="w-full p-3 rounded-xl border border-gray-200 font-bold outline-none focus:border-brand" />
        <input type="password" required autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} placeholder="비밀번호" className="w-full p-3 rounded-xl border border-gray-200 font-bold outline-none focus:border-brand" />
        {error && <p className="text-sm font-bold text-red-500">{error}</p>}
        <button type="submit" disabled={isLoading} className="w-full py-3 bg-brand text-white font-black rounded-xl disabled:opacity-70">
          {isLoading ? '로그인 중...' : '로그인'}
        </button>
      </form>
    </div>
  );
}
