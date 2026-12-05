import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import {
  Participant,
  PodDecision,
  PodMessage,
  PodSession,
  PublicPodView,
} from "./types";
import {
  POD_PROMPTS,
  PRACTICE_PERSONAS,
  pickPracticeReply,
} from "./pods-data";

interface StoreData {
  participants: Record<string, Participant>;
  pods: Record<string, PodSession>;
  waitingIds: string[];
  activePodByParticipant: Record<string, string>;
}

const STORE_KEY = "love_is_blind:state_v1";
const LOCAL_FILE = path.join(os.tmpdir(), "love-is-blind-pods-store.json");
const POD_DURATION_MS = 5 * 60 * 1000;
const ACTIVE_TTL_MS = 2 * 60 * 1000;

declare global {
  // eslint-disable-next-line no-var
  var __loveIsBlindStore: StoreData | undefined;
}

function getRedisConfig(): { url: string; token: string } | null {
  const url =
    process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "";
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";
  if (url && token) {
    return { url: url.replace(/\/$/, ""), token };
  }
  return null;
}

export function getStorageMode(): "redis" | "local" {
  return getRedisConfig() ? "redis" : "local";
}

function cloneEmpty(): StoreData {
  return {
    participants: {},
    pods: {},
    waitingIds: [],
    activePodByParticipant: {},
  };
}

async function readStore(): Promise<StoreData> {
  const redis = getRedisConfig();
  if (redis) {
    try {
      const res = await fetch(`${redis.url}/get/${STORE_KEY}`, {
        headers: { Authorization: `Bearer ${redis.token}` },
        cache: "no-store",
      });
      if (res.ok) {
        const payload = (await res.json()) as { result?: string | null };
        if (payload.result) {
          return JSON.parse(payload.result) as StoreData;
        }
      }
    } catch {
      // Fall back to in-memory/local store if Redis request fails transiently
    }
  }

  if (globalThis.__loveIsBlindStore) {
    return globalThis.__loveIsBlindStore;
  }

  try {
    if (fs.existsSync(LOCAL_FILE)) {
      const raw = fs.readFileSync(LOCAL_FILE, "utf8");
      const parsed = JSON.parse(raw) as StoreData;
      globalThis.__loveIsBlindStore = parsed;
      return parsed;
    }
  } catch {
    // Ignore file read errors in restricted environments
  }

  const fresh = cloneEmpty();
  globalThis.__loveIsBlindStore = fresh;
  return fresh;
}

