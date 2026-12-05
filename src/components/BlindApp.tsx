"use client";

import { useCallback, useEffect, useState } from "react";
import { EntryForm } from "./EntryForm";
import { PodLounge } from "./PodLounge";
import { PodRoom } from "./PodRoom";

interface SessionState {
  participant: {
    id: string;
    firstName: string;
    age: number;
    city: string;
  };
  storageMode: "redis" | "local";
}

const SESSION_KEY = "love-is-blind:session:v1";

export function BlindApp() {
  const [session, setSession] = useState<SessionState | null>(null);
  const [activePodId, setActivePodId] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SessionState;
        if (parsed?.participant?.id) {
          setSession(parsed);
        }
      }
    } catch {
      // Ignore storage error
    } finally {
      setHydrated(true);
    }
  }, []);

  const handleJoined = useCallback((data: SessionState) => {
    setSession(data);
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(data));
    } catch {
      // Ignore
    }
  }, []);

  const handleResetProfile = useCallback(() => {
    setActivePodId(null);
    setSession(null);
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const handleMatched = useCallback((podId: string) => {
    setActivePodId(podId);
  }, []);

  const handleExitToLounge = useCallback(() => {
    setActivePodId(null);
  }, []);

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-[#b9ae9f]">
        Entering Behind The Wall...
      </div>
    );
  }

  if (!session) {
    return <EntryForm onJoined={handleJoined} />;
  }

  if (activePodId) {
    return (
      <PodRoom
        podId={activePodId}
        participantId={session.participant.id}
        onExitToLounge={handleExitToLounge}
      />
    );
  }

  return (
    <PodLounge
      participant={session.participant}
      storageMode={session.storageMode}
      onMatched={handleMatched}
      onResetProfile={handleResetProfile}
    />
  );
}
