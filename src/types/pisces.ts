export type NavSection = 'chat' | 'breathe' | 'constellation';

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}

export interface ChatThread {
  id: string;
  title: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface CelestialMoment {
  id: string;
  starId: string;
  source: 'conversation' | 'breathing';
  summary: string;
  timestamp: string;
}

export interface PiscesStar {
  id: string;
  name: string;
  designation: string;
  coordinates: string;
  meaning: string;
  x: number;
  y: number;
  magnitude: 'bright' | 'medium' | 'subtle';
  fishBranch: 'knot' | 'western' | 'northern';
}

export interface BreathingPattern {
  id: string;
  name: string;
  subtitle: string;
  inhale: number;
  holdIn: number;
  exhale: number;
  holdOut: number;
  recommendedCycles: number;
}
