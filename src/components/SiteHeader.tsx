"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ShieldCheck, LogOut, X, ArrowUpRight } from "lucide-react";

interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: string;
}

export function SiteHeader() {
  const pathname = usePathname();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [email, setEmail] = useState("evaluator@abes.ac.in");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d: { user?: AuthUser | null }) => {
        if (d.user) setUser(d.user);
      })
      .catch(() => {});
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as { user?: AuthUser; error?: string };
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
      } else {
        setUser(data.user || null);
        setModalOpen(false);
        setPassword("");
      }
    } catch {
      setError("Network error. Please retry.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
  }

  const navItems = [
    { href: "/", label: "Estimator" },
    { href: "/compare", label: "Compare" },
    { href: "/how-we-decide", label: "How we decide" },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#DDD4C4] bg-[#F6F2EA]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-3 group">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#12262E] text-[#F6F2EA] border border-[#12262E] transition-colors group-hover:bg-[#C44D2C] group-hover:border-[#C44D2C]">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M4 17.5H20"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
                <path
                  d="M6.5 14.5C4.8 14.5 3.5 13.2 3.5 11.5C3.5 9.9 4.7 8.6 6.3 8.5C7 6.2 9.1 4.5 11.7 4.5C14.8 4.5 17.3 6.9 17.4 10C19.2 10.1 20.5 11.2 20.5 12.6C20.5 13.7 19.6 14.5 18.4 14.5"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M9 11.5L11.5 9.2L13.5 11L16 8.5"
                  stroke="#F3C969"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <div className="leading-tight">
              <div className="font-display text-[19px] font-semibold tracking-[-0.02em] text-[#12262E]">
                CloudWise
              </div>
              <div className="font-mono-num text-[10px] uppercase tracking-[0.12em] text-[#5C6B70]">
                ABES Cloud · 25VA302
              </div>
            </div>
          </Link>

          <nav className="flex items-center gap-1 sm:gap-2">
            {navItems.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-md px-3 py-1.5 text-[13.5px] font-medium transition-colors ${
                    active
                      ? "bg-[#12262E] text-[#FFFDF9]"
                      : "text-[#35464D] hover:bg-[#EDE6D8] hover:text-[#12262E]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}

            <a
              href="/health"
              target="_blank"
              rel="noreferrer"
              className="hidden md:inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 font-mono-num text-[12px] text-[#196752] hover:bg-[#E5F2EE] transition-colors"
              title="Inspect mandatory /health JSON endpoint"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#196752]" />
              /health
              <ArrowUpRight className="h-3 w-3" />
            </a>

            <div className="ml-2 h-5 w-px bg-[#DDD4C4] hidden sm:block" />

            {user ? (
              <div className="ml-1 flex items-center gap-2">
                <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#E5F2EE] border border-[#BFD9D0] px-2.5 py-1 text-[12px] font-medium text-[#196752]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {user.name}
                </span>
                <button
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1 rounded-md border border-[#DDD4C4] bg-[#FFFDF9] px-2.5 py-1.5 text-[12px] font-medium text-[#4E5D63] hover:border-[#C44D2C] hover:text-[#C44D2C] transition-colors cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Exit</span>
                </button>
              </div>
            ) : (
              <button
                onClick={() => setModalOpen(true)}
                className="ml-1 rounded-md border border-[#C9BFAE] bg-[#FFFDF9] px-3 py-1.5 text-[13px] font-medium text-[#12262E] hover:border-[#12262E] hover:bg-[#EDE6D8] transition-colors cursor-pointer"
              >
                Evaluator login
              </button>
            )}
          </nav>
        </div>
      </header>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#12262E]/50 p-4 backdrop-blur-[2px]"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-[#DDD4C4] bg-[#FFFDF9] p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="font-mono-num text-[10.5px] uppercase tracking-[0.14em] text-[#C44D2C]">
                  Optional Reviewer Access
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold text-[#12262E]">
                  Evaluator Sign-In
                </h2>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-md p-1 text-[#5C6B70] hover:bg-[#EDE6D8] hover:text-[#12262E] cursor-pointer"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-2 text-[13.5px] text-[#4E5D63]">
              Estimating, saving, sharing, and comparing scenarios work openly. Sign in only to manage or delete seeded ABES showcase scenarios.
            </p>
            <form onSubmit={handleLogin} className="mt-5 space-y-4">
              <div>
                <label className="block text-[12.5px] font-medium text-[#12262E]">
                  Test Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#CFC5B4] bg-[#FBF9F4] px-3 py-2 text-[14px] text-[#12262E] outline-none focus:border-[#12262E]"
                />
              </div>
              <div>
                <label className="block text-[12.5px] font-medium text-[#12262E]">
                  Password
                </label>
                <input
                  type="password"
                  required
                  placeholder="Enter evaluator password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#CFC5B4] bg-[#FBF9F4] px-3 py-2 text-[14px] text-[#12262E] outline-none focus:border-[#12262E]"
                />
              </div>
              {error && (
                <p className="rounded-md border border-[#EBC1C7] bg-[#FBE9EC] px-3 py-2 text-[13px] text-[#A82438]">
                  {error}
                </p>
              )}
              <div className="rounded-md border border-[#E2D9C8] bg-[#F6F2EA] px-3 py-2.5 text-[12px] text-[#4E5D63]">
                <span className="font-semibold text-[#12262E]">Marking account:</span>{" "}
                <code className="font-mono-num">evaluator@abes.ac.in</code> — see submission notes for test password.
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-md bg-[#12262E] py-2.5 text-[14px] font-semibold text-[#FFFDF9] hover:bg-[#C44D2C] transition-colors disabled:opacity-60 cursor-pointer"
              >
                {submitting ? "Signing in..." : "Sign in as evaluator"}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
