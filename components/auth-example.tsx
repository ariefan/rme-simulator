"use client";

import { useSession, signIn, signOut, signUp } from "@/lib/auth-client";
import { useState } from "react";

export function AuthExample() {
  const { data: session, isPending } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    await signUp.email({
      email,
      password,
      name,
    });
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    await signIn.email({
      email,
      password,
    });
  };

  if (isPending) {
    return <div>Loading...</div>;
  }

  if (session) {
    return (
      <div className="p-4">
        <h2 className="text-xl font-bold mb-4">Welcome, {session.user.name}!</h2>
        <p className="mb-2">Email: {session.user.email}</p>
        <button
          onClick={() => signOut()}
          className="px-4 py-2 bg-red-500 text-white rounded"
        >
          Sign Out
        </button>
      </div>
    );
  }

  return (
    <div className="p-4 max-w-md">
      <h2 className="text-xl font-bold mb-4">Authentication Demo</h2>

      <div className="mb-8">
        <h3 className="font-semibold mb-2">Sign Up</h3>
        <form onSubmit={handleSignUp} className="space-y-2">
          <input
            type="text"
            placeholder="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 border rounded"
            required
          />
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2 border rounded"
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3 py-2 border rounded"
            required
          />
          <button
            type="submit"
            className="w-full px-4 py-2 bg-blue-500 text-white rounded"
          >
            Sign Up
          </button>
        </form>
      </div>

      <div>
        <h3 className="font-semibold mb-2">Sign In</h3>
        <form onSubmit={handleSignIn} className="space-y-2">
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2 border rounded"
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3 py-2 border rounded"
            required
          />
          <button
            type="submit"
            className="w-full px-4 py-2 bg-green-500 text-white rounded"
          >
            Sign In
          </button>
        </form>
      </div>
    </div>
  );
}
