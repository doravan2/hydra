
export type AttributeKey = 'FOR' | 'AGI' | 'VIT' | 'INT' | 'PER';

export interface Attributes {
  FOR: number;
  AGI: number;
  VIT: number;
  INT: number;
  PER: number;
}

export interface Skill {
  id: string;
  name: string;
  attribute: AttributeKey;
  value: number; // 0 to 20
  description: string;
}

export type MainClass = 'Especialista' | 'Combatente' | 'Ocultista';
export type SubClass = 'Médico' | 'Químico' | 'Sorrateiro' | 'Lutador' | 'Comandante' | 'Nenhuma';

export type ItemCategory = 'Arma Melee' | 'Arma Distância' | 'Utilitário' | 'Corporal';
export type ElementalAffinity = 'Sangue' | 'Morte' | 'Conhecimento' | 'Energia' | 'Medo' | 'Nenhum';
export type AmmoType = 'Pequena' | 'Média' | 'Pesada' | 'Especial';

/**
 * Interface para os atributos base das classes e trilhas
 */
export interface ClassStats {
  name: string;
  hp: number;
  san: number;
  pe: number;
  rituals: number;
  armor: number;
  resistance: number;
  description: string;
  resistanceNote?: string;
}

export interface ItemBonus {
  id: string;
  type: 'skill' | 'custom';
  targetId?: string; // ID da perícia se for do tipo skill
  label: string;     // Nome da perícia ou nome customizado
  value: number;
}

export interface Item {
  id: string;
  name: string;
  weight: number;
  quantity: number;
  category: ItemCategory;
  description: string;
  stats?: string;
  armor?: number;
  resistance?: number;
  effect?: string;
  affinity?: ElementalAffinity;
  elementalDamage?: string;
  photo?: string;
  region?: string; 
  uses?: string;   // Legacy or display string
  currentUses?: number; // Numeric tracking
  maxUses?: number;    // Numeric tracking
  ammoType?: AmmoType;
  ammoCount?: number;
  damageType?: string;
  wielding?: string;
  bonuses: ItemBonus[];
  isEquipped?: boolean;
}

export type AbilityType = 'habilidades' | 'passivas' | 'habilidade de item';

export interface Ability {
  id: string;
  name: string;
  type: AbilityType;
  description: string;
  peCost?: number;
  sanCost?: number;
  maxUses?: number;
  currentUses: number;
  battleUses?: string;
  linkedItemId?: string;
}

export interface Character {
  id: string;
  name: string;
  photo?: string;
  class: MainClass;
  subclass: SubClass;
  level: number;
  attributes: Attributes;
  skills: Skill[]; 
  abilities: Ability[]; 
  hpCurrent: number;
  hpMax: number;
  hpBonus: number;
  hpPenalty: number;
  sanCurrent: number;
  sanMax: number;
  sanBonus: number;
  sanPenalty: number;
  peCurrent: number;
  peMax: number;
  peBonus: number;
  pePenalty: number;
  inventory: Item[];
  rituals: Ritual[];
  pityPoints: number;
  movement: number;
  elementalAffinity: ElementalAffinity;
}

export interface Ritual {
  id: string;
  name: string;
  element: ElementalAffinity | string;
  level: number;
  costSan: string;
  costPE: string;
  range: string;
  duration: string;
  description: string;
  effect: string;
  dt: string;
  trueForm?: {
    name: string;
    effect: string;
    costSan: string;
    costPE: string;
    range?: string;
    duration?: string;
    requirement?: string;
    affinityRequired?: boolean;
    dt?: string;
  };
  isCustom?: boolean;
}

export interface RollResult {
  label: string;
  rollMode: 'normal' | 'advantage' | 'disadvantage';
  diceCount: number;
  sides: number;
  bonus: number;
  calcType: 'sum' | 'check';
  total: number;
  dice: number[];
  isCrit?: boolean;
  expression?: string;
  detailedDice?: {
    label: string;
    dice: number[];
    total: number;
    isFixed?: boolean;
    type?: string;
  }[];
  elementalResult?: {
    total: number;
    type: ElementalAffinity;
    expression: string;
  };
}
