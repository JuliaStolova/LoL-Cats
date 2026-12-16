import type { RiotPosition, Role } from './types';

export interface RoleInfo {
  id: Role;
  label: string;
  short: string;
}

/** The five roles in draft order (top → support). */
export const ROLES: RoleInfo[] = [
  { id: 'top', label: 'Top', short: 'TOP' },
  { id: 'jungle', label: 'Jungle', short: 'JGL' },
  { id: 'mid', label: 'Mid', short: 'MID' },
  { id: 'adc', label: 'Bot', short: 'ADC' },
  { id: 'support', label: 'Support', short: 'SUP' },
];

export const ROLE_IDS: Role[] = ROLES.map((r) => r.id);

export const roleInfo = (role: Role): RoleInfo => ROLES.find((r) => r.id === role) ?? ROLES[0];

/** Our role id → Riot's position name (match data, CommunityDragon). */
export const POSITION_OF: Record<Role, RiotPosition> = {
  top: 'TOP',
  jungle: 'JUNGLE',
  mid: 'MIDDLE',
  adc: 'BOTTOM',
  support: 'UTILITY',
};

/** Riot's position name → our role id. */
export const ROLE_OF: Record<RiotPosition, Role> = {
  TOP: 'top',
  JUNGLE: 'jungle',
  MIDDLE: 'mid',
  BOTTOM: 'adc',
  UTILITY: 'support',
};

/** Human label for a Riot position. */
export const POSITION_LABEL: Record<RiotPosition, string> = {
  TOP: 'Top',
  JUNGLE: 'Jungle',
  MIDDLE: 'Mid',
  BOTTOM: 'Bot',
  UTILITY: 'Support',
};

export const RIOT_POSITIONS: RiotPosition[] = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY'];

export const isRiotPosition = (x: unknown): x is RiotPosition => RIOT_POSITIONS.includes(x as RiotPosition);
