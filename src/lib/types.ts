export interface Participant {
  id: string;
  firstName: string;
  age: number;
  city: string;
  cityNormalized: string;
  createdAt: number;
  lastSeenAt: number;
  isBot?: boolean;
  botPersonaId?: string;
}

export interface PodMessage {
  id: string;
  senderId: string;
  text: string;
  createdAt: number;
  type: "chat" | "system" | "prompt";
}

export type PodDecision = "pending" | "propose" | "pass";

export type PodStatus = "active" | "proposed" | "ended";

export interface RevealShare {
  contact?: string;
  note?: string;
  revealedAt: number;
}

export interface PodSession {
  id: string;
  participantA: string;
  participantB: string;
  startedAt: number;
  endsAt: number;
  status: PodStatus;
  currentPromptIndex: number;
  messages: PodMessage[];
  decisions: Record<string, PodDecision>;
  revealShares: Record<string, RevealShare>;
  isPractice?: boolean;
}

export interface PublicPodView {
  pod: PodSession;
  me: Participant;
  partner: Participant;
  myDecision: PodDecision;
  partnerDecisionStatus: "pending" | "decided";
  mutualMatch: boolean;
  storageMode: "redis" | "local";
}
