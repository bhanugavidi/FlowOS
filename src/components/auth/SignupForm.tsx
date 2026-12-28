"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";
import { signupSchema } from "@/lib/validations/schemas";
import type { UserRole } from "@/lib/types/database";

interface SignupFormProps {
  supabaseConfigured: boolean;
}

export function SignupForm({ supabaseConfigured }: SignupFormProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("provider");
  const [error, setError] = useState<string | null>(null);
  const [confirmationMessage, setConfirmationMessage] = useState<string | null>(
    null
  );
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setConfirmationMessage(null);

    if (!supabaseConfigured) {
      setError(
        "Supabase is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local."
      );
      return;
    }

    const parsed = signupSchema.safeParse({ name, email, password, role });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Please check your inputs.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: {
          data: {
            name: parsed.data.name,
            role: parsed.data.role,
          },
        },
      });

      if (signUpError) {
        setError(signUpError.message);
        return;
      }

      if (!data.session) {
        setConfirmationMessage(
          "Account created! Check your email to confirm your address, then sign in."
        );
        return;
      }

      router.push(parsed.data.role === "provider" ? "/dashboard" : "/portal");
      router.refresh();
    } catch {
      setError("Could not create your account. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card padding="lg" className="space-y-6 p-8">
      <div>
        <h1 className="font-serif text-[38px] leading-[1.05] text-[#1a1a18]">
          Create your account
        </h1>
        <p className="mt-2 text-[14px] text-[#5e5a52]">
          Choose whether you are managing projects or reviewing client work.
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

      {confirmationMessage && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-[14px] bg-[#2b50ff] p-3.5 text-[13px] text-[#ffffff]"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{confirmationMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <fieldset className="space-y-1.5">
          <legend className="text-[13px] font-medium text-[#1a1a18]">
            I am signing up as a
          </legend>
          <div className="grid grid-cols-2 gap-2.5">
            {(
              [
                {
                  value: "provider",
                  title: "Provider",
                  subtitle: "Freelancer or agency",
                },
                {
                  value: "client",
                  title: "Client",
                  subtitle: "Review & approve work",
                },
              ] as const
            ).map((option) => {
              const selected = role === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setRole(option.value)}
                  aria-pressed={selected}
                  className={`flex min-h-[54px] flex-col items-start justify-center rounded-[14px] border-[1.5px] px-3.5 py-2 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff] ${
                    selected
                      ? "border-[#1a1a18] bg-[#1a1a18] text-[#f4f1ea]"
                      : "border-[#d9d4c7] bg-[#fffdf8] text-[#1a1a18] hover:bg-[#ece8dd]"
                  }`}
                >
                  <span className="text-[14px] font-semibold">
                    {option.title}
                  </span>
                  <span
                    className={`text-[12px] ${
                      selected ? "text-[#cfcabf]" : "text-[#5e5a52]"
                    }`}
                  >
                    {option.subtitle}
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <Input
          id="signup-name"
          label="Full name"
          autoComplete="name"
          placeholder="Alex Rivera"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <Input
          id="signup-email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <Input
          id="signup-password"
          label="Password"
          type="password"
          autoComplete="new-password"
          placeholder="At least 6 characters"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <Button type="submit" fullWidth loading={loading}>
          Create account &#8599;
        </Button>
      </form>

      <p className="text-center text-[14px] text-[#5e5a52]">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-medium text-[#2b50ff] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b50ff] rounded"
        >
          Sign in
        </Link>
      </p>
    </Card>
  );
}
