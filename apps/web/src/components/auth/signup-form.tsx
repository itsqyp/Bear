"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { authClient } from "@/lib/auth-client";

type SignupFormData = {
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
};

type SignupErrors = Partial<Record<keyof SignupFormData, string>>;

export default function SignupForm() {
  const router = useRouter();

  const [formData, setFormData] = useState<SignupFormData>({
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [errors, setErrors] = useState<SignupErrors>({});
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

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
    const newErrors: SignupErrors = {};

    const username = formData.username.trim();
    const email = formData.email.trim();

    if (!username) {
      newErrors.username = "Username is required.";
    } else if (username.length < 3 || username.length > 30) {
      newErrors.username = "Username must be between 3 and 30 characters.";
    }

    if (!email) {
      newErrors.email = "Email is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = "Enter a valid email address.";
    }

    if (!formData.password) {
      newErrors.password = "Password is required.";
    } else if (formData.password.length < 8) {
      newErrors.password = "Password must contain at least 8 characters.";
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = "Please confirm your password.";
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match.";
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
      const result = await authClient.signUp.email({
        name: formData.username.trim(),
        username: formData.username.trim(),
        email: formData.email.trim(),
        password: formData.password,
      });

      if (result.error) {
        setFormError(result.error.message || "Unable to create your account.");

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
        <h1 className="text-center text-2xl">CREATE ACCOUNT</h1>

        <p className="mt-6 text-center text-xs leading-6 text-porcelain/60">
          Join Bear and create your account.
        </p>

        <form onSubmit={handleSubmit} className="mt-12 space-y-6">
          {/* Username */}
          <div>
            <label htmlFor="username" className="mb-3 block text-xs">
              USERNAME
            </label>

            <input
              id="username"
              name="username"
              type="text"
              autoComplete="username"
              value={formData.username}
              onChange={handleChange}
              className={inputClassName}
              placeholder="Enter username"
            />

            {errors.username && (
              <p className="mt-2 text-xs text-red-400">{errors.username}</p>
            )}
          </div>

          {/* Email */}
          <div>
            <label htmlFor="email" className="mb-3 block text-xs">
              EMAIL
            </label>

            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              value={formData.email}
              onChange={handleChange}
              className={inputClassName}
              placeholder="Enter email"
            />

            {errors.email && (
              <p className="mt-2 text-xs text-red-400">{errors.email}</p>
            )}
          </div>

          {/* Password */}
          <div>
            <label htmlFor="password" className="mb-3 block text-xs">
              PASSWORD
            </label>

            <input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              value={formData.password}
              onChange={handleChange}
              className={inputClassName}
              placeholder="Enter password"
            />

            {errors.password && (
              <p className="mt-2 text-xs text-red-400">{errors.password}</p>
            )}
          </div>

          {/* Confirm Password */}
          <div>
            <label htmlFor="confirmPassword" className="mb-3 block text-xs">
              CONFIRM PASSWORD
            </label>

            <input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              value={formData.confirmPassword}
              onChange={handleChange}
              className={inputClassName}
              placeholder="Confirm password"
            />

            {errors.confirmPassword && (
              <p className="mt-2 text-xs text-red-400">
                {errors.confirmPassword}
              </p>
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
            {isSubmitting ? "CREATING ACCOUNT..." : "CREATE ACCOUNT"}
          </button>
        </form>

        <p className="mt-8 text-center text-xs text-porcelain/60">
          Already have an account?{" "}
          <a
            href="/login"
            className="text-porcelain underline transition hover:text-rebecca-purple"
          >
            LOG IN
          </a>
        </p>
      </div>
    </main>
  );
}
