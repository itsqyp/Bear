"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { authClient } from "@/lib/auth-client";

type LoginFormData = {
  identifier: string;
  password: string;
};

export default function LoginForm() {
  const router = useRouter();

  const [formData, setFormData] = useState<LoginFormData>({
    identifier: "",
    password: "",
  });

  const [errors, setErrors] = useState<
    Partial<Record<keyof LoginFormData, string>>
  >({});

  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: undefined,
    }));

    setFormError("");
  }

  function validateForm(): boolean {
    const newErrors: Partial<Record<keyof LoginFormData, string>> = {};

    if (!formData.identifier.trim()) {
      newErrors.identifier = "Email or username is required.";
    }

    if (!formData.password) {
      newErrors.password = "Password is required.";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setFormError("");

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const identifier = formData.identifier.trim();

      const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier);

      const result = isEmail
        ? await authClient.signIn.email({
            email: identifier,
            password: formData.password,
          })
        : await authClient.signIn.username({
            username: identifier,
            password: formData.password,
          });

      if (result.error) {
        setFormError(
          result.error.message || "Invalid email/username or password.",
        );

        return;
      }

      router.replace("/mainmenu");
      router.refresh();
    } catch {
      setFormError("Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const inputClassName =
    "w-full rounded-md border border-porcelain/20 bg-carbon-black px-4 py-3 text-sm text-porcelain outline-none transition focus:border-rebecca-purple";

  return (
    <main className="flex min-h-screen items-center justify-center bg-carbon-black px-6 py-12 text-porcelain">
      <div className="w-full max-w-md">
        <h1 className="text-center text-2xl">LOG IN</h1>

        <p className="mt-6 text-center text-xs leading-6 text-porcelain/60">
          Welcome back to Bear.
        </p>

        <form onSubmit={handleSubmit} className="mt-12 space-y-6">
          {/* Email or Username */}
          <div>
            <label htmlFor="identifier" className="mb-3 block text-xs">
              EMAIL OR USERNAME
            </label>

            <input
              id="identifier"
              name="identifier"
              type="text"
              autoComplete="username"
              value={formData.identifier}
              onChange={handleChange}
              className={inputClassName}
              placeholder="Enter email or username"
            />

            {errors.identifier && (
              <p className="mt-2 text-xs text-red-400">{errors.identifier}</p>
            )}
          </div>

          {/* Password */}
          <div>
            <label htmlFor="password" className="mb-3 block text-xs">
              PASSWORD
            </label>

            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={formData.password}
                onChange={handleChange}
                className={`${inputClassName} pr-20`}
                placeholder="Enter password"
              />

              <button
                type="button"
                onClick={() => setShowPassword((previous) => !previous)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-porcelain/60 hover:text-porcelain"
              >
                {showPassword ? "HIDE" : "SHOW"}
              </button>
            </div>

            {errors.password && (
              <p className="mt-2 text-xs text-red-400">{errors.password}</p>
            )}
          </div>

          {/* Server error */}
          {formError && (
            <p
              role="alert"
              className="text-center text-xs leading-6 text-red-400"
            >
              {formError}
            </p>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-md bg-rebecca-purple px-4 py-4 text-xs text-porcelain transition hover:brightness-125 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? "LOGGING IN..." : "LOG IN"}
          </button>
        </form>

        <p className="mt-8 text-center text-xs text-porcelain/60">
          Don&apos;t have an account?{" "}
          <a
            href="/signup"
            className="text-porcelain underline transition hover:text-rebecca-purple"
          >
            CREATE ACCOUNT
          </a>
        </p>
      </div>
    </main>
  );
}
