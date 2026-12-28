"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";
import { loginSchema } from "@/lib/validations/schemas";

interface LoginFormProps {
  supabaseConfigured: boolean;
}

export function LoginForm({ supabaseConfigured }: LoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!supabaseConfigured) {
      setError(
        "Supabase is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local."
      );
      return;
    }

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Invalid credentials.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: parsed.data.email,
        password: parsed.data.password,
      });

      if (authError) {
        setError(authError.message);
        return;
      }

      const userId = data.user?.id;
      let role = data.user?.user_metadata?.role;

      if (userId) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", userId)
          .single();
        if (profile?.role) {
          role = profile.role;
        }
      }

      router.push(role === "provider" ? "/dashboard" : "/portal");
      router.refresh();
    } catch {
      setError("Something went wrong while signing in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card padding="lg" className="space-y-6 p-8">
      <div>
        <h1 className="font-serif text-[38px] leading-[1.05] text-[#1a1a18]">
          Sign in to FlowOS
        </h1>
        <p className="mt-2 text-[14px] text-[#5e5a52]">
          Enter your workspace email and password to continue.
        </p>
      </div>

      {!supabaseConfigured && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-[14px] border border-[#1a1a18] bg-[#ece8dd] p-3 text-[13px] text-[#1a1a18]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Supabase credentials are not set in <code>.env.local</code>.
          </span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[14px] border border-[#1a1a18] bg-[#ece8dd] p-3 text-[13px] text-[#1a1a18]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Input
          id="login-email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <Input
          id="login-password"
          label="Password"
          type="password"
          autoComplete="current-password"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <Button type="submit" fullWidth loading={loading}>
          Sign in &#8599;
        </Button>
      </form>

      <p className="text-center text-[14px] text-[#5e5a52]">
        New to FlowOS?{" "}
        <Link
          href="/signup"
          className="font-medium text-[#2b50ff] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff] rounded"
        >
          Create an account
        </Link>
      </p>
    </Card>
  );
}