async function writeStore(data: StoreData): Promise<void> {
  globalThis.__loveIsBlindStore = data;

  const redis = getRedisConfig();
  if (redis) {
    try {
      await fetch(`${redis.url}/set/${STORE_KEY}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${redis.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(JSON.stringify(data)),
      });
      return;
    } catch {
      // Fallback below
    }
  }

  try {
    fs.writeFileSync(LOCAL_FILE, JSON.stringify(data), "utf8");
  } catch {
    // Ignore if filesystem is read-only
  }
}

function normalizeCity(city: string): string {
  return city.trim().toLowerCase().replace(/\s+/g, " ");
}

function pruneStale(store: StoreData, now: number): void {
  store.waitingIds = store.waitingIds.filter((id) => {
    const p = store.participants[id];
    if (!p) return false;
    if (store.activePodByParticipant[id]) return false;
    return now - p.lastSeenAt <= ACTIVE_TTL_MS;
  });
}

function makeMessage(
  senderId: string,
  text: string,
  type: PodMessage["type"] = "chat"
): PodMessage {
  return {
    id: crypto.randomUUID(),
    senderId,
    text,
    createdAt: Date.now(),
    type,
  };
}

export async function registerParticipant(input: {
  firstName: string;
  age: number;
  city: string;
}): Promise<Participant> {
  const store = await readStore();
  const now = Date.now();
  const id = crypto.randomUUID();
  const participant: Participant = {
    id,
    firstName: input.firstName.trim(),
    age: input.age,
    city: input.city.trim(),
    cityNormalized: normalizeCity(input.city),
    createdAt: now,
    lastSeenAt: now,
  };

  store.participants[id] = participant;
  if (!store.waitingIds.includes(id)) {
    store.waitingIds.push(id);
  }
  pruneStale(store, now);
  await writeStore(store);
  return participant;
}

export async function getParticipant(id: string): Promise<Participant | null> {
  const store = await readStore();
  return store.participants[id] ?? null;
}

export async function getLoungeStatus(participantId: string): Promise<{
  participant: Participant | null;
  waitingCount: number;
  sameCityCount: number;
  activePodId: string | null;
  storageMode: "redis" | "local";
}> {
  const store = await readStore();
  const now = Date.now();
  const me = store.participants[participantId] ?? null;
  if (!me) {
    return {
      participant: null,
      waitingCount: 0,
      sameCityCount: 0,
      activePodId: null,
      storageMode: getStorageMode(),
    };
  }

  me.lastSeenAt = now;
  const rawPodId = store.activePodByParticipant[participantId] ?? null;
  const activePodId =
    rawPodId && store.pods[rawPodId]?.status !== "ended" ? rawPodId : null;
  if (!activePodId && rawPodId) {
    delete store.activePodByParticipant[participantId];
  }
  if (!activePodId && !store.waitingIds.includes(participantId)) {
    store.waitingIds.push(participantId);
  }
  pruneStale(store, now);
  await writeStore(store);

  const othersWaiting = store.waitingIds
    .filter((id) => id !== participantId)
    .map((id) => store.participants[id])
    .filter(Boolean);

  const sameCityCount = othersWaiting.filter(
    (p) => p.cityNormalized === me.cityNormalized
  ).length;

  return {
    participant: me,
    waitingCount: othersWaiting.length,
    sameCityCount,
    activePodId,
    storageMode: getStorageMode(),
  };
}

function buildNewPod(
  a: Participant,
  b: Participant,
  isPractice: boolean
): PodSession {
  const now = Date.now();
  const initialPrompt = POD_PROMPTS[0];
  const messages: PodMessage[] = [
    makeMessage(
      "system",
      `The wall is closed. You're in a blind pod with ${b.firstName} (${b.age}, ${b.city}).`,
      "system"
    ),
    makeMessage("system", `Pod Question #1: "${initialPrompt}"`, "prompt"),
  ];

  if (isPractice && b.botPersonaId) {
    const persona = PRACTICE_PERSONAS.find((p) => p.id === b.botPersonaId);
    if (persona) {
      messages.push(makeMessage(b.id, persona.openers[0], "chat"));
    }
  }

  return {
    id: crypto.randomUUID(),
    participantA: a.id,
    participantB: b.id,
    startedAt: now,
    endsAt: now + POD_DURATION_MS,
    status: "active",
    currentPromptIndex: 0,
    messages,
    decisions: {
      [a.id]: "pending",
      [b.id]: "pending",
    },
    revealShares: {},
    isPractice,
  };
}

export async function findOrCreateMatch(
  participantId: string,
  cityMode: "same-city" | "anywhere"
): Promise<{ matched: boolean; podId: string | null }> {
  const store = await readStore();
  const now = Date.now();
  const me = store.participants[participantId];
  if (!me) {
    return { matched: false, podId: null };
  }

  me.lastSeenAt = now;
  const existingPodId = store.activePodByParticipant[participantId];
  if (existingPodId && store.pods[existingPodId]) {
    const pod = store.pods[existingPodId];
    if (pod.status !== "ended") {
      await writeStore(store);
      return { matched: true, podId: existingPodId };
    }
  }

  pruneStale(store, now);
  if (!store.waitingIds.includes(participantId)) {
    store.waitingIds.push(participantId);
  }

  const candidates = store.waitingIds
    .filter((id) => id !== participantId)
    .map((id) => store.participants[id])
    .filter((p): p is Participant => Boolean(p && !p.isBot));

  let partner: Participant | undefined = candidates.find(
    (p) => p.cityNormalized === me.cityNormalized
  );

  if (!partner && cityMode === "anywhere") {
    partner = candidates[0];
  }

  if (!partner) {
    await writeStore(store);
    return { matched: false, podId: null };
  }

  const pod = buildNewPod(me, partner, false);
  store.pods[pod.id] = pod;
  store.activePodByParticipant[me.id] = pod.id;
  store.activePodByParticipant[partner.id] = pod.id;
  store.waitingIds = store.waitingIds.filter(
    (id) => id !== me.id && id !== partner.id
  );

  await writeStore(store);
  return { matched: true, podId: pod.id };
}

export async function createPracticePod(
  participantId: string,
  personaIndex?: number
): Promise<PodSession | null> {
  const store = await readStore();
  const me = store.participants[participantId];
  if (!me) return null;

  const chosen =
    PRACTICE_PERSONAS[
      typeof personaIndex === "number"
        ? personaIndex % PRACTICE_PERSONAS.length
        : Math.floor(Math.random() * PRACTICE_PERSONAS.length)
    ];

  const botId = `bot-${chosen.id}-${crypto.randomUUID().slice(0, 8)}`;
  const botParticipant: Participant = {
    id: botId,
    firstName: chosen.firstName,
    age: chosen.age,
    city: me.city || chosen.city,
    cityNormalized: normalizeCity(me.city || chosen.city),
    createdAt: Date.now(),
    lastSeenAt: Date.now(),
    isBot: true,
    botPersonaId: chosen.id,
  };

  store.participants[botId] = botParticipant;
  store.waitingIds = store.waitingIds.filter((id) => id !== participantId);

  const pod = buildNewPod(me, botParticipant, true);
  store.pods[pod.id] = pod;
  store.activePodByParticipant[me.id] = pod.id;
  store.activePodByParticipant[botId] = pod.id;

  await writeStore(store);
  return pod;
}

export async function getPublicPodView(
  podId: string,
  participantId: string
): Promise<PublicPodView | null> {
  const store = await readStore();
  const pod = store.pods[podId];
  if (!pod) return null;

  const isMember =
    pod.participantA === participantId || pod.participantB === participantId;
  if (!isMember) return null;

  const me = store.participants[participantId];
  const partnerId =
    pod.participantA === participantId ? pod.participantB : pod.participantA;
  const partner = store.participants[partnerId];
  if (!me || !partner) return null;

  me.lastSeenAt = Date.now();
  await writeStore(store);

  const myDecision = pod.decisions[participantId] ?? "pending";
  const partnerDecision = pod.decisions[partnerId] ?? "pending";

  return {
    pod,
    me,
    partner,
    myDecision,
    partnerDecisionStatus: partnerDecision === "pending" ? "pending" : "decided",
    mutualMatch: pod.status === "proposed",
    storageMode: getStorageMode(),
  };
}

export async function addPodMessage(
  podId: string,
  participantId: string,
  text: string
): Promise<PublicPodView | null> {
  const store = await readStore();
  const pod = store.pods[podId];
  if (!pod) return null;
  if (pod.participantA !== participantId && pod.participantB !== participantId) {
    return null;
  }

  const trimmed = text.trim();
  if (!trimmed) return getPublicPodView(podId, participantId);

  pod.messages.push(makeMessage(participantId, trimmed, "chat"));

  const partnerId =
    pod.participantA === participantId ? pod.participantB : pod.participantA;
  const partner = store.participants[partnerId];

  if (pod.isPractice && partner?.isBot && partner.botPersonaId) {
    const persona = PRACTICE_PERSONAS.find(
      (p) => p.id === partner.botPersonaId
    );
    if (persona) {
      const userTurnCount = pod.messages.filter(
        (m) => m.senderId === participantId && m.type === "chat"
      ).length;
      const reply = pickPracticeReply(persona, trimmed, userTurnCount);
      pod.messages.push(makeMessage(partner.id, reply, "chat"));
    }
  }

  await writeStore(store);
  return getPublicPodView(podId, participantId);
}

export async function advancePodPrompt(
  podId: string,
  participantId: string
): Promise<PublicPodView | null> {
  const store = await readStore();
  const pod = store.pods[podId];
  if (!pod) return null;
  if (pod.participantA !== participantId && pod.participantB !== participantId) {
    return null;
  }

  const nextIdx = (pod.currentPromptIndex + 1) % POD_PROMPTS.length;
  pod.currentPromptIndex = nextIdx;
  pod.messages.push(
    makeMessage(
      "system",
      `Pod Question #${nextIdx + 1}: "${POD_PROMPTS[nextIdx]}"`,
      "prompt"
    )
  );

  await writeStore(store);
  return getPublicPodView(podId, participantId);
}

export async function extendPodTimer(
  podId: string,
  participantId: string
): Promise<PublicPodView | null> {
  const store = await readStore();
  const pod = store.pods[podId];
  if (!pod) return null;
  if (pod.participantA !== participantId && pod.participantB !== participantId) {
    return null;
  }

  const base = Math.max(pod.endsAt, Date.now());
  pod.endsAt = base + 2 * 60 * 1000;
  const me = store.participants[participantId];
  pod.messages.push(
    makeMessage(
      "system",
      `${me?.firstName ?? "Your date"} added 2 more minutes to the pod clock.`,
      "system"
    )
  );

  await writeStore(store);
  return getPublicPodView(podId, participantId);
}

export async function submitPodDecision(
  podId: string,
  participantId: string,
  decision: Exclude<PodDecision, "pending">
): Promise<PublicPodView | null> {
  const store = await readStore();
  const pod = store.pods[podId];
  if (!pod) return null;
  if (pod.participantA !== participantId && pod.participantB !== participantId) {
    return null;
  }

  pod.decisions[participantId] = decision;
  const partnerId =
    pod.participantA === participantId ? pod.participantB : pod.participantA;
  const partner = store.participants[partnerId];
  const me = store.participants[participantId];

  if (pod.isPractice && partner?.isBot && partner.botPersonaId) {
    const persona = PRACTICE_PERSONAS.find(
      (p) => p.id === partner.botPersonaId
    );
    if (decision === "propose") {
      pod.decisions[partnerId] = "propose";
      if (persona) {
        pod.messages.push(makeMessage(partnerId, persona.proposalLine, "chat"));
      }
      pod.revealShares[partnerId] = {
        note: `So glad we stepped through the golden doors together! — ${partner.firstName}`,
        revealedAt: Date.now(),
      };
    } else {
      pod.decisions[partnerId] = "pass";
    }
  }

  const dA = pod.decisions[pod.participantA];
  const dB = pod.decisions[pod.participantB];

  if (dA === "propose" && dB === "propose") {
    pod.status = "proposed";
    pod.messages.push(
      makeMessage(
        "system",
        "Mutual connection! Both of you said YES behind the wall. The Golden Doors are open.",
        "system"
      )
    );
  } else if (dA === "pass" || dB === "pass") {
    pod.status = "ended";
    pod.messages.push(
      makeMessage(
        "system",
        `${me?.firstName ?? "A participant"} stepped out of the pod. Return to the lounge for your next blind date.`,
        "system"
      )
    );
  } else {
    pod.messages.push(
      makeMessage(
        "system",
        `${me?.firstName ?? "Your date"} locked in their final decision.`,
        "system"
      )
    );
  }

  await writeStore(store);
  return getPublicPodView(podId, participantId);
}

export async function submitRevealShare(
  podId: string,
  participantId: string,
  input: { contact?: string; note?: string }
): Promise<PublicPodView | null> {
  const store = await readStore();
  const pod = store.pods[podId];
  if (!pod || pod.status !== "proposed") return null;
  if (pod.participantA !== participantId && pod.participantB !== participantId) {
    return null;
  }

  pod.revealShares[participantId] = {
    contact: input.contact?.trim() || undefined,
    note: input.note?.trim() || undefined,
    revealedAt: Date.now(),
  };

  await writeStore(store);
  return getPublicPodView(podId, participantId);
}

export async function leavePod(
  podId: string,
  participantId: string
): Promise<void> {
  const store = await readStore();
  const pod = store.pods[podId];
  if (pod) {
    if (pod.status === "active") {
      pod.status = "ended";
      const me = store.participants[participantId];
      pod.messages.push(
        makeMessage(
          "system",
          `${me?.firstName ?? "Your date"} returned to the Pod Lounge.`,
          "system"
        )
      );
    }
    if (store.activePodByParticipant[participantId] === podId) {
      delete store.activePodByParticipant[participantId];
    }
  }
  const me = store.participants[participantId];
  if (me) {
    me.lastSeenAt = Date.now();
    if (!store.waitingIds.includes(participantId)) {
      store.waitingIds.push(participantId);
    }
  }
  await writeStore(store);
}
