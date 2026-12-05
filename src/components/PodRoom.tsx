"use client";

import { useEffect, useRef, useState, FormEvent } from "react";
import {
  Clock,
  Send,
  Sparkles,
  BookOpen,
  Heart,
  X,
  ArrowLeft,
  Plus,
  DoorOpen,
  MapPin,
} from "lucide-react";
import type { PublicPodView } from "@/lib/types";
import { POD_PROMPTS } from "@/lib/pods-data";

interface PodRoomProps {
  podId: string;
  participantId: string;
  onExitToLounge: () => void;
}

function formatCountdown(msRemaining: number): string {
  const totalSec = Math.max(0, Math.floor(msRemaining / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function PodRoom({
  podId,
  participantId,
  onExitToLounge,
}: PodRoomProps) {
  const [view, setView] = useState<PublicPodView | null>(null);
  const [draft, setDraft] = useState("");
  const [notes, setNotes] = useState("");
  const [showNotebook, setShowNotebook] = useState(false);
  const [sending, setSending] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [revealContact, setRevealContact] = useState("");
  const [revealNote, setRevealNote] = useState("");
  const [revealSaved, setRevealSaved] = useState(false);
  const [doorsAnimated, setDoorsAnimated] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(`lib-notes:${podId}:${participantId}`);
      if (saved) setNotes(saved);
    } catch {
      // Ignore storage errors
    }
  }, [podId, participantId]);

  useEffect(() => {
    try {
      localStorage.setItem(`lib-notes:${podId}:${participantId}`, notes);
    } catch {
      // Ignore storage errors
    }
  }, [notes, podId, participantId]);

  useEffect(() => {
    const tick = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(tick);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadPod() {
      try {
        const res = await fetch(
          `/api/pods/${encodeURIComponent(podId)}?participantId=${encodeURIComponent(
            participantId
          )}`,
          { cache: "no-store" }
        );
        if (!res.ok) return;
        const data = (await res.json()) as PublicPodView;
        if (!cancelled) {
          setView(data);
        }
      } catch {
        // Silent retry
      }
    }

    loadPod();
    const interval = setInterval(loadPod, 1800);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [podId, participantId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [view?.pod.messages.length]);

  useEffect(() => {
    if (view?.mutualMatch) {
      const t = setTimeout(() => setDoorsAnimated(true), 220);
      return () => clearTimeout(t);
    }
    setDoorsAnimated(false);
  }, [view?.mutualMatch]);

  async function podAction(payload: Record<string, unknown>) {
    const res = await fetch(`/api/pods/${encodeURIComponent(podId)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ participantId, ...payload }),
    });
    if (res.ok) {
      const updated = (await res.json()) as PublicPodView;
      setView(updated);
    }
  }

  async function handleSend(e: FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    setDraft("");
    try {
      await podAction({ action: "message", text });
    } finally {
      setSending(false);
    }
  }

  async function handleLeave() {
    await fetch(`/api/pods/${encodeURIComponent(podId)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ participantId, action: "leave" }),
    });
    onExitToLounge();
  }

  async function handleShareReveal(e: FormEvent) {
    e.preventDefault();
    await podAction({
      action: "reveal-share",
      contact: revealContact,
      note: revealNote,
    });
    setRevealSaved(true);
  }

  if (!view) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="rounded-2xl border border-[#d4af37]/30 bg-[#120f17] px-6 py-5 text-sm text-[#e7c766]">
          Dimming the lights and opening your Pod...
        </div>
      </div>
    );
  }

  const { pod, me, partner, myDecision, partnerDecisionStatus, mutualMatch } =
    view;
  const remainingMs = pod.endsAt - nowMs;
  const currentPrompt =
    POD_PROMPTS[pod.currentPromptIndex % POD_PROMPTS.length];
  const partnerReveal = pod.revealShares[partner.id];

  if (mutualMatch) {
    return (
      <div className="relative mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center overflow-hidden px-4 py-10">
        {/* Animated Golden Doors Overlay */}
        <div
          className={`pointer-events-none fixed inset-y-0 left-0 z-30 w-1/2 border-r-2 border-[#f3d98b]/60 bg-gradient-to-br from-[#2b210e] via-[#8b6a1d] to-[#3a2b0f] shadow-2xl ${
            doorsAnimated ? "door-left-open" : ""
          }`}
        />
        <div
          className={`pointer-events-none fixed inset-y-0 right-0 z-30 w-1/2 border-l-2 border-[#f3d98b]/60 bg-gradient-to-bl from-[#2b210e] via-[#8b6a1d] to-[#3a2b0f] shadow-2xl ${
            doorsAnimated ? "door-right-open" : ""
          }`}
        />

        <div className="relative z-10 w-full rounded-3xl border border-[#d4af37]/45 bg-[#120f17]/95 p-7 text-center shadow-[0_30px_100px_rgba(212,175,55,0.25)] sm:p-10">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-[#f3d98b]/50 bg-[#d4af37]/15 text-[#f3d98b]">
            <DoorOpen className="h-7 w-7" />
          </div>
          <p className="text-xs font-semibold tracking-[0.25em] text-[#d4af37] uppercase">
            The Reveal — Mutual Yes
          </p>
          <h1 className="font-display mt-2 text-4xl font-semibold text-[#fff8ea] sm:text-5xl">
            The Golden Doors Are Open
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm text-[#c5b9a8]">
            You both chose each other sight unseen. Love started behind the wall
            — now step out into the real world together.
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/15 bg-black/40 p-5 text-left">
              <p className="text-[11px] tracking-widest text-[#d4af37] uppercase">
                You
              </p>
              <p className="font-display mt-1 text-2xl font-semibold text-[#fff8ea]">
                {me.firstName}, {me.age}
              </p>
              <p className="mt-1 inline-flex items-center gap-1 text-xs text-[#b9ae9f]">
                <MapPin className="h-3.5 w-3.5 text-[#d4af37]" />
                {me.city}
              </p>
            </div>

            <div className="rounded-2xl border border-[#d4af37]/40 bg-[#d4af37]/10 p-5 text-left">
              <p className="text-[11px] tracking-widest text-[#f3d98b] uppercase">
                Your Fiancé(e) in the Pods
              </p>
              <p className="font-display mt-1 text-2xl font-semibold text-[#fff8ea]">
                {partner.firstName}, {partner.age}
              </p>
              <p className="mt-1 inline-flex items-center gap-1 text-xs text-[#e6dccb]">
                <MapPin className="h-3.5 w-3.5 text-[#f3d98b]" />
                {partner.city}
              </p>
              {partnerReveal && (
                <div className="mt-3 rounded-xl border border-[#d4af37]/30 bg-black/40 p-3 text-xs text-[#f8eedb]">
                  {partnerReveal.note && (
                    <p className="italic">&ldquo;{partnerReveal.note}&rdquo;</p>
                  )}
                  {partnerReveal.contact && (
                    <p className="mt-1.5 font-semibold text-[#f3d98b]">
                      Contact: {partnerReveal.contact}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          <form
            onSubmit={handleShareReveal}
            className="mt-6 rounded-2xl border border-white/10 bg-black/35 p-5 text-left"
          >
            <p className="text-xs font-semibold tracking-wider text-[#f3d98b] uppercase">
              Optional Post-Reveal Card for {partner.firstName}
            </p>
            <p className="mt-1 text-xs text-[#9c9182]">
              Only shared now that you both said yes. Leave a first-meet note
              or a way to connect outside the Pods.
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                placeholder="Social handle or number (optional)"
                value={revealContact}
                onChange={(e) => {
                  setRevealContact(e.target.value);
                  setRevealSaved(false);
                }}
                className="rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-[#fff8ea] placeholder:text-white/25 focus:border-[#d4af37] focus:outline-none"
              />
              <input
                type="text"
                placeholder="First words when the doors open..."
                value={revealNote}
                onChange={(e) => {
                  setRevealNote(e.target.value);
                  setRevealSaved(false);
                }}
                className="rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-[#fff8ea] placeholder:text-white/25 focus:border-[#d4af37] focus:outline-none"
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <button
                type="submit"
                className="rounded-xl bg-[#d4af37] px-4 py-2 text-xs font-semibold text-[#140f06] transition hover:brightness-105"
              >
                {revealSaved ? "Reveal Card Sent" : "Send Reveal Card"}
              </button>
              <button
                type="button"
                onClick={handleLeave}
                className="inline-flex items-center gap-1.5 text-xs text-[#b9ae9f] hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Return to Pod Lounge
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex h-screen max-w-5xl flex-col px-3 py-3 sm:px-6 sm:py-5">
      {/* Top Pod Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#d4af37]/25 bg-[#120f17]/90 px-4 py-3 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleLeave}
            className="rounded-full border border-white/15 bg-white/5 p-2 text-[#b9ae9f] transition hover:text-white"
            title="Return to Lounge"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <div className="relative flex h-11 w-11 items-center justify-center rounded-full border border-[#d4af37]/50 bg-[#d4af37]/10">
            <span className="pod-wall-glow absolute inset-0 rounded-full bg-[#d4af37]/20" />
            <span className="font-display relative text-lg font-semibold text-[#f3d98b]">
              {partner.firstName.charAt(0).toUpperCase()}
            </span>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-xl font-semibold text-[#fff8ea] sm:text-2xl">
                {partner.firstName}
              </h1>
              <span className="rounded-full border border-[#d4af37]/30 bg-[#d4af37]/10 px-2.5 py-0.5 text-[11px] text-[#f3d98b]">
                {partner.age} • {partner.city}
              </span>
            </div>
            <p className="text-[11px] text-[#9c9182]">
              Opaque wall active — photos hidden until mutual proposal
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div
            className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-mono ${
              remainingMs <= 60_000
                ? "border-rose-400/40 bg-rose-500/15 text-rose-200"
                : "border-white/15 bg-black/40 text-[#e6dccb]"
            }`}
          >
            <Clock className="h-3.5 w-3.5 text-[#d4af37]" />
            {formatCountdown(remainingMs)}
          </div>

          <button
            type="button"
            onClick={() => podAction({ action: "extend" })}
            disabled={pod.status !== "active"}
            className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-[#e6dccb] transition hover:border-[#d4af37]/40 disabled:opacity-40"
          >
            <Plus className="h-3 w-3 text-[#d4af37]" />
            2m
          </button>

          <button
            type="button"
            onClick={() => setShowNotebook((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition ${
              showNotebook
                ? "border-[#d4af37] bg-[#d4af37]/20 text-[#fff6d6]"
                : "border-white/15 bg-white/5 text-[#e6dccb] hover:border-[#d4af37]/40"
            }`}
          >
            <BookOpen className="h-3.5 w-3.5 text-[#d4af37]" />
            <span className="hidden sm:inline">Notebook</span>
          </button>
        </div>
      </header>

      {/* Main Pod Body */}
      <div className="mt-3 grid min-h-0 flex-1 gap-3 md:grid-cols-12">
        <div
          className={`flex min-h-0 flex-col overflow-hidden rounded-3xl border border-[#d4af37]/20 bg-[#120f17]/85 ${
            showNotebook ? "md:col-span-8" : "md:col-span-12"
          }`}
        >
          {/* Pod Prompt Banner */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-gradient-to-r from-[#d4af37]/10 via-transparent to-[#b76e79]/10 px-4 py-3">
            <div className="flex items-start gap-2.5">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#f3d98b]" />
              <p className="text-xs leading-relaxed text-[#f1e6d2] sm:text-sm">
                <span className="font-semibold text-[#f3d98b]">
                  Pod Question:
                </span>{" "}
                {currentPrompt}
              </p>
            </div>
            <button
              type="button"
              disabled={pod.status !== "active"}
              onClick={() => podAction({ action: "next-prompt" })}
              className="shrink-0 rounded-lg border border-[#d4af37]/35 bg-[#d4af37]/10 px-3 py-1 text-[11px] font-medium text-[#f3d98b] transition hover:bg-[#d4af37]/20 disabled:opacity-40"
            >
              Next Question
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {pod.messages.map((msg) => {
              if (msg.type === "system" || msg.type === "prompt") {
                return (
                  <div key={msg.id} className="flex justify-center">
                    <div
                      className={`max-w-lg rounded-2xl px-4 py-2 text-center text-xs ${
                        msg.type === "prompt"
                          ? "border border-[#d4af37]/30 bg-[#d4af37]/10 text-[#f5df9d]"
                          : "bg-white/5 text-[#9c9182]"
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                );
              }

              const isMe = msg.senderId === participantId;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    isMe ? "items-end" : "items-start"
                  }`}
                >
                  <span className="mb-1 px-1 text-[10px] tracking-wider text-[#8e8375] uppercase">
                    {isMe ? me.firstName : partner.firstName}
                  </span>
                  <div
                    className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed sm:max-w-[70%] ${
                      isMe
                        ? "rounded-br-sm bg-gradient-to-br from-[#d4af37] to-[#b58b1f] text-[#140f06] font-medium"
                        : "rounded-bl-sm border border-white/10 bg-[#1d1826] text-[#f5efe6]"
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          {/* Decision & Composer Footer */}
          <div className="border-t border-white/10 bg-black/35 p-3 sm:p-4">
            {pod.status === "ended" ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                <p className="text-sm text-[#d6cab9]">
                  This pod date has ended. Ready to meet someone new behind the
                  wall?
                </p>
                <button
                  type="button"
                  onClick={handleLeave}
                  className="rounded-xl bg-[#d4af37] px-4 py-2 text-xs font-semibold text-[#140f06]"
                >
                  Back to Pod Lounge
                </button>
              </div>
            ) : (
              <>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#d4af37]/25 bg-[#d4af37]/5 px-3.5 py-2.5">
                  <div className="text-xs text-[#d6cab9]">
                    {myDecision === "pending" ? (
                      <span>
                        Felt a real spark? Propose behind the wall to unlock{" "}
                        <strong className="text-[#f3d98b]">The Reveal</strong>.
                      </span>
                    ) : (
                      <span className="text-[#f3d98b]">
                        Your choice is locked in.{" "}
                        {partnerDecisionStatus === "pending"
                          ? `Waiting for ${partner.firstName}...`
                          : ""}
                      </span>
                    )}
                  </div>

                  {myDecision === "pending" && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          podAction({ action: "decide", decision: "pass" })
                        }
                        className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-[#cfc4b4] transition hover:border-rose-400/40 hover:text-rose-200"
                      >
                        <X className="h-3.5 w-3.5" />
                        Pass
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          podAction({ action: "decide", decision: "propose" })
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#c59b27] to-[#e7c766] px-3.5 py-1.5 text-xs font-semibold text-[#140f06] shadow-md transition hover:brightness-105"
                      >
                        <Heart className="h-3.5 w-3.5 fill-current" />
                        Propose (Say Yes)
                      </button>
                    </div>
                  )}
                </div>

                <form onSubmit={handleSend} className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder={`Speak through the wall to ${partner.firstName}...`}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    className="flex-1 rounded-xl border border-white/15 bg-black/45 px-4 py-3 text-sm text-[#fff8ea] placeholder:text-white/30 focus:border-[#d4af37] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!draft.trim() || sending}
                    className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#d4af37] text-[#140f06] transition hover:brightness-105 disabled:opacity-40"
                    aria-label="Send message"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </>
            )}
          </div>
        </div>

        {/* Gold Notebook Sidebar */}
        {showNotebook && (
          <aside className="flex flex-col rounded-3xl border border-[#d4af37]/30 bg-[#15111b] p-4 md:col-span-4">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-[#f3d98b]" />
                <h2 className="font-display text-lg font-semibold text-[#fff8ea]">
                  Pod Gold Notebook
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowNotebook(false)}
                className="text-[#9c9182] hover:text-white md:hidden"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mb-3 text-[11px] text-[#9c9182]">
              Private notes on {partner.firstName}. Saved only on your device.
            </p>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Core values, green flags, favorite moments..."
              className="min-h-[180px] flex-1 resize-none rounded-2xl border border-[#d4af37]/20 bg-black/40 p-3.5 text-sm leading-relaxed text-[#f5efe6] placeholder:text-white/25 focus:border-[#d4af37] focus:outline-none"
            />
          </aside>
        )}
      </div>
    </div>
  );
}
