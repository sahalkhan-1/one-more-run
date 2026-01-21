
export interface Entity {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type FaceState = 'NORMAL' | 'DANGER' | 'DEAD';

export interface Player extends Entity {
  vy: number;
  isJumping: boolean;
  color: string;
  glowColor: string;
  alive: boolean;
  faceState?: FaceState;
}

export interface Obstacle extends Entity {
  type: 'platform' | 'spike' | 'moving-platform' | 'sawblade';
  color: string;
  originY?: number;
  phase?: number;
  amplitude?: number;
  rotation?: number;
}

export interface BackgroundStreak {
  x: number;
  y: number;
  width: number;
  height: number;
  speedMultiplier: number;
  color: string;
  opacity: number;
}

export interface CityBuilding {
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  parallax: number;
}

export interface GameState {
  score: number;
  bestScore: number;
  speed: number;
  active: boolean;
  isFirstRun: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}
