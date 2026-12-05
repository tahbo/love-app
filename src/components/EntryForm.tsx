"use client";

import { useState, FormEvent } from "react";
import { Sparkles, EyeOff, ArrowRight } from "lucide-react";

interface EntryFormProps {
  onJoined: (data: {
    participant: {
      id: string;
      firstName: string;
      age: number;
      city: string;
    };
    storageMode: "redis" | "local";
  }) => void;
}

export function EntryForm({ onJoined }: EntryFormProps) {
  const [firstName, setFirstName] = useState("");
  const [age, setAge] = useState("");
  const [city, setCity] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: firstName.trim(),
          age: Number.parseInt(age, 10),
          city: city.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not enter the Pods.");
        return;
      }

      onJoined(data);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-5xl flex-col items-center justify-center px-4 py-10">
      <div className="mb-8 text-center">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#d4af37]/30 bg-[#d4af37]/10 px-4 py-1.5 text-xs font-medium tracking-[0.2em] text-[#f3d98b] uppercase">
          <EyeOff className="h-3.5 w-3.5" />
          The Blind Dating Experiment
        </div>
        <h1 className="font-display text-5xl font-semibold tracking-tight text-[#fff8ea] sm:text-6xl">
          Behind The Wall
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#b9ae9f] sm:text-base">
          No photos. No bios. No swiping. Just your first name, age, and city —
          fall in love sight unseen inside the Pods.
        </p>
      </div>

      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-[#d4af37]/25 bg-[#120f17]/90 p-7 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-xl sm:p-8">
        <div className="pointer-events-none absolute -top-24 left-1/2 h-48 w-72 -translate-x-1/2 rounded-full bg-[#d4af37]/15 blur-3xl" />

        <div className="relative mb-6 flex items-center justify-between border-b border-white/10 pb-4">
          <div>
            <p className="text-xs tracking-[0.18em] text-[#d4af37] uppercase">
              Pod Registration
            </p>
            <h2 className="font-display text-2xl font-semibold text-[#fff8ea]">
              Enter Your Pod
            </h2>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#d4af37]/40 bg-[#d4af37]/10 text-[#f3d98b]">
            <Sparkles className="h-5 w-5" />
          </div>
        </div>

        <form onSubmit={handleSubmit} className="relative space-y-5">
          <div>
            <label
              htmlFor="firstName"
              className="mb-1.5 block text-xs font-medium tracking-wider text-[#cfc4b4] uppercase"
            >
              First Name
            </label>
            <input
              id="firstName"
              type="text"
              required
              maxLength={40}
              placeholder="e.g. Jordan"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-base text-[#fff8ea] placeholder:text-white/25 focus:border-[#d4af37] focus:outline-none focus:ring-2 focus:ring-[#d4af37]/25"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-1">
              <label
                htmlFor="age"
                className="mb-1.5 block text-xs font-medium tracking-wider text-[#cfc4b4] uppercase"
              >
                Age
              </label>
              <input
                id="age"
                type="number"
                required
                min={18}
                max={99}
                placeholder="27"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-base text-[#fff8ea] placeholder:text-white/25 focus:border-[#d4af37] focus:outline-none focus:ring-2 focus:ring-[#d4af37]/25"
              />
            </div>

            <div className="col-span-2">
              <label
                htmlFor="city"
                className="mb-1.5 block text-xs font-medium tracking-wider text-[#cfc4b4] uppercase"
              >
                City
              </label>
              <input
                id="city"
                type="text"
                required
                maxLength={60}
                placeholder="e.g. Chicago"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-base text-[#fff8ea] placeholder:text-white/25 focus:border-[#d4af37] focus:outline-none focus:ring-2 focus:ring-[#d4af37]/25"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-200">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="group flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#c59b27] via-[#e7c766] to-[#c59b27] px-5 py-3.5 text-sm font-semibold tracking-wide text-[#140f06] shadow-[0_10px_30px_rgba(212,175,55,0.28)] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Opening Pod Lounge..." : "Step Into The Lounge"}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </button>
        </form>

        <div className="mt-6 grid grid-cols-3 gap-2 border-t border-white/10 pt-5 text-center text-[11px] text-[#9c9182]">
          <div>
            <p className="font-semibold text-[#e7c766]">1. The Lounge</p>
            <p className="mt-0.5">Match sight unseen</p>
          </div>
          <div>
            <p className="font-semibold text-[#e7c766]">2. The Pods</p>
            <p className="mt-0.5">Deep-question dates</p>
          </div>
          <div>
            <p className="font-semibold text-[#e7c766]">3. The Reveal</p>
            <p className="mt-0.5">Propose to meet</p>
          </div>
        </div>
      </div>
    </div>
  );
}
