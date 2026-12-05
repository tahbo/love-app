"use client";

import { useEffect, useState } from "react";
import {
  MapPin,
  Users,
  Sparkles,
  Copy,
  Check,
  Loader2,
  LogOut,
  HeartHandshake,
} from "lucide-react";

interface ParticipantSummary {
  id: string;
  firstName: string;
  age: number;
  city: string;
}

interface PodLoungeProps {
  participant: ParticipantSummary;
  storageMode: "redis" | "local";
  onMatched: (podId: string) => void;
  onResetProfile: () => void;
}

export function PodLounge({
  participant,
  storageMode,
  onMatched,
  onResetProfile,
}: PodLoungeProps) {
  const [waitingCount, setWaitingCount] = useState(0);
  const [sameCityCount, setSameCityCount] = useState(0);
  const [cityMode, setCityMode] = useState<"same-city" | "anywhere">(
    "anywhere"
  );
  const [searching, setSearching] = useState(false);
  const [copied, setCopied] = useState(false);
  const [startingPractice, setStartingPractice] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function pollLounge() {
      try {
        const res = await fetch(
          `/api/lounge?participantId=${encodeURIComponent(participant.id)}`,
          { cache: "no-store" }
        );
        if (res.status === 404) {
          if (!cancelled) onResetProfile();
          return;
        }
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;

        setWaitingCount(data.waitingCount ?? 0);
        setSameCityCount(data.sameCityCount ?? 0);
        if (data.activePodId) {
          onMatched(data.activePodId);
          return;
        }

        if (searching) {
          const matchRes = await fetch("/api/lounge", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              participantId: participant.id,
              action: "match",
              cityMode,
            }),
          });
          if (matchRes.ok) {
            const matchData = await matchRes.json();
            if (!cancelled && matchData.matched && matchData.podId) {
              onMatched(matchData.podId);
            }
          }
        }
      } catch {
        // Silent retry on next poll
      }
    }

    pollLounge();
    const interval = setInterval(pollLounge, 2200);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [participant.id, searching, cityMode, onMatched, onResetProfile]);

  async function handleStartSearch() {
    setStatusError(null);
    setSearching(true);
    try {
      const res = await fetch("/api/lounge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          participantId: participant.id,
          action: "match",
          cityMode,
        }),
      });
      const data = await res.json();
      if (data.matched && data.podId) {
        onMatched(data.podId);
      }
    } catch {
      setStatusError("Could not search for a pod right now.");
      setSearching(false);
    }
  }

  async function handlePracticePod(personaIndex?: number) {
    setStatusError(null);
    setStartingPractice(true);
    try {
      const res = await fetch("/api/lounge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          participantId: participant.id,
          action: "practice",
          personaIndex,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusError(data.error || "Unable to open practice pod.");
        return;
      }
      if (data.podId) {
        onMatched(data.podId);
      }
    } catch {
      setStatusError("Unable to open practice pod.");
    } finally {
      setStartingPractice(false);
    }
  }

  async function handleCopyInvite() {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unsupported
    }
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center px-4 py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.2em] text-[#d4af37] uppercase">
            The Pod Lounge
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#fff8ea] sm:text-4xl">
            Welcome, {participant.firstName}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <div className="rounded-full border border-[#d4af37]/30 bg-[#14111a] px-4 py-2 text-xs text-[#e9decb]">
            <span className="font-semibold text-[#f3d98b]">
              {participant.firstName}
            </span>{" "}
            • {participant.age} •{" "}
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3 w-3 text-[#d4af37]" />
              {participant.city}
            </span>
          </div>
          <button
            onClick={onResetProfile}
            title="Exit Lounge"
            className="rounded-full border border-white/15 bg-white/5 p-2 text-[#b9ae9f] transition hover:border-white/30 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-5">
        <div className="relative overflow-hidden rounded-3xl border border-[#d4af37]/25 bg-[#120f17]/90 p-6 shadow-2xl md:col-span-3 sm:p-7">
          <div className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-[#d4af37]/10 blur-3xl" />

          <div className="mb-5 flex items-center justify-between">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-200">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              {waitingCount} {waitingCount === 1 ? "single" : "singles"} in
              lounge
              {sameCityCount > 0 && ` (${sameCityCount} in ${participant.city})`}
            </span>
            <span className="text-[11px] text-[#9c9182]">
              {storageMode === "redis" ? "Live Multi-User" : "Preview Store"}
            </span>
          </div>

          <h2 className="font-display text-2xl font-semibold text-[#fff8ea]">
            Ready for a Blind Pod Date?
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#b9ae9f]">
            You&apos;ll be paired behind an opaque glowing wall. Neither of you
            sees a photo — only first name, age, city, and what you say.
          </p>

          <div className="mt-5">
            <p className="mb-2 text-xs font-medium tracking-wider text-[#cfc4b4] uppercase">
              Location Preference
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setCityMode("same-city")}
                className={`rounded-xl border px-3.5 py-2.5 text-left text-xs transition ${
                  cityMode === "same-city"
                    ? "border-[#d4af37] bg-[#d4af37]/15 text-[#fff6d6]"
                    : "border-white/10 bg-black/30 text-[#a59a8b] hover:border-white/25"
                }`}
              >
                <p className="font-semibold">Same City Only</p>
                <p className="mt-0.5 text-[11px] opacity-80">
                  {participant.city} singles
                </p>
              </button>
              <button
                type="button"
                onClick={() => setCityMode("anywhere")}
                className={`rounded-xl border px-3.5 py-2.5 text-left text-xs transition ${
                  cityMode === "anywhere"
                    ? "border-[#d4af37] bg-[#d4af37]/15 text-[#fff6d6]"
                    : "border-white/10 bg-black/30 text-[#a59a8b] hover:border-white/25"
                }`}
              >
                <p className="font-semibold">City First, Then All</p>
                <p className="mt-0.5 text-[11px] opacity-80">
                  Fastest blind match
                </p>
              </button>
            </div>
          </div>

          {statusError && (
            <div className="mt-4 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-2 text-xs text-rose-200">
              {statusError}
            </div>
          )}

          <div className="mt-6 flex flex-col gap-3">
            {!searching ? (
              <button
                type="button"
                onClick={handleStartSearch}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#c59b27] via-[#e7c766] to-[#c59b27] px-5 py-3.5 text-sm font-semibold text-[#140f06] shadow-[0_10px_30px_rgba(212,175,55,0.25)] transition hover:brightness-105"
              >
                <Users className="h-4 w-4" />
                Find a Live Pod Date
              </button>
            ) : (
              <div className="flex items-center justify-between rounded-xl border border-[#d4af37]/40 bg-[#d4af37]/10 px-4 py-3">
                <div className="flex items-center gap-3 text-sm text-[#f3d98b]">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Listening for your pod match...</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSearching(false)}
                  className="text-xs font-medium text-[#cfc4b4] underline-offset-4 hover:underline"
                >
                  Cancel
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleCopyInvite}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-medium text-[#e6dccb] transition hover:border-[#d4af37]/40 hover:bg-white/10"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  Link copied! Open in another window or send to a friend
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#d4af37]" />
                  Invite Someone / Test in a Second Tab
                </>
              )}
            </button>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-3xl border border-white/10 bg-[#120f17]/75 p-6 md:col-span-2">
          <div>
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-[#b76e79]/40 bg-[#b76e79]/15 px-3 py-1 text-[11px] font-medium text-[#f2b8c2]">
              <Sparkles className="h-3 w-3" />
              Solo Preview
            </div>
            <h3 className="font-display text-xl font-semibold text-[#fff8ea]">
              No one else online yet?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#a99d8d]">
              Step into a simulated Pod Date right now to experience the timer,
              Pod Question deck, gold notebook, and the Golden Doors reveal.
            </p>
          </div>

          <div className="mt-5 space-y-2.5">
            {[
              { name: "Maya, 27", vibe: "Warm & intentional", idx: 0 },
              { name: "Leo, 29", vibe: "Playful & spontaneous", idx: 1 },
              { name: "Sienna, 26", vibe: "Deep & reflective", idx: 2 },
            ].map((p) => (
              <button
                key={p.name}
                type="button"
                disabled={startingPractice}
                onClick={() => handlePracticePod(p.idx)}
                className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-black/35 px-4 py-3 text-left transition hover:border-[#d4af37]/50 hover:bg-[#d4af37]/10 disabled:opacity-50"
              >
                <div>
                  <p className="text-sm font-medium text-[#fff8ea]">{p.name}</p>
                  <p className="text-[11px] text-[#9c9182]">{p.vibe}</p>
                </div>
                <HeartHandshake className="h-4 w-4 text-[#d4af37]" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
