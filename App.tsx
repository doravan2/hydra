
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { 
  Shield, Brain, Heart, Zap, Ghost, 
  Activity, Swords, Backpack, Skull, 
  Plus, Minus, RefreshCw, AlertTriangle,
  User, Save, FileDown, Trash2, 
  Settings2, Dna, ChevronLeft, MoreVertical, X, ArrowRight, Camera,
  Target, Package, Shirt, Info, Dice5, Image as ImageIcon,
  Dices, ZapOff, TrendingUp, Play, Check, Flame, Edit3, Hash, Tag,
  Crosshair, BookOpen, Layers, Sparkles, PenTool, Search, Wand2,
  CircleAlert, Fingerprint, Eye, Disc
} from 'lucide-react';
import { Character, AttributeKey, Item, Ritual, Skill, MainClass, SubClass, ItemCategory, ElementalAffinity, RollResult, Ability, AbilityType, ItemBonus, AmmoType } from './types';
import { CLASS_HIERARCHY, SUBCLASS_STATS, INITIAL_SKILLS, GRIMOIRE } from './constants';
import { DiceRoller } from './components/DiceRoller';

const secureRandomInt = (min: number, max: number) => {
  const range = max - min + 1;
  const array = new Uint32Array(1);
  window.crypto.getRandomValues(array);
  return min + (array[0] % range);
};

const createNewCharacter = (name: string, mainClass: MainClass, subclass: SubClass, photo?: string): Character => {
  const statKey = mainClass === 'Ocultista' ? 'Ocultista' : subclass;
  const stats = SUBCLASS_STATS[statKey];
  const initialAttrs = { FOR: 1, AGI: 1, VIT: 1, INT: 1, PER: 1 };
  
  return {
    id: Date.now().toString(),
    name,
    photo,
    class: mainClass,
    subclass,
    level: 1,
    attributes: initialAttrs,
    skills: INITIAL_SKILLS.map(s => ({ ...s, value: 0 })) as Skill[],
    abilities: [],
    hpMax: stats.hp + (initialAttrs.VIT * 5),
    hpCurrent: stats.hp + (initialAttrs.VIT * 5),
    hpBonus: 0,
    hpPenalty: 0,
    sanMax: stats.san,
    sanCurrent: stats.san,
    sanBonus: 0,
    sanPenalty: 0,
    peMax: stats.pe,
    peCurrent: stats.pe,
    peBonus: 0,
    pePenalty: 0,
    inventory: [],
    rituals: [],
    pityPoints: 0,
    movement: 9,
    elementalAffinity: 'Nenhum'
  };
};

const extractDiceExpression = (text: string): string | null => {
  if (!text) return null;
  const regex = /\b\d*d\d+(?:\s*[+-]\s*(?:\d*d\d+|\d+))*\b/gi;
  const match = text.match(regex);
  return match ? match[0] : null;
};

const extractAllDiceExpressions = (text: string): string[] => {
  if (!text) return [];
  const regex = /\b\d*d\d+(?:\s*[+-]\s*(?:\d*d\d+|\d+))*\b/gi;
  return text.match(regex) || [];
};

const extractTypedDice = (text: string): { expression: string; type: string }[] => {
  if (!text) return [];
  const regex = /(\d+d\d+)\s*(?:de dano|de)\s+([a-záéíóúç]+(?:\s+[a-záéíóúç]+)*)/gi;
  const results: { expression: string; type: string }[] = [];
  let match;
  while ((match = regex.exec(text)) !== null) {
    results.push({ expression: match[1], type: match[2].toLowerCase().trim() });
  }
  return results;
};

const useLongPress = (callback: () => void, ms = 600) => {
  const timerRef = useRef<number | null>(null);
  const start = useCallback(() => {
    timerRef.current = window.setTimeout(callback, ms);
  }, [callback, ms]);
  const stop = useCallback(() => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);
  return {
    onMouseDown: start,
    onMouseUp: stop,
    onMouseLeave: stop,
    onTouchStart: start,
    onTouchEnd: stop,
    onTouchMove: stop,
  };
};

const calculateExpression = (input: string, forcedType?: string) => {
  if (!input || !input.trim()) return { total: 0, dice: [], detailed: [] };
  const expression = input.toLowerCase().replace(/\s+/g, '');
  const regex = /(\d*)d(\d+)|([+-]?\d+)/g;
  let match;
  let total = 0;
  let allDice: number[] = [];
  let detailed: RollResult['detailedDice'] = [];
  while ((match = regex.exec(expression)) !== null) {
    if (match[3]) {
      const val = parseInt(match[3]);
      detailed.push({ label: 'Fixo', dice: [], total: val, isFixed: true, type: forcedType });
      total += val;
    } else if (match[2]) {
      const count = parseInt(match[1] || '1');
      const sides = parseInt(match[2]);
      const poolResults: number[] = [];
      let poolTotal = 0;
      for (let i = 0; i < count; i++) {
        const r = secureRandomInt(1, sides);
        poolResults.push(r);
        allDice.push(r);
        poolTotal += r;
      }
      detailed.push({ label: `${count}d${sides}`, dice: poolResults, total: poolTotal, type: forcedType });
      total += poolTotal;
    }
  }
  return { total, dice: allDice, detailed };
};

const InventoryItemCard: React.FC<{
  item: Item;
  onEdit: (item: Item) => void;
  onDelete: (id: string) => void;
  onUpdateValue: (id: string, field: 'currentUses' | 'ammoCount', newVal: number) => void;
  onRoll: (mainExpr: string, label: string, elementExpr?: string, elementType?: ElementalAffinity) => void;
  onExpandImage: (url: string) => void;
  onEquipToggle?: (item: Item) => void;
}> = ({ item, onEdit, onDelete, onUpdateValue, onRoll, onExpandImage, onEquipToggle }) => {
  const longPressProps = useLongPress(() => onEdit(item));
  const statsDice = extractDiceExpression(item.stats || '');
  const elementalDice = extractDiceExpression(item.elementalDamage || '');
  const descriptionDice = extractAllDiceExpressions(item.effect || item.description || '');

  const getAffinityColor = (affinity?: string) => {
    switch (affinity) {
      case 'Sangue': return 'text-red-500';
      case 'Morte': return 'text-zinc-500';
      case 'Energia': return 'text-purple-500';
      case 'Conhecimento': return 'text-yellow-500';
      case 'Medo': return 'text-indigo-500';
      default: return 'text-zinc-800';
    }
  };

  const hasUses = (item.category === 'Utilitário' || item.category === 'Corporal') && typeof item.currentUses === 'number';
  const hasAmmo = item.category === 'Arma Distância' && typeof item.ammoCount === 'number';

  return (
    <div {...longPressProps} className="bg-paranormal-panel border border-paranormal-border p-3 rounded-xl flex flex-col gap-2 shadow-md group transition-all relative overflow-hidden">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 bg-zinc-950 rounded-lg border border-zinc-800 overflow-hidden shrink-0 flex items-center justify-center cursor-zoom-in" onClick={(e) => { e.stopPropagation(); item.photo && onExpandImage(item.photo); }}>
          {item.photo ? <img src={item.photo} className="w-full h-full object-cover" /> : item.affinity && item.affinity !== 'Nenhum' ? <div className={getAffinityColor(item.affinity)}><Flame size={24} fill="currentColor" /></div> : <Package size={20} className="text-zinc-800"/>}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <h5 className="text-[14px] font-black text-white truncate uppercase">{item.name}</h5>
            {item.quantity > 1 && <span className="text-[10px] font-black text-paranormal-accent bg-paranormal-accent/10 px-1.5 py-0.5 rounded">x{item.quantity}</span>}
            {(statsDice || elementalDice) && (
              <button onClick={(e) => { e.stopPropagation(); onRoll(statsDice || '', `Ataque: ${item.name}`, elementalDice || undefined, item.affinity); }} className="p-1 bg-zinc-900 border border-zinc-800 rounded hover:border-paranormal-accent text-paranormal-accent transition-colors">
                <Dice5 size={14}/>
              </button>
            )}
          </div>
          <div className="flex items-center gap-2 mt-0.5 text-[9px] font-black">
            <span className="text-zinc-500 bg-zinc-950 px-1.5 py-0.5 rounded border border-zinc-800 uppercase">
              PESO {item.isEquipped ? '0 (Corpo)' : item.weight}
            </span>
            <span className="text-zinc-400 truncate opacity-60 uppercase">{item.category} {item.region ? `(${item.region})` : ''}</span>
          </div>
        </div>
        <div className="flex gap-1.5 items-center">
          {item.category === 'Corporal' && (
            <button 
              onClick={(e) => { e.stopPropagation(); onEquipToggle?.(item); }} 
              className={`p-2 rounded-lg border transition-all active:scale-90 flex items-center gap-1.5 ${item.isEquipped ? 'bg-paranormal-accent border-paranormal-accent text-white' : 'bg-zinc-900 border-zinc-800 text-zinc-500 hover:text-white'}`}
            >
              <div className={`w-3 h-3 rounded-sm border flex items-center justify-center ${item.isEquipped ? 'bg-white border-white' : 'bg-transparent border-zinc-700'}`}>
                {item.isEquipped && <Check size={8} className="text-paranormal-accent stroke-[4px]" />}
              </div>
              <span className="text-[9px] font-black uppercase">Em uso</span>
            </button>
          )}
          <button onClick={(e) => { e.stopPropagation(); onEdit(item); }} className="text-white bg-zinc-900 border border-zinc-800 p-2 rounded-lg transition-all active:scale-90 shadow-sm">
            <Edit3 size={16}/>
          </button>
          <button onClick={(e) => { e.stopPropagation(); onDelete(item.id); }} className="text-zinc-600 hover:text-red-500 p-2 transition-colors active:scale-90">
            <Trash2 size={18}/>
          </button>
        </div>
      </div>
      
      <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold">
        {item.armor ? <span className="bg-blue-900/30 text-blue-400 px-2 py-0.5 rounded border border-blue-900/50 uppercase">DEF +{item.armor}</span> : null}
        {item.resistance ? <span className="bg-emerald-900/30 text-emerald-400 px-2 py-0.5 rounded border border-emerald-900/50 uppercase">RES +{item.resistance}</span> : null}
        {item.stats ? <span className="bg-red-900/20 text-red-500 px-2 py-0.5 rounded border border-red-900/30 uppercase">DANO: {item.stats}</span> : null}
        {item.elementalDamage ? <span className={`${getAffinityColor(item.affinity)} bg-zinc-950 px-2 py-0.5 rounded border border-white/5 uppercase`}>{item.elementalDamage} ({item.affinity})</span> : null}
        {item.bonuses && item.bonuses.map(b => (
          <span key={b.id} className="bg-purple-900/20 text-purple-400 px-2 py-0.5 rounded border border-purple-900/30 uppercase">{b.label} +{b.value}</span>
        ))}

        {/* CONTROLE DE USOS */}
        {hasUses && (
          <div className="flex items-center bg-zinc-950 rounded-lg border border-white/5 p-1.5 gap-2 ml-auto">
             <span className="text-[8px] text-zinc-500 uppercase">Usos</span>
             <div className="flex items-center gap-1.5">
               <button onClick={(e) => { e.stopPropagation(); onUpdateValue(item.id, 'currentUses', (item.currentUses || 0) - 1); }} className="w-5 h-5 flex items-center justify-center bg-zinc-900 border border-zinc-800 rounded text-zinc-400 active:scale-90">
                 <Minus size={10}/>
               </button>
               <span className="text-xs font-black text-white px-1">{item.currentUses}</span>
               <button onClick={(e) => { e.stopPropagation(); onUpdateValue(item.id, 'currentUses', (item.currentUses || 0) + 1); }} className="w-5 h-5 flex items-center justify-center bg-zinc-900 border border-zinc-800 rounded text-zinc-400 active:scale-90">
                 <Plus size={10}/>
               </button>
             </div>
          </div>
        )}

        {/* CONTROLE DE MUNIÇÃO */}
        {hasAmmo && (
          <div className="flex items-center bg-zinc-950 rounded-lg border border-white/5 p-1.5 gap-2 ml-auto">
             <Disc size={10} className="text-paranormal-accent"/>
             <span className="text-[8px] text-zinc-500 uppercase">{item.ammoType}</span>
             <div className="flex items-center gap-1.5">
               <button onClick={(e) => { e.stopPropagation(); onUpdateValue(item.id, 'ammoCount', (item.ammoCount || 0) - 1); }} className="w-5 h-5 flex items-center justify-center bg-zinc-900 border border-zinc-800 rounded text-zinc-400 active:scale-90">
                 <Minus size={10}/>
               </button>
               <span className="text-xs font-black text-white px-1">{item.ammoCount}</span>
               <button onClick={(e) => { e.stopPropagation(); onUpdateValue(item.id, 'ammoCount', (item.ammoCount || 0) + 1); }} className="w-5 h-5 flex items-center justify-center bg-zinc-900 border border-zinc-800 rounded text-zinc-400 active:scale-90">
                 <Plus size={10}/>
               </button>
             </div>
          </div>
        )}
      </div>

      {(item.effect || item.description) && (
        <div className="bg-zinc-950/50 p-2 rounded-lg border border-white/5 space-y-2">
          <p className="text-[12px] text-zinc-400 leading-relaxed italic line-clamp-2">{item.effect || item.description}</p>
          {descriptionDice.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {descriptionDice.map((expr, idx) => (
                <button 
                  key={idx} 
                  onClick={(e) => { e.stopPropagation(); onRoll(expr, `Efeito: ${item.name}`); }}
                  className="bg-paranormal-accent/10 border border-paranormal-accent/30 text-paranormal-accent text-[9px] px-2 py-1 rounded-md font-black flex items-center gap-1 active:scale-95 transition-transform"
                >
                  <Dice5 size={10}/> ROLAR {expr.toUpperCase()}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const App: React.FC = () => {
  const [view, setView] = useState<'home' | 'sheet'>('home');
  const [characterList, setCharacterList] = useState<Character[]>(() => {
    const saved = localStorage.getItem('nexus_rpg_characters');
    return saved ? JSON.parse(saved) : [];
  });
  const [character, setCharacter] = useState<Character | null>(null);
  const [activeTab, setActiveTab] = useState<'stats' | 'pericias' | 'mochila' | 'inventario' | 'skills' | 'rituals' | 'dice'>('stats');
  const [ritualTab, setRitualTab] = useState<'meus' | 'escrever'>('meus');
  
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [lastRoll, setLastRoll] = useState<RollResult | null>(null);
  const [isRollModalOpen, setIsRollModalOpen] = useState(false);
  const [isAttrModalOpen, setIsAttrModalOpen] = useState(false);
  const [isElementSelectorOpen, setIsElementSelectorOpen] = useState(false);
  const [customDiceInput, setCustomDiceInput] = useState('');
  const [expandedImage, setExpandedImage] = useState<string | null>(null);
  const [creationStep, setCreationStep] = useState<'idle' | 'name' | 'class' | 'subclass'>('idle');
  const [newCharName, setNewCharName] = useState('');
  const [newCharClass, setNewCharClass] = useState<MainClass | null>(null);
  const [newCharPhoto, setNewCharPhoto] = useState<string | undefined>(undefined);
  
  const [usingRitual, setUsingRitual] = useState<Ritual | null>(null);
  const [ritualUsageMode, setRitualUsageMode] = useState<'normal' | 'trueForm'>('normal');

  const [ritualViewMap, setRitualViewMap] = useState<Record<string, 'normal' | 'trueForm'>>({});
  const [confirmEquipItem, setConfirmEquipItem] = useState<Item | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const sheetFileInputRef = useRef<HTMLInputElement>(null);
  const mainContentRef = useRef<HTMLElement>(null);

  const [isAddingItem, setIsAddingItem] = useState(false);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [newItemCategory, setNewItemCategory] = useState<ItemCategory | null>(null);
  const [newItemName, setNewItemName] = useState('');
  const [newItemWeight, setNewItemWeight] = useState(1);
  const [newItemQuantity, setNewItemQuantity] = useState(1);
  const [newItemStats, setNewItemStats] = useState('');
  const [newItemArmorProvided, setNewItemArmorProvided] = useState(0);
  const [newItemResistanceProvided, setNewItemResistanceProvided] = useState(0);
  const [newItemEffect, setNewItemEffect] = useState('');
  const [newItemAffinity, setNewItemAffinity] = useState<ElementalAffinity>('Nenhum');
  const [newItemElementalDamage, setNewItemElementalDamage] = useState('');
  const [newItemPhoto, setNewItemPhoto] = useState<string | undefined>(undefined);
  const [newItemRegion, setNewItemRegion] = useState('');
  const [newItemUses, setNewItemUses] = useState('');
  const [newItemCurrentUses, setNewItemCurrentUses] = useState<number>(0);
  const [newItemMaxUses, setNewItemMaxUses] = useState<number>(0);
  const [newItemAmmoType, setNewItemAmmoType] = useState<AmmoType>('Média');
  const [newItemAmmoCount, setNewItemAmmoCount] = useState<number>(0);
  const [newItemDamageType, setNewItemDamageType] = useState('');
  const [newItemWielding, setNewItemWielding] = useState('');
  const [newItemBonuses, setNewItemBonuses] = useState<ItemBonus[]>([]);

  const [isAddingBonus, setIsAddingBonus] = useState(false);
  const [bonusTab, setBonusTab] = useState<'skill' | 'custom'>('skill');
  const [selectedBonusSkill, setSelectedBonusSkill] = useState(INITIAL_SKILLS[0].id);
  const [customBonusLabel, setCustomBonusLabel] = useState('');
  const [bonusValue, setBonusValue] = useState(1);

  const [isAddingAbility, setIsAddingAbility] = useState(false);
  const [editingAbility, setEditingAbility] = useState<Ability | null>(null);
  const [newAbilityName, setNewAbilityName] = useState('');
  const [newAbilityType, setNewAbilityType] = useState<AbilityType | null>(null);
  const [newAbilityDesc, setNewAbilityDesc] = useState('');
  const [newAbilityPE, setNewAbilityPE] = useState(0);
  const [newAbilitySan, setNewAbilitySan] = useState(0);
  const [newAbilityMaxUses, setNewAbilityMaxUses] = useState(1);
  const [newAbilityBattleUses, setNewAbilityBattleUses] = useState('');
  const [newAbilityLinkedItemId, setNewAbilityLinkedItemId] = useState<string>('');

  const [isDefiningTrueForm, setIsDefiningTrueForm] = useState(false);
  const [customRitual, setCustomRitual] = useState<Partial<Ritual>>({
    name: '', element: 'Nenhum', level: 1, description: '', effect: '', costSan: '0', costPE: '0', dt: '0', range: 'Curto', duration: 'Instantâneo'
  });
  const [customTrueForm, setCustomTrueForm] = useState<Partial<Ritual>>({
    name: '', description: '', effect: '', costSan: '0', costPE: '0', dt: '0', range: 'Curto', duration: 'Instantâneo'
  });

  const [focusedInputId, setFocusedInputId] = useState<string | null>(null);

  useEffect(() => { localStorage.setItem('nexus_rpg_characters', JSON.stringify(characterList)); }, [characterList]);
  useEffect(() => { if (character && view === 'sheet') setCharacterList(prev => prev.map(c => c.id === character.id ? character : c)); }, [character, view]);

  useEffect(() => {
    if (!character) return;
    const statKey = character.class === 'Ocultista' ? 'Ocultista' : character.subclass;
    const stats = SUBCLASS_STATS[statKey];
    if (!stats) return; 
    const currentLevel = character.level || 1;
    
    const calculatedHpMax = stats.hp + (character.attributes.VIT * 5) + (character.hpBonus || 0);
    
    let baseSan = stats.san;
    if (currentLevel >= 2) baseSan += character.attributes.INT;
    const calculatedSanMax = baseSan + (character.sanBonus || 0);
    
    let basePe = stats.pe;
    if (currentLevel >= 2) basePe += character.attributes.PER;
    const calculatedPeMax = basePe + (character.peBonus || 0);

    if (calculatedHpMax !== character.hpMax || calculatedSanMax !== character.sanMax || calculatedPeMax !== character.peMax) {
      setCharacter(prev => prev ? { ...prev, hpMax: Math.max(1, calculatedHpMax), sanMax: Math.max(1, calculatedSanMax), peMax: Math.max(1, calculatedPeMax) } : null);
    }
  }, [character?.class, character?.subclass, character?.attributes, character?.level, character?.hpBonus, character?.sanBonus, character?.peBonus]);

  const skillBonuses = useMemo(() => {
    if (!character) return {};
    const bonuses: Record<string, number> = {};
    character.inventory.forEach(item => {
      if (item.isEquipped || item.category !== 'Corporal') {
        item.bonuses?.forEach(b => {
          if (b.type === 'skill' && b.targetId) {
            bonuses[b.targetId] = (bonuses[b.targetId] || 0) + b.value;
          }
        });
      }
    });
    return bonuses;
  }, [character?.inventory]);

  const getDisplayValue = (id: string, value: number) => (focusedInputId === id && value === 0) ? '' : value;
  const handleNumericFocus = (id: string, e: React.FocusEvent<HTMLInputElement>) => { setFocusedInputId(id); e.target.select(); };
  const handleNumericBlur = (id: string, currentValue: string, setter: (val: number) => void) => { setFocusedInputId(null); if (currentValue === '') setter(0); };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (mainContentRef.current) mainContentRef.current.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSetMaxManual = (type: 'hp' | 'san' | 'pe', newMax: number) => {
    if (!character) return;
    const statKey = character.class === 'Ocultista' ? 'Ocultista' : character.subclass;
    const stats = SUBCLASS_STATS[statKey];
    const currentLevel = character.level || 1;
    if (type === 'hp') { 
      const baseValue = stats.hp + (character.attributes.VIT * 5); 
      setCharacter({ ...character, hpBonus: newMax - baseValue });
    } else if (type === 'san') { 
      let baseValue = stats.san; 
      if (currentLevel >= 2) baseValue += character.attributes.INT; 
      setCharacter({ ...character, sanBonus: newMax - baseValue });
    } else if (type === 'pe') { 
      let baseValue = stats.pe; 
      if (currentLevel >= 2) baseValue += character.attributes.PER; 
      setCharacter({ ...character, peBonus: newMax - baseValue }); 
    }
  };

  const defenseStats = useMemo(() => {
    if (!character) return { armor: 0, resistance: 0 };
    const statKey = character.class === 'Ocultista' ? 'Ocultista' : character.subclass;
    const baseStats = SUBCLASS_STATS[statKey];
    const currentLevel = character.level || 1;
    
    let armor = currentLevel >= 2 ? (baseStats?.armor || 0) : 0;
    let resistance = currentLevel >= 2 ? (baseStats?.resistance || 0) : 0;
    
    character.inventory.forEach(item => {
      if (item.isEquipped || item.category !== 'Corporal') {
        armor += (item.armor || 0);
        resistance += (item.resistance || 0);
      }
    });
    
    return { armor, resistance };
  }, [character?.class, character?.subclass, character?.level, character?.inventory]);

  const currentWeight = useMemo(() => {
    if (!character) return 0;
    return character.inventory.reduce((acc, item) => {
      // Itens que estão no corpo (equipados) não pesam nada.
      if (item.isEquipped) return acc;
      return acc + (item.weight * (item.quantity || 1));
    }, 0);
  }, [character?.inventory]);

  const maxWeight = useMemo(() => {
    if (!character) return 0;
    return (character.attributes.FOR * 5) + 10;
  }, [character?.attributes.FOR]);

  const ritualCapacities = useMemo(() => {
    if (!character) return 0;
    const lvl = character.level || 1;
    let total = 0;
    for (let i = 1; i <= lvl; i++) {
       total += 2 * Math.pow(2, i - 1);
    }
    return total;
  }, [character?.level]);

  const usedRitualSlots = useMemo(() => {
    if (!character) return 0;
    return character.rituals.reduce((acc, r) => acc + (r.level === 5 ? 0 : Math.pow(2, r.level - 1)), 0);
  }, [character?.rituals]);

  const canLearnRitual = (lvl: number) => {
    if (lvl === 5) return true;
    return (usedRitualSlots + Math.pow(2, lvl - 1)) <= ritualCapacities;
  };

  const clamp20 = (val: number) => Math.min(20, Math.max(0, val));

  const performRoll = (label: string, count: number, sides: number, bonus: number = 0, calcType: 'sum' | 'check' = 'check', onComplete?: (total: number) => void) => {
    const dice: number[] = [];
    let actualCount = count;
    let isAttrZero = false;
    if (calcType === 'check' && count <= 0) { actualCount = 2; isAttrZero = true; } else if (count <= 0) actualCount = 1;
    for (let i = 0; i < actualCount; i++) dice.push(secureRandomInt(1, sides));
    let total = isAttrZero ? Math.min(...dice) + bonus : (calcType === 'check' ? Math.max(...dice) + bonus : dice.reduce((a, b) => a + b, 0) + bonus);
    const result: RollResult = { label: isAttrZero ? `${label} (Atributo 0)` : label, rollMode: isAttrZero ? 'disadvantage' : 'normal', diceCount: actualCount, sides, bonus, calcType, total, dice, isCrit: !isAttrZero && dice.some(d => d === sides) };
    setLastRoll(result); setIsRollModalOpen(true); if (onComplete) onComplete(total);
  };

  const handleComplexCustomRoll = (input: string, label: string = 'Dano / Habilidade', elementExpr?: string, elementType?: ElementalAffinity) => {
    if ((!input || !input.trim()) && (!elementExpr || !elementExpr.trim())) return;
    const mainCalc = calculateExpression(input || '');
    const elementCalc = calculateExpression(elementExpr || '');
    const result: RollResult = { label, rollMode: 'normal', diceCount: mainCalc.dice.length, sides: 0, bonus: mainCalc.detailed.filter(d => d.isFixed).reduce((a, b) => a + b.total, 0), calcType: 'sum', total: mainCalc.total, dice: mainCalc.dice, expression: input ? input.toUpperCase() : '', detailedDice: mainCalc.detailed };
    if (elementType && elementType !== 'Nenhum' && elementExpr) result.elementalResult = { total: elementCalc.total, type: elementType, expression: elementExpr.toUpperCase() };
    setLastRoll(result); setIsRollModalOpen(true);
  };

  const handleRitualRoll = (ritual: Ritual, mode: 'normal' | 'trueForm') => {
    const text = mode === 'normal' ? ritual.effect : (ritual.trueForm?.effect || ritual.effect);
    const typedDices = extractTypedDice(text);
    
    let totalMain = 0;
    let detailedGroups: RollResult['detailedDice'] = [];
    let allDice: number[] = [];

    if (typedDices.length > 0) {
      typedDices.forEach(td => {
        const calc = calculateExpression(td.expression, td.type);
        totalMain += calc.total;
        allDice = [...allDice, ...calc.dice];
        detailedGroups = [...detailedGroups, ...calc.detailed.map(d => ({ ...d, label: `${d.label} [${td.type.toUpperCase()}]` }))];
      });
    } else {
      const expr = extractDiceExpression(text);
      if (expr) {
        const calc = calculateExpression(expr);
        totalMain = calc.total;
        allDice = calc.dice;
        detailedGroups = calc.detailed;
      }
    }

    const result: RollResult = { 
      label: `Ritual: ${ritual.name}${mode === 'trueForm' ? ' (FV)' : ''}`, 
      rollMode: 'normal', 
      diceCount: allDice.length, 
      sides: 0, 
      bonus: 0, 
      calcType: 'sum', 
      total: totalMain, 
      dice: allDice, 
      expression: ritual.name.toUpperCase(), 
      detailedDice: detailedGroups 
    };
    
    setLastRoll(result); 
    setIsRollModalOpen(true);
  };

  const confirmUseRitual = () => {
    if (!character || !usingRitual) return;
    const costSanStr = ritualUsageMode === 'normal' ? usingRitual.costSan : usingRitual.trueForm?.costSan || usingRitual.costSan;
    const costPEStr = ritualUsageMode === 'normal' ? usingRitual.costPE : usingRitual.trueForm?.costPE || usingRitual.costPE;
    const costSan = parseInt(costSanStr.replace(/\D/g, '')) || 0;
    const costPE = parseInt(costPEStr.replace(/\D/g, '')) || 0;

    if (usingRitual.level === 5) {
      const newMaxSan = Math.max(0, character.sanMax - costSan);
      const newMaxPE = Math.max(0, character.peMax - costPE);
      setCharacter({
        ...character,
        sanMax: newMaxSan,
        peMax: newMaxPE,
        sanCurrent: Math.min(character.sanCurrent, newMaxSan),
        peCurrent: Math.min(character.peCurrent, newMaxPE)
      });
    } else {
      if (character.sanCurrent < costSan || character.peCurrent < costPE) {
        alert("Recursos insuficientes!");
        return;
      }
      setCharacter({
        ...character,
        sanCurrent: Math.max(0, character.sanCurrent - costSan),
        peCurrent: Math.max(0, character.peCurrent - costPE)
      });
    }
    handleRitualRoll(usingRitual, ritualUsageMode);
    setUsingRitual(null);
  };

  const rollSkill = (skill: Skill) => {
    const bonusFromItems = skillBonuses[skill.id] || 0;
    character && performRoll(`Teste de ${skill.name}`, character.attributes[skill.attribute], 20, skill.value + bonusFromItems);
  };
  
  const handleDeleteCharacter = (e: React.MouseEvent, id: string) => { 
    e.stopPropagation(); 
    if (deleteConfirmId === id) { 
      const newList = characterList.filter(c => c.id !== id); 
      setCharacterList(newList); 
      if (character?.id === id) setCharacter(null); 
      setDeleteConfirmId(null); 
    } else { 
      setDeleteConfirmId(id); 
      setTimeout(() => setDeleteConfirmId(null), 3000); 
    } 
  };
  
  const handleAddCustomRitual = () => {
    if (!character || !customRitual.name) return;
    const trueForm = (isDefiningTrueForm || (customTrueForm.name && customTrueForm.effect)) ? {
      name: customTrueForm.name || `${customRitual.name} Verdadeiro`,
      effect: customTrueForm.effect || '',
      costSan: customTrueForm.costSan || '0',
      costPE: customTrueForm.costPE || '0',
      range: customTrueForm.range,
      duration: customTrueForm.duration,
      dt: customTrueForm.dt
    } : undefined;

    const rit: Ritual = { ...customRitual as Ritual, id: Date.now().toString(), isCustom: true, trueForm };
    if (canLearnRitual(rit.level)) {
      setCharacter({ ...character, rituals: [...character.rituals, rit] });
      setRitualTab('meus');
      setCustomRitual({ name: '', element: 'Nenhum', level: 1, description: '', effect: '', costSan: '0', costPE: '0', dt: '0', range: 'Curto', duration: 'Instantâneo' });
      setCustomTrueForm({ name: '', description: '', effect: '', costSan: '0', costPE: '0', dt: '0', range: 'Curto', duration: 'Instantâneo' });
      setIsDefiningTrueForm(false);
    }
  };

  const resetItemForm = () => { 
    setNewItemName(''); setNewItemWeight(1); setNewItemQuantity(1); setNewItemStats(''); 
    setNewItemArmorProvided(0); setNewItemResistanceProvided(0); setNewItemEffect(''); setNewItemAffinity('Nenhum'); 
    setNewItemElementalDamage(''); setNewItemPhoto(undefined); setNewItemCategory(null); 
    setNewItemRegion(''); setNewItemUses(''); setNewItemCurrentUses(0); setNewItemMaxUses(0);
    setNewItemAmmoType('Média'); setNewItemAmmoCount(0);
    setNewItemDamageType(''); setNewItemWielding(''); setNewItemBonuses([]); setEditingItem(null); 
  };

  const handleAddItem = () => {
    if (!newItemName || !newItemCategory || !character) return;
    const item: Item = { 
      id: editingItem ? editingItem.id : Date.now().toString(), 
      name: newItemName, weight: newItemWeight, quantity: newItemQuantity, 
      category: newItemCategory, description: newItemEffect, stats: newItemStats, 
      armor: newItemArmorProvided, resistance: newItemResistanceProvided, effect: newItemEffect, affinity: newItemAffinity, 
      elementalDamage: newItemAffinity !== 'Nenhum' ? newItemElementalDamage : undefined, 
      photo: newItemPhoto, region: newItemRegion, 
      uses: newItemUses, currentUses: newItemCurrentUses, maxUses: newItemMaxUses,
      ammoType: newItemCategory === 'Arma Distância' ? newItemAmmoType : undefined,
      ammoCount: newItemCategory === 'Arma Distância' ? newItemAmmoCount : undefined,
      damageType: newItemDamageType, wielding: newItemWielding, bonuses: newItemBonuses,
      isEquipped: editingItem?.isEquipped || false
    };
    setCharacter({ ...character, inventory: editingItem ? character.inventory.map(i => i.id === editingItem.id ? item : i) : [...character.inventory, item] });
    setIsAddingItem(false); resetItemForm();
  };

  const startEditItem = (item: Item) => { 
    setEditingItem(item); setNewItemName(item.name); setNewItemWeight(item.weight); 
    setNewItemQuantity(item.quantity || 1); setNewItemCategory(item.category); 
    setNewItemStats(item.stats || ''); setNewItemArmorProvided(item.armor || 0); 
    setNewItemResistanceProvided(item.resistance || 0);
    setNewItemEffect(item.effect || item.description || ''); 
    setNewItemAffinity(item.affinity || 'Nenhum'); 
    setNewItemElementalDamage(item.elementalDamage || ''); 
    setNewItemPhoto(item.photo); setNewItemRegion(item.region || ''); 
    setNewItemUses(item.uses || ''); setNewItemCurrentUses(item.currentUses || 0); setNewItemMaxUses(item.maxUses || 0);
    setNewItemAmmoType(item.ammoType || 'Média'); setNewItemAmmoCount(item.ammoCount || 0);
    setNewItemDamageType(item.damageType || ''); 
    setNewItemWielding(item.wielding || ''); setNewItemBonuses(item.bonuses || []);
    setIsAddingItem(true); setActiveTab(activeTab); scrollToTop();
  };

  const handleUpdateItemValue = (id: string, field: 'currentUses' | 'ammoCount', newVal: number) => {
    if (!character) return;
    const newInventory = character.inventory.map(i => {
      if (i.id === id) {
        return { ...i, [field]: Math.max(0, newVal) };
      }
      return i;
    });
    setCharacter({ ...character, inventory: newInventory });
  };

  const handleEquipToggle = (item: Item) => {
    if (!character) return;
    if (!item.isEquipped) {
      setConfirmEquipItem(item);
    } else {
      const newInventory = character.inventory.map(i => i.id === item.id ? { ...i, isEquipped: false } : i);
      setCharacter({ ...character, inventory: newInventory });
    }
  };

  const confirmEquip = () => {
    if (!character || !confirmEquipItem) return;
    const newInventory = character.inventory.map(i => i.id === confirmEquipItem.id ? { ...i, isEquipped: true } : i);
    setCharacter({ ...character, inventory: newInventory });
    setConfirmEquipItem(null);
  };

  const addBonusToItem = () => {
    const label = bonusTab === 'skill' ? INITIAL_SKILLS.find(s => s.id === selectedBonusSkill)?.name || '' : customBonusLabel;
    if (!label) return;
    const newBonus: ItemBonus = {
      id: Date.now().toString(),
      type: bonusTab,
      targetId: bonusTab === 'skill' ? selectedBonusSkill : undefined,
      label,
      value: bonusValue
    };
    setNewItemBonuses([...newItemBonuses, newBonus]);
    setIsAddingBonus(false);
    setCustomBonusLabel('');
    setBonusValue(1);
  };

  const resetAbilityForm = () => {
    setNewAbilityName(''); setNewAbilityType(null); setNewAbilityDesc(''); 
    setNewAbilityPE(0); setNewAbilitySan(0); setNewAbilityMaxUses(1); setNewAbilityBattleUses('');
    setNewAbilityLinkedItemId(''); setEditingAbility(null);
  };

  const handleAddAbility = () => {
    if (!character || !newAbilityName || !newAbilityType) return;
    const ability: Ability = { 
      id: editingAbility ? editingAbility.id : Date.now().toString(), 
      name: newAbilityName, type: newAbilityType, description: newAbilityDesc, 
      peCost: (newAbilityType === 'habilidades' || newAbilityType === 'habilidade de item') ? newAbilityPE : undefined, 
      sanCost: (newAbilityType === 'habilidades' || newAbilityType === 'habilidade de item') ? newAbilitySan : undefined,
      maxUses: (newAbilityType === 'habilidades' || newAbilityType === 'habilidade de item') ? newAbilityMaxUses : undefined,
      currentUses: editingAbility ? Math.min(editingAbility.currentUses, newAbilityMaxUses) : ((newAbilityType === 'habilidades' || newAbilityType === 'habilidade de item') ? newAbilityMaxUses : 0), 
      battleUses: newAbilityType === 'habilidades' ? newAbilityBattleUses : undefined,
      linkedItemId: newAbilityType === 'habilidade de item' ? newAbilityLinkedItemId : undefined
    };
    setCharacter({ ...character, abilities: editingAbility ? character.abilities.map(a => a.id === editingAbility.id ? ability : a) : [...(character.abilities || []), ability] });
    setIsAddingAbility(false); resetAbilityForm();
  };

  const startEditAbility = (ability: Ability) => {
    setEditingAbility(ability);
    setNewAbilityName(ability.name);
    setNewAbilityType(ability.type);
    setNewAbilityDesc(ability.description);
    setNewAbilityPE(ability.peCost || 0);
    setNewAbilitySan(ability.sanCost || 0);
    setNewAbilityMaxUses(ability.maxUses || 1);
    setNewAbilityBattleUses(ability.battleUses || '');
    setNewAbilityLinkedItemId(ability.linkedItemId || '');
    setIsAddingAbility(true); setActiveTab('skills'); scrollToTop();
  };

  const handleAbilityDecrement = (ability: Ability) => {
    if (!character || ability.currentUses <= 0) return;
    const costPE = ability.peCost || 0;
    const costSan = ability.sanCost || 0;
    setCharacter({
      ...character,
      peCurrent: Math.max(0, character.peCurrent - costPE),
      sanCurrent: Math.max(0, character.sanCurrent - costSan),
      abilities: character.abilities.map(a => a.id === ability.id ? { ...a, currentUses: Math.max(0, a.currentUses - 1) } : a)
    });
  };

  const handleAbilityIncrement = (ability: Ability) => {
    if (!character) return;
    const maxLimit = ability.maxUses ?? 999;
    if (ability.currentUses < maxLimit) {
      setCharacter({
        ...character,
        abilities: character.abilities.map(a => a.id === ability.id ? { ...a, currentUses: a.currentUses + 1 } : a)
      });
    }
  };

  const renderAttributeOrbs = () => {
    if (!character) return null;
    const attrs: AttributeKey[] = ['FOR', 'AGI', 'PER', 'INT', 'VIT'];
    const radius = 80; 
    return (
      <div className="relative w-56 h-56 mx-auto my-6 flex items-center justify-center">
        <div className="absolute inset-0 border border-paranormal-border/20 rounded-full"></div>
        <button onClick={() => setIsAttrModalOpen(true)} className="z-10 bg-paranormal-dark border-2 border-paranormal-accent w-20 h-20 rounded-full flex flex-col items-center justify-center shadow-[0_0_15px_rgba(124,58,237,0.2)] active:scale-90 transition-transform">
          <Activity className="text-paranormal-accent w-7 h-7" />
          <span className="text-[8px] text-zinc-600 mt-0.5 uppercase font-bold">Editar</span>
        </button>
        {attrs.map((attr, i) => {
          const angle = (i * 72 - 90) * (Math.PI / 180);
          const x = Math.cos(angle) * radius;
          const y = Math.sin(angle) * radius;
          return (
            <div key={attr} className="absolute flex flex-col items-center transition-all" style={{ transform: `translate(${x}px, ${y}px)` }}>
              <button onClick={() => performRoll(`Teste de ${attr}`, character.attributes[attr], 20)} className="w-14 h-14 bg-paranormal-panel border border-paranormal-border rounded-full flex flex-col items-center justify-center shadow-lg active:scale-90 transition-transform">
                <span className="text-[10px] font-black text-zinc-500 mb-0.5">{attr}</span>
                <span className="text-lg font-black text-white leading-none">{character.attributes[attr]}</span>
              </button>
            </div>
          );
        })}
      </div>
    );
  };

  const getElementStyle = (elemId: ElementalAffinity) => {
    switch (elemId) {
      case 'Energia': return { bg: 'bg-[#7e22ce]', text: 'text-white', border: 'border-purple-400', glow: 'shadow-[0_0_10px_rgba(126,34,206,0.4)]' };
      case 'Morte': return { bg: 'bg-[#000000]', text: 'text-white', border: 'border-zinc-800', glow: 'shadow-[0_0_15px_rgba(0,0,0,0.8)]' };
      case 'Conhecimento': return { bg: 'bg-[#fbbf24]', text: 'text-black', border: 'border-amber-600', glow: 'shadow-[0_0_10px_rgba(251,191,36,0.4)]' };
      case 'Sangue': return { bg: 'bg-[#991b1b]', text: 'text-white', border: 'border-red-500', glow: 'shadow-[0_0_10px_rgba(153,27,27,0.4)]' };
      case 'Medo': return { bg: 'bg-[#1e1b4b]', text: 'text-white', border: 'border-indigo-500', glow: 'shadow-[0_0_15_rgba(30,27,75,0.8)]' };
      default: return { bg: 'bg-[#4b5563]', text: 'text-white', border: 'border-zinc-500', glow: '' };
    }
  };

  const renderRitualCard = (ritual: Ritual, learned: boolean) => {
    if (!character) return null;
    const currentMode = ritualViewMap[ritual.id] || 'normal';
    const hasTrueForm = !!ritual.trueForm;
    const displayData = currentMode === 'normal' ? {
      name: ritual.name,
      costSan: ritual.costSan,
      costPE: ritual.costPE,
      dt: ritual.dt,
      range: ritual.range,
      effect: ritual.effect
    } : {
      name: ritual.trueForm?.name || `${ritual.name} (Verdadeiro)`,
      costSan: ritual.trueForm?.costSan || ritual.costSan,
      costPE: ritual.trueForm?.costPE || ritual.costPE,
      dt: ritual.trueForm?.dt || ritual.dt,
      range: ritual.trueForm?.range || ritual.range,
      effect: ritual.trueForm?.effect || ritual.effect
    };

    const toggleView = (e: React.MouseEvent) => {
      e.stopPropagation();
      setRitualViewMap(prev => ({ ...prev, [ritual.id]: prev[ritual.id] === 'trueForm' ? 'normal' : 'trueForm' }));
    };

    return (
      <div key={ritual.id} className={`bg-paranormal-panel border ${learned ? 'border-paranormal-accent/50' : 'border-paranormal-border'} p-3 rounded-xl space-y-2.5 transition-all shadow-md`}>
        <div className="flex justify-between items-start">
          <div className="flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h4 className="font-black text-[14px] uppercase text-white tracking-tight">{displayData.name}</h4>
              <span className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded border ${
                ritual.element === 'Sangue' ? 'border-red-900 text-red-500 bg-red-950/20' : 
                ritual.element === 'Energia' ? 'border-purple-900 text-purple-400 bg-purple-950/20' : 
                ritual.element === 'Morte' ? 'border-zinc-800 text-zinc-500 bg-zinc-950' : 
                ritual.element === 'Conhecimento' ? 'border-amber-900 text-amber-500 bg-amber-950/20' :
                'border-indigo-900 text-indigo-400 bg-indigo-950/40'
              }`}>{ritual.element} {ritual.level === 5 ? 'Sup.' : `L${ritual.level}`}</span>
            </div>
            <p className="text-[11px] text-zinc-500 mt-1 leading-snug line-clamp-1">{ritual.description}</p>
          </div>
          <div className="flex gap-1.5">
            {hasTrueForm && (
              <button onClick={toggleView} className={`text-[10px] px-2 py-1.5 rounded-lg border font-black uppercase transition-all ${currentMode === 'trueForm' ? 'bg-amber-600 border-white text-white' : 'bg-zinc-900 border-white/5 text-zinc-500'}`}>
                <Eye size={12}/>
              </button>
            )}
            {learned && (
              <button onClick={() => { setUsingRitual(ritual); setRitualUsageMode(currentMode); }} className="text-[10px] px-2 py-1.5 rounded-lg border border-white/10 bg-white/5 text-white font-black uppercase active:scale-95">
                <Wand2 size={12}/>
              </button>
            )}
            <button onClick={() => {
              if (learned) setCharacter({...character, rituals: character.rituals.filter(r => r.id !== ritual.id)});
              else if (canLearnRitual(ritual.level)) setCharacter({...character, rituals: [...character.rituals, ritual]});
            }} className={`text-[10px] px-2.5 py-1.5 rounded-lg border font-black uppercase ${learned ? 'bg-red-600/10 border-red-600/50 text-red-500' : 'bg-paranormal-accent border-paranormal-accent text-white active:scale-95'}`}>
              {learned ? <Trash2 size={12}/> : 'Add'}
            </button>
          </div>
        </div>
        <div className="grid grid-cols-4 gap-2 text-[10px] font-black uppercase">
          <div className="bg-black/30 p-1.5 rounded-lg border border-white/5 text-center"><span className="text-zinc-600 block text-[8px]">SAN</span>{displayData.costSan}</div>
          <div className="bg-black/30 p-1.5 rounded-lg border border-white/5 text-center"><span className="text-zinc-600 block text-[8px]">PE</span>{displayData.costPE}</div>
          <div className="bg-black/30 p-1.5 rounded-lg border border-white/5 text-center"><span className="text-zinc-600 block text-[8px]">DT</span>{displayData.dt}</div>
          <div className="bg-black/30 p-1.5 rounded-lg border border-white/5 text-center"><span className="text-zinc-600 block text-[8px]">ALCANCE</span>{displayData.range}</div>
        </div>
        <div className="bg-zinc-950/50 p-2.5 rounded-lg border border-white/5">
          <p className="text-[13px] text-zinc-300 italic whitespace-pre-line leading-snug">{displayData.effect}</p>
        </div>
      </div>
    );
  };

  if (creationStep !== 'idle') {
    return (
      <div className="fixed inset-0 bg-paranormal-dark text-white flex flex-col z-50">
        <div className="flex-1 flex flex-col max-w-lg mx-auto w-full p-6 overflow-y-auto">
          <button onClick={() => { if (creationStep === 'subclass') setCreationStep('class'); else if (creationStep === 'class') setCreationStep('name'); else setCreationStep('idle'); }} className="self-start text-zinc-400 mb-6 flex items-center gap-2 py-2"><ChevronLeft size={20}/> Voltar</button>
          {creationStep === 'name' && (
            <div className="flex-1 flex flex-col justify-center">
              <div className="bg-zinc-900/50 relative p-1 rounded-full w-32 h-32 mx-auto mb-8 flex items-center justify-center border border-zinc-800">
                 {newCharPhoto ? <img src={newCharPhoto} alt="Preview" className="w-full h-full object-cover rounded-full" /> : <Ghost className="w-12 h-12 text-paranormal-accent" />}
                 <button onClick={() => fileInputRef.current?.click()} className="absolute bottom-1 right-1 bg-paranormal-accent p-2 rounded-full text-white shadow-lg"><Camera size={14} /></button>
              </div>
              <h2 className="text-xl font-black text-center mb-3 uppercase tracking-tighter">Novo Agente</h2>
              <input value={newCharName} onChange={e => setNewCharName(e.target.value)} className="w-full bg-zinc-950 border border-zinc-700 rounded-xl p-4 text-center text-white font-black" placeholder="NOME DO AGENTE" autoFocus />
              <button onClick={() => newCharName.trim() && setCreationStep('class')} disabled={!newCharName.trim()} className="mt-8 w-full py-4 bg-white text-black font-black rounded-xl shadow-lg">PRÓXIMO</button>
            </div>
          )}
          {creationStep === 'class' && (
            <div className="flex-1 py-4">
              <h2 className="text-xl font-black mb-6 text-white uppercase text-center">Origem</h2>
              <div className="grid gap-4">
                {['Combatente', 'Especialista', 'Ocultista'].map((c) => (
                  <button key={c} onClick={() => { setNewCharClass(c as MainClass); setCreationStep('subclass'); }} className="bg-zinc-900 border border-paranormal-border p-5 rounded-2xl text-left active:scale-95 transition-all"><span className="text-lg font-black text-white uppercase">{c}</span></button>
                ))}
              </div>
            </div>
          )}
          {creationStep === 'subclass' && newCharClass && (
            <div className="flex-1 py-4">
               <h2 className="text-xl font-black mb-6 text-white uppercase text-center">Trilha</h2>
               <div className="space-y-4">
                 {newCharClass === 'Ocultista' ? <button onClick={() => { const nc = createNewCharacter(newCharName, newCharClass, 'Nenhuma', newCharPhoto); setCharacterList(p => [...p, nc]); setCreationStep('idle'); setCharacter(nc); setView('sheet'); }} className="w-full bg-paranormal-accent py-5 rounded-2xl text-white font-black uppercase shadow-lg">Confirmar Ocultista</button> : CLASS_HIERARCHY[newCharClass].map(sub => (<button key={sub} onClick={() => { const nc = createNewCharacter(newCharName, newCharClass, sub, newCharPhoto); setCharacterList(p => [...p, nc]); setCreationStep('idle'); setCharacter(nc); setView('sheet'); }} className="w-full bg-zinc-900 border border-paranormal-border p-5 rounded-2xl text-left active:scale-95 uppercase"><span className="font-black text-white">{sub}</span></button>))}
               </div>
            </div>
          )}
          <input type="file" ref={fileInputRef} onChange={(e) => { const f = e.target.files?.[0]; if (f) { const r = new FileReader(); r.onloadend = () => setNewCharPhoto(r.result as string); r.readAsDataURL(f); } }} className="hidden" accept="image/*" />
        </div>
      </div>
    );
  }

  if (view === 'home') {
    return (
      <div className="min-h-screen bg-paranormal-dark text-zinc-200 pb-24 px-4">
        <header className="py-8 flex justify-between items-center"><div className="flex items-center gap-3"><div className="bg-paranormal-accent p-2 rounded-xl"><Ghost className="text-white w-5 h-5" /></div><h1 className="text-xl font-black text-white tracking-tighter uppercase">Hydra Editor</h1></div></header>
        <main className="grid grid-cols-1 gap-4">
          {characterList.map(char => (
            <div key={char.id} onClick={() => { setCharacter(char); setView('sheet'); setActiveTab('stats'); }} className="bg-paranormal-panel border border-paranormal-border rounded-2xl p-4 flex gap-4 items-center cursor-pointer shadow-lg"><div className="w-12 h-12 rounded-full bg-zinc-800 overflow-hidden shrink-0 border border-zinc-700">{char.photo ? <img src={char.photo} className="w-full h-full object-cover" /> : <Ghost size={20} className="m-auto mt-3.5 text-zinc-600"/>}</div><div className="flex-1 min-w-0"><h3 className="text-base font-black text-white truncate uppercase leading-tight">{char.name}</h3><p className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest">{char.class} • NV {char.level}</p></div><button onClick={(e) => handleDeleteCharacter(e, char.id)} className={`p-2 rounded-lg ${deleteConfirmId === char.id ? 'bg-red-600 text-white' : 'text-zinc-600'}`}>{deleteConfirmId === char.id ? <Check size={16} /> : <Trash2 size={16} />}</button></div>
          ))}
          {characterList.length === 0 && <div className="py-20 text-center opacity-30 italic text-sm">Nenhum agente registrado.</div>}
        </main>
        <button onClick={() => { setNewCharName(''); setCreationStep('name'); }} className="fixed bottom-6 right-6 w-14 h-14 bg-paranormal-accent text-white rounded-full shadow-2xl flex items-center justify-center border-2 border-white/10 active:scale-90 transition-transform"><Plus size={28} /></button>
      </div>
    );
  }

  if (!character) return null;

  return (
    <div className="min-h-screen bg-paranormal-dark text-zinc-200 pb-24 font-sans antialiased">
      <DiceRoller isOpen={isRollModalOpen} onClose={() => setIsRollModalOpen(false)} lastRoll={lastRoll} />
      
      {confirmEquipItem && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/90 backdrop-blur-md p-4">
          <div className="bg-paranormal-panel border border-paranormal-accent/40 p-6 rounded-2xl w-full max-w-xs space-y-6 shadow-2xl text-center">
            <div className="bg-paranormal-accent/20 w-16 h-16 rounded-full flex items-center justify-center mx-auto">
              <Shirt className="text-paranormal-accent w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h3 className="font-black text-white uppercase text-sm">Equipar Item?</h3>
              <p className="text-[11px] text-zinc-500 uppercase font-bold">Deseja colocar "{confirmEquipItem.name}" em uso?</p>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setConfirmEquipItem(null)} className="flex-1 py-3 bg-zinc-900 border border-white/5 text-zinc-500 font-black rounded-xl uppercase text-[10px]">Cancelar</button>
              <button onClick={confirmEquip} className="flex-1 py-3 bg-white text-black font-black rounded-xl uppercase text-[10px]">Equipar</button>
            </div>
          </div>
        </div>
      )}

      {isElementSelectorOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-xl p-6">
          <div className="bg-paranormal-panel border border-paranormal-accent/30 p-5 rounded-3xl w-full max-w-xs space-y-4 shadow-2xl relative">
            <button onClick={() => setIsElementSelectorOpen(false)} className="absolute top-4 right-4 text-zinc-500"><X size={24}/></button>
            <h3 className="text-lg font-black text-white uppercase text-center pt-2">Afinidade</h3>
            <div className="grid grid-cols-1 gap-3">
              {(['Energia', 'Morte', 'Conhecimento', 'Sangue', 'Nenhum'] as ElementalAffinity[]).map(elemId => {
                const style = getElementStyle(elemId);
                return (
                  <button 
                    key={elemId}
                    onClick={() => { setCharacter({...character, elementalAffinity: elemId}); setIsElementSelectorOpen(false); }}
                    className={`w-full py-4 rounded-2xl border font-black uppercase tracking-widest flex items-center justify-center gap-3 ${style.bg} ${style.text} ${style.border} ${character.elementalAffinity === elemId ? style.glow : 'opacity-60'}`}
                  >
                    <span className="text-sm">{elemId}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {usingRitual && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 backdrop-blur-lg p-5">
          <div className="bg-paranormal-panel border border-paranormal-accent/40 p-5 rounded-2xl w-full max-w-xs space-y-5 shadow-2xl">
            <div className="flex justify-between items-center border-b border-white/5 pb-3">
              <h3 className="font-black text-white uppercase text-sm">{usingRitual.name}</h3>
              <button onClick={() => setUsingRitual(null)} className="text-zinc-500"><X size={20}/></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => setRitualUsageMode('normal')} className={`p-4 rounded-xl border transition-all ${ritualUsageMode === 'normal' ? 'bg-paranormal-accent border-white text-white' : 'bg-zinc-950 border-white/5 text-zinc-500'}`}>
                <span className="font-black uppercase text-[10px] block">Normal</span>
                <span className="text-[9px] opacity-70">{usingRitual.costSan} S / {usingRitual.costPE} P</span>
              </button>
              <button onClick={() => setRitualUsageMode('trueForm')} disabled={!usingRitual.trueForm} className={`p-4 rounded-xl border transition-all ${ritualUsageMode === 'trueForm' ? 'bg-amber-600 border-white text-white' : 'bg-zinc-950 border-white/5 text-zinc-500'} disabled:opacity-20`}>
                <span className="font-black uppercase text-[10px] block">Verdadeira</span>
                {usingRitual.trueForm ? <span className="text-[9px] opacity-70">{usingRitual.trueForm.costSan} S / {usingRitual.trueForm.costPE} P</span> : <span className="text-[8px]">N/A</span>}
              </button>
            </div>
            <button onClick={confirmUseRitual} className="w-full py-4 bg-white text-black font-black rounded-xl uppercase text-sm">Conjurar</button>
          </div>
        </div>
      )}

      {isAttrModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 backdrop-blur-lg p-4" onClick={() => setIsAttrModalOpen(false)}>
          <div className="bg-paranormal-panel border border-paranormal-accent/30 p-5 rounded-2xl w-full max-w-xs space-y-4" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center border-b border-white/5 pb-3"><h3 className="font-black text-white uppercase text-sm">Atributos</h3><button onClick={() => setIsAttrModalOpen(false)} className="text-zinc-500"><X size={20}/></button></div>
            <div className="grid gap-2">{(['FOR', 'AGI', 'PER', 'INT', 'VIT'] as AttributeKey[]).map(attr => (
              <div key={attr} className="flex items-center justify-between bg-zinc-950 p-3 rounded-xl border border-zinc-800"><span className="font-black text-zinc-400 text-xs">{attr}</span><div className="flex items-center gap-4"><button onClick={() => setCharacter({...character, attributes: {...character.attributes, [attr]: Math.max(0, character.attributes[attr]-1)}})} className="text-zinc-600"><Minus size={18}/></button><input type="number" readOnly value={character.attributes[attr]} className="bg-transparent w-8 text-center text-lg font-black text-paranormal-accent" /><button onClick={() => setCharacter({...character, attributes: {...character.attributes, [attr]: Math.min(20, character.attributes[attr]+1)}})} className="text-zinc-600"><Plus size={18}/></button></div></div>
            ))}</div>
            <button onClick={() => setIsAttrModalOpen(false)} className="w-full py-4 bg-paranormal-accent text-white font-black rounded-xl uppercase text-sm">Salvar</button>
          </div>
        </div>
      )}

      <header className="sticky top-0 z-30 bg-paranormal-dark/95 backdrop-blur-md border-b border-paranormal-border px-4 py-2 flex justify-between items-center">
        <button onClick={() => setView('home')} className="p-2 text-zinc-400"><ChevronLeft size={24} /></button>
        <h2 className="font-black text-sm text-white truncate uppercase">{character.name}</h2>
        <div className="w-10"></div>
      </header>

      <main ref={mainContentRef} className="max-w-xl mx-auto p-4 space-y-4">
        <div className="bg-paranormal-panel border border-paranormal-border rounded-2xl p-4 flex items-center gap-4 shadow-xl">
          <div className="relative shrink-0">
            <div onClick={() => character.photo && setExpandedImage(character.photo)} className="w-16 h-16 rounded-full bg-zinc-900 border-2 border-paranormal-accent overflow-hidden shadow-inner">
              {character.photo ? <img src={character.photo} className="w-full h-full object-cover" /> : <Ghost size={20} className="m-auto mt-4 text-zinc-700"/>}
            </div>
            <button onClick={() => sheetFileInputRef.current?.click()} className="absolute -bottom-0.5 -right-0.5 bg-paranormal-accent p-1.5 rounded-full border-2 border-paranormal-dark text-white"><Camera size={10} /></button>
            <input type="file" ref={sheetFileInputRef} onChange={(e) => { const f = e.target.files?.[0]; if (f) { const r = new FileReader(); r.onloadend = () => setCharacter({ ...character, photo: r.result as string }); r.readAsDataURL(f); } }} className="hidden" accept="image/*" />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-lg font-black text-white uppercase truncate tracking-tight">{character.name}</h1>
            <p className="text-[9px] text-zinc-500 font-bold uppercase tracking-widest mb-2 truncate">{character.class} • {character.subclass || 'Trilha'}</p>
            <div className="flex items-center gap-2">
              <span className="text-[8px] font-black text-zinc-600 uppercase">NV:</span>
              <div className="flex gap-1">
                {[1, 2, 3, 4].map(l => (
                  <button key={l} onClick={() => setCharacter({...character, level: l})} className={`w-7 h-7 rounded-lg flex items-center justify-center text-[10px] font-black transition-all ${character.level === l ? 'bg-paranormal-accent text-white' : 'bg-zinc-900 text-zinc-600'}`}>{l}</button>
                ))}
              </div>
            </div>
          </div>
          <div className="flex flex-col items-center gap-1">
            <span className="text-[8px] font-black text-zinc-600 uppercase">Afinidade</span>
            {(() => {
              const style = getElementStyle(character.elementalAffinity || 'Nenhum');
              return (
                <button 
                  onClick={() => setIsElementSelectorOpen(true)}
                  className={`w-10 h-10 rounded-lg border flex items-center justify-center transition-all active:scale-90 shadow-md ${style.bg} ${style.text} ${style.border} ${style.glow}`}
                >
                  {character.elementalAffinity === 'Energia' && <Zap size={20}/>}
                  {character.elementalAffinity === 'Morte' && <Skull size={20}/>}
                  {character.elementalAffinity === 'Conhecimento' && <Brain size={20}/>}
                  {character.elementalAffinity === 'Sangue' && <Flame size={20}/>}
                  {(character.elementalAffinity === 'Nenhum' || !character.elementalAffinity) && <Ghost size={20}/>}
                </button>
              );
            })()}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-2">
          <div className="bg-paranormal-panel border border-paranormal-border rounded-xl p-3 flex flex-col items-center gap-1 shadow-lg">
            <Shield className="text-blue-400 w-5 h-5 mb-1" />
            <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Armadura</span>
            <span className="text-2xl font-black text-white leading-none">{defenseStats.armor}</span>
          </div>
          <div className="bg-paranormal-panel border border-paranormal-border rounded-xl p-3 flex flex-col items-center gap-1 shadow-lg">
            <Activity className="text-emerald-400 w-5 h-5 mb-1" />
            <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Resistência</span>
            <span className="text-2xl font-black text-white leading-none">{defenseStats.resistance}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {[
            {id:'hp-curr', label: 'PV', color: 'text-red-500', bg: 'bg-red-500', val: character.hpCurrent, max: character.hpMax, set: (v: number) => setCharacter({...character, hpCurrent: v}), setMax: (v: number) => handleSetMaxManual('hp', v)},
            {id:'san-curr', label: 'SAN', color: 'text-blue-500', bg: 'bg-blue-500', val: character.sanCurrent, max: character.sanMax, set: (v: number) => setCharacter({...character, sanCurrent: v}), setMax: (v: number) => handleSetMaxManual('san', v)},
            {id:'pe-curr', label: 'PE', color: 'text-yellow-500', bg: 'bg-yellow-500', val: character.peCurrent, max: character.peMax, set: (v: number) => setCharacter({...character, peCurrent: v}), setMax: (v: number) => handleSetMaxManual('pe', v)},
          ].map((s) => (
            <div key={s.label} className="bg-paranormal-panel border border-paranormal-border rounded-xl p-4 flex items-center gap-4 shadow-lg min-h-[85px]">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-black text-base ${s.color} bg-black/40 border border-white/5 shrink-0`}>
                {s.label}
              </div>
              <div className="flex-1 flex flex-col gap-2 min-w-0">
                <div className="flex items-center gap-2 leading-none">
                  <div className="min-w-[60px] flex justify-end">
                    <input 
                      type="number" 
                      value={getDisplayValue(s.id, s.val)} 
                      onFocus={(e) => handleNumericFocus(s.id, e)} 
                      onBlur={(e) => handleNumericBlur(s.id, e.target.value, s.set)} 
                      onChange={(e) => s.set(Number(e.target.value))} 
                      className="bg-transparent w-full text-right text-2xl font-black text-white outline-none" 
                    />
                  </div>
                  <span className="text-zinc-600 font-bold text-lg">/</span>
                  <div className="min-w-[60px]">
                    <input 
                      type="number" 
                      value={getDisplayValue(s.id+'-max', s.max)} 
                      onFocus={(e) => handleNumericFocus(s.id+'-max', e)} 
                      onBlur={(e) => handleNumericBlur(s.id+'-max', e.target.value, s.setMax)} 
                      onChange={(e) => s.setMax(Number(e.target.value))} 
                      className="bg-transparent w-full text-left text-base font-bold text-zinc-500 outline-none" 
                    />
                  </div>
                </div>
                <div className="h-3 bg-zinc-950 rounded-full overflow-hidden border border-white/5">
                  <div className={`h-full transition-all duration-700 ${s.bg}`} style={{width: `${Math.min(100, (s.val/s.max)*100)}%` || '0%'}}></div>
                </div>
              </div>
              <div className="flex gap-2 shrink-0">
                <button onClick={() => s.set(s.val - 1)} className="w-12 h-12 flex items-center justify-center bg-zinc-900 border border-zinc-800 rounded-xl text-zinc-400 active:scale-90 transition-all">
                  <Minus size={20}/>
                </button>
                <button onClick={() => s.set(s.val + 1)} className="w-12 h-12 flex items-center justify-center bg-zinc-900 border border-zinc-800 rounded-xl text-zinc-400 active:scale-90 transition-all">
                  <Plus size={20}/>
                </button>
              </div>
            </div>
          ))}
        </div>

        {activeTab === 'stats' && <div className="animate-in fade-in duration-300 py-4">{renderAttributeOrbs()}</div>}

        {activeTab === 'pericias' && <div className="space-y-2 pb-10">{character.skills.map(skill => {
          const totalBonus = skillBonuses[skill.id] || 0;
          return (
            <div key={skill.id} className="bg-paranormal-panel border border-paranormal-border p-3 rounded-xl flex items-center justify-between shadow-sm">
              <div className="flex-1 mr-3">
                <div className="flex items-center gap-2">
                  <h5 className="font-black text-white text-[13px] uppercase tracking-tight">{skill.name}</h5>
                  <span className="text-[9px] text-zinc-600 font-bold">({skill.attribute})</span>
                </div>
                <p className="text-[11px] text-zinc-500 leading-snug truncate">{skill.description}</p>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => rollSkill(skill)} className="bg-zinc-900 border border-zinc-800 p-2.5 rounded-xl text-paranormal-accent active:scale-90"><Dice5 size={18} /></button>
                <div className="flex items-center bg-black/30 rounded-xl border border-white/5 px-2 py-1.5 min-w-[70px] justify-center relative">
                  <input 
                    type="number" 
                    value={getDisplayValue(`skill-${skill.id}`, skill.value)} 
                    onFocus={(e) => handleNumericFocus(`skill-${skill.id}`, e)} 
                    onBlur={(e) => handleNumericBlur(`skill-${skill.id}`, e.target.value, (v) => setCharacter({...character, skills: character.skills.map(s => s.id === skill.id ? {...s, value: clamp20(v)} : s)}))} 
                    onChange={(e) => setCharacter({...character, skills: character.skills.map(s => s.id === skill.id ? {...s, value: clamp20(Number(e.target.value))} : s)})} 
                    className="bg-transparent w-full text-center text-base font-black text-white outline-none" 
                  />
                  {totalBonus > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 bg-purple-600 text-white text-[9px] font-black px-1 rounded-sm shadow-sm">+{totalBonus}</span>
                  )}
                </div>
              </div>
            </div>
          );
        })}</div>}

        {(activeTab === 'mochila' || activeTab === 'inventario') && (
          <div className="space-y-4 pb-20">
            {activeTab === 'mochila' && (
              <div className="bg-paranormal-panel p-4 rounded-xl border border-paranormal-border shadow-lg">
                <div className="flex justify-between text-[10px] mb-2 font-black uppercase tracking-widest">
                  <span className="text-zinc-500 flex items-center gap-2"><Backpack size={14}/> Carga</span>
                  <span className={`${currentWeight > maxWeight ? 'text-red-500' : 'text-zinc-300'}`}>{currentWeight}/{maxWeight}</span>
                </div>
                <div className="h-2 bg-zinc-950 rounded-full overflow-hidden">
                  <div className={`h-full transition-all duration-700 ${currentWeight > maxWeight ? 'bg-red-600' : 'bg-paranormal-accent'}`} style={{ width: `${Math.min(100, (currentWeight/maxWeight)*100)}%` }}></div>
                </div>
              </div>
            )}
            
            {activeTab === 'inventario' && (
              <div className="bg-paranormal-panel border border-paranormal-accent/20 p-4 rounded-2xl shadow-xl flex items-center gap-3">
                <Shirt className="text-paranormal-accent w-5 h-5" />
                <div>
                  <h3 className="text-xs font-black text-white uppercase tracking-tighter">Em uso</h3>
                  <p className="text-[8px] text-zinc-500 uppercase font-bold">Itens corporais equipados e bônus ativos (Peso: 0)</p>
                </div>
              </div>
            )}

            {!isAddingItem ? (
              activeTab === 'mochila' && (
                <button onClick={() => setIsAddingItem(true)} className="w-full py-4 bg-zinc-900/50 border-2 border-dashed border-zinc-800 rounded-2xl text-zinc-500 flex items-center justify-center gap-3 active:scale-95 transition-all">
                  <Plus size={20}/> <span className="text-sm font-black uppercase">Novo Item</span>
                </button>
              )
            ) : (
              <div className="bg-paranormal-panel border-2 border-paranormal-accent rounded-2xl p-4 space-y-4 shadow-2xl">
                <div className="flex justify-between items-center border-b border-zinc-800 pb-3">
                  <h4 className="font-black text-white uppercase text-sm">{editingItem ? 'Editar' : 'Novo Item'}</h4>
                  <button onClick={() => { setIsAddingItem(false); resetItemForm(); }} className="text-zinc-500"><X size={24}/></button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {['Arma Melee', 'Arma Distância', 'Utilitário', 'Corporal'].map(cat => (
                    <button key={cat} onClick={() => setNewItemCategory(cat as ItemCategory)} className={`p-3 rounded-xl border text-[9px] font-black uppercase ${newItemCategory === cat ? 'bg-paranormal-accent border-white text-white' : 'bg-zinc-950 border-zinc-800 text-zinc-600'}`}>{cat}</button>
                  ))}
                </div>
                {newItemCategory && (
                  <div className="space-y-4">
                    <input value={newItemName} onChange={e => setNewItemName(e.target.value)} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-white text-sm focus:border-paranormal-accent outline-none uppercase font-black" placeholder="NOME DO ITEM" />
                    
                    {newItemCategory === 'Arma Distância' && (
                      <div className="space-y-3 bg-zinc-950/50 p-3 rounded-xl border border-white/5">
                        <label className="text-[9px] font-black text-zinc-600 uppercase ml-1">Tipo de Munição</label>
                        <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                           {(['Pequena', 'Média', 'Pesada', 'Especial'] as AmmoType[]).map(type => (
                             <button key={type} onClick={() => setNewItemAmmoType(type)} className={`shrink-0 px-3 py-2 rounded-lg border text-[8px] font-black uppercase transition-all ${newItemAmmoType === type ? 'bg-paranormal-accent border-white text-white shadow-[0_0_10px_rgba(124,58,237,0.3)]' : 'bg-zinc-900 border-zinc-800 text-zinc-500'}`}>{type}</button>
                           ))}
                        </div>
                        <div className="flex items-center gap-3 mt-2">
                           <div className="flex-1">
                             <label className="text-[8px] font-black text-zinc-700 uppercase ml-1">Quantidade Inicial</label>
                             <input type="number" value={newItemAmmoCount} onChange={e => setNewItemAmmoCount(Number(e.target.value))} className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-white text-sm font-black outline-none" />
                           </div>
                        </div>
                      </div>
                    )}

                    {newItemCategory === 'Corporal' && (
                      <div className="space-y-1.5">
                        <label className="text-[9px] font-black text-zinc-600 uppercase ml-1">Região (Onde equipar?)</label>
                        <input value={newItemRegion} onChange={e => setNewItemRegion(e.target.value)} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-white text-xs outline-none focus:border-paranormal-accent uppercase font-black" placeholder="EX: CABEÇA, TRONCO, MÃO" />
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-3">
                      <div><label className="text-[9px] font-black text-zinc-600 uppercase ml-1">Peso</label><input type="number" value={getDisplayValue('new-item-weight', newItemWeight)} onFocus={(e) => handleNumericFocus('new-item-weight', e)} onBlur={(e) => handleNumericBlur('new-item-weight', e.target.value, setNewItemWeight)} onChange={e => setNewItemWeight(Number(e.target.value))} className="bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-white text-base w-full outline-none font-bold" /></div>
                      <div><label className="text-[9px] font-black text-zinc-600 uppercase ml-1">Qtd</label><input type="number" value={getDisplayValue('new-item-qty', newItemQuantity)} onFocus={(e) => handleNumericFocus('new-item-qty', e)} onBlur={(e) => handleNumericBlur('new-item-qty', e.target.value, setNewItemQuantity)} onChange={e => setNewItemQuantity(Number(e.target.value))} className="bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-white text-base w-full outline-none font-bold" /></div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div><label className="text-[9px] font-black text-zinc-600 uppercase ml-1">Armadura (+)</label><input type="number" value={getDisplayValue('new-item-armor', newItemArmorProvided)} onFocus={(e) => handleNumericFocus('new-item-armor', e)} onBlur={(e) => handleNumericBlur('new-item-armor', e.target.value, setNewItemArmorProvided)} onChange={e => setNewItemArmorProvided(Number(e.target.value))} className="bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-white text-base w-full outline-none font-bold" /></div>
                      <div><label className="text-[9px] font-black text-zinc-600 uppercase ml-1">Resistência (+)</label><input type="number" value={getDisplayValue('new-item-res', newItemResistanceProvided)} onFocus={(e) => handleNumericFocus('new-item-res', e)} onBlur={(e) => handleNumericBlur('new-item-res', e.target.value, setNewItemResistanceProvided)} onChange={e => setNewItemResistanceProvided(Number(e.target.value))} className="bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-white text-base w-full outline-none font-bold" /></div>
                    </div>
                    <div className="bg-zinc-950 rounded-xl border border-zinc-800 p-3 space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] font-black text-zinc-500 uppercase">Bônus Adicionais</span>
                        <button onClick={() => setIsAddingBonus(true)} className="p-1.5 bg-paranormal-accent/20 text-paranormal-accent rounded-lg hover:bg-paranormal-accent hover:text-white transition-colors"><Plus size={14}/></button>
                      </div>
                      {isAddingBonus && (
                        <div className="bg-zinc-900 border border-paranormal-accent/30 p-3 rounded-xl space-y-3 animate-in slide-in-from-top-2">
                          <div className="flex bg-zinc-950 p-1 rounded-lg border border-white/5">
                            <button onClick={() => setBonusTab('skill')} className={`flex-1 py-1.5 text-[9px] font-black uppercase rounded ${bonusTab === 'skill' ? 'bg-paranormal-accent text-white' : 'text-zinc-600'}`}>Skills</button>
                            <button onClick={() => setBonusTab('custom')} className={`flex-1 py-1.5 text-[9px] font-black uppercase rounded ${bonusTab === 'custom' ? 'bg-paranormal-accent text-white' : 'text-zinc-600'}`}>Custom</button>
                          </div>
                          {bonusTab === 'skill' ? (
                            <select className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-2 text-[10px] text-white font-black uppercase" value={selectedBonusSkill} onChange={e => setSelectedBonusSkill(e.target.value)}>
                              {INITIAL_SKILLS.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                            </select>
                          ) : (
                            <input value={customBonusLabel} onChange={e => setCustomBonusLabel(e.target.value)} className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-2 text-[10px] text-white font-black uppercase" placeholder="NOME DO BÔNUS" />
                          )}
                          <div className="flex items-center gap-3">
                             <input type="number" value={bonusValue} onChange={e => setBonusValue(Number(e.target.value))} className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-2 text-sm text-white font-bold" />
                             <button onClick={addBonusToItem} className="px-4 py-2 bg-white text-black font-black text-[10px] rounded-lg uppercase">Add</button>
                          </div>
                        </div>
                      )}
                      <div className="flex flex-wrap gap-1.5">
                        {newItemBonuses.map(b => (
                          <div key={b.id} className="bg-zinc-900 border border-white/10 px-2 py-1 rounded-lg text-[9px] font-black text-zinc-400 flex items-center gap-2">
                            {b.label} +{b.value}
                            <button onClick={() => setNewItemBonuses(newItemBonuses.filter(x => x.id !== b.id))} className="text-red-500"><X size={10}/></button>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-4 p-3 bg-zinc-950 rounded-xl border border-zinc-800">
                      <h5 className="text-[10px] font-black text-zinc-500 uppercase text-center border-b border-zinc-800 pb-2">Configurações de Dano e Usos</h5>
                      {newItemCategory.includes('Arma') && (
                        <div className="grid grid-cols-2 gap-3">
                          <div><label className="text-[9px] font-black text-zinc-600 uppercase ml-1">Tipo de Dano</label><input value={newItemDamageType} onChange={e => setNewItemDamageType(e.target.value)} className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-white text-[10px] outline-none font-black uppercase" placeholder="CORTE" /></div>
                          <div><label className="text-[9px] font-black text-zinc-600 uppercase ml-1">Empunhadura</label><input value={newItemWielding} onChange={e => setNewItemWielding(e.target.value)} className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-white text-[10px] outline-none font-black uppercase" placeholder="UMA MÃO" /></div>
                        </div>
                      )}
                      <div className="flex gap-2">
                        <div className="flex-1">
                          <label className="text-[9px] font-black text-zinc-600 uppercase ml-1">Dano Físico</label>
                          <input value={newItemStats} onChange={e => setNewItemStats(e.target.value)} className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-white text-sm outline-none font-black uppercase" placeholder="EX: 2D8 + 5" />
                        </div>
                        {(newItemCategory === 'Utilitário' || newItemCategory === 'Corporal') && (
                          <div className="w-24">
                            <label className="text-[9px] font-black text-zinc-600 uppercase ml-1 text-center block">Usos</label>
                            <input type="number" value={newItemCurrentUses} onChange={e => {setNewItemCurrentUses(Number(e.target.value)); setNewItemMaxUses(Number(e.target.value));}} className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-white text-sm outline-none font-black uppercase text-center" placeholder="3" />
                          </div>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <div className="flex-1">
                          <label className="text-[9px] font-black text-zinc-600 uppercase ml-1">Dano Elemental</label>
                          <input value={newItemElementalDamage} onChange={e => setNewItemElementalDamage(e.target.value)} className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-white text-sm outline-none font-black uppercase" placeholder="EX: 1D6" />
                        </div>
                        <div className="w-24">
                          <label className="text-[9px] font-black text-zinc-600 uppercase ml-1">Elemento</label>
                          <select className="w-full h-11 bg-zinc-900 border border-zinc-800 rounded-xl px-2 text-[10px] text-white font-black uppercase outline-none" value={newItemAffinity} onChange={e => setNewItemAffinity(e.target.value as ElementalAffinity)}>
                            {['Nenhum', 'Sangue', 'Morte', 'Conhecimento', 'Energia', 'Medo'].map(e => <option key={e} value={e}>{e}</option>)}
                          </select>
                        </div>
                      </div>
                    </div>
                    <textarea value={newItemEffect} onChange={e => setNewItemEffect(e.target.value)} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-white text-sm focus:border-paranormal-accent outline-none h-24 resize-none shadow-inner" placeholder="DESCRIÇÃO / EFEITO" />
                    <button onClick={handleAddItem} className="w-full py-4 bg-white text-black font-black rounded-xl text-sm uppercase shadow-xl tracking-widest">{editingItem ? 'Salvar' : 'Adicionar'}</button>
                  </div>
                )}
              </div>
            )}
            <div className="space-y-3">
              {character.inventory
                .filter(item => activeTab === 'mochila' ? !item.isEquipped : item.isEquipped)
                .map(item => (
                  <InventoryItemCard 
                    key={item.id} 
                    item={item} 
                    onEdit={startEditItem} 
                    onDelete={(id) => setCharacter({...character, inventory: character.inventory.filter(i => i.id !== id)})} 
                    onUpdateValue={handleUpdateItemValue}
                    onRoll={handleComplexCustomRoll} 
                    onExpandImage={setExpandedImage}
                    onEquipToggle={handleEquipToggle}
                  />
                ))
              }
              {character.inventory.filter(item => activeTab === 'mochila' ? !item.isEquipped : item.isEquipped).length === 0 && (
                <div className="py-20 text-center opacity-30 italic text-sm">
                  {activeTab === 'mochila' ? 'Mochila vazia.' : 'Nenhum item em uso.'}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'rituals' && (
          <div className="animate-in fade-in space-y-6 pb-24 duration-400">
            <div className="bg-paranormal-panel p-4 rounded-xl border border-paranormal-border shadow-lg">
               <div className="flex justify-between items-center mb-2">
                 <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest flex items-center gap-3"><Ghost size={16}/> Ritualística</span>
                 <span className="text-[10px] font-black text-white">{usedRitualSlots} / {ritualCapacities}</span>
               </div>
               <div className="h-2.5 bg-zinc-950 rounded-full overflow-hidden shadow-inner"><div className="h-full bg-paranormal-accent transition-all duration-700 shadow-[0_0_10px_rgba(124,58,237,0.4)]" style={{ width: `${Math.min(100, (usedRitualSlots/ritualCapacities)*100)}%` }}></div></div>
            </div>
            <div className="flex bg-zinc-950/80 p-1 rounded-xl border border-white/5 sticky top-[52px] z-20 backdrop-blur-xl">
               <button onClick={() => setRitualTab('meus')} className={`flex-1 py-3 text-[10px] font-black uppercase transition-all rounded-lg ${ritualTab === 'meus' ? 'bg-paranormal-accent text-white shadow-md' : 'text-zinc-600'}`}>Meus</button>
               <button onClick={() => setRitualTab('escrever')} className={`flex-1 py-3 text-[10px] font-black uppercase transition-all rounded-lg ${ritualTab === 'escrever' ? 'bg-paranormal-accent text-white shadow-md' : 'text-zinc-600'}`}>Criar</button>
            </div>
            {ritualTab === 'meus' && (
              <div className="space-y-4">
                {character.rituals.length === 0 ? <div className="py-20 text-center italic text-zinc-600 text-sm">Vazio.</div> : character.rituals.map(r => renderRitualCard(r, true))}
              </div>
            )}
            {ritualTab === 'escrever' && (
              <div className="bg-paranormal-panel border border-paranormal-accent/20 rounded-2xl p-5 space-y-4 shadow-xl">
                 <h4 className="font-black text-white uppercase text-sm text-center">
                    {isDefiningTrueForm ? 'Forma Verdadeira' : 'Registrar Ritual'}
                 </h4>
                 <div className="space-y-4">
                   <div className="space-y-1">
                      <label className="text-[9px] font-black text-zinc-600 uppercase ml-1">Nome</label>
                      <input placeholder="NOME" className="w-full bg-zinc-950 border border-white/5 rounded-xl p-3 text-white font-black text-sm uppercase outline-none focus:border-paranormal-accent" value={isDefiningTrueForm ? customTrueForm.name : customRitual.name} onChange={e => isDefiningTrueForm ? setCustomTrueForm({...customTrueForm, name: e.target.value}) : setCustomRitual({...customRitual, name: e.target.value})} />
                   </div>
                   {!isDefiningTrueForm && (
                     <div className="grid grid-cols-2 gap-3">
                       <div className="space-y-1">
                          <label className="text-[9px] font-black text-zinc-600 uppercase ml-1">Elemento</label>
                          <select className="bg-zinc-950 border border-white/5 rounded-xl p-3 text-zinc-500 text-xs font-black uppercase outline-none w-full" value={customRitual.element} onChange={e => setCustomRitual({...customRitual, element: e.target.value as any})}>
                             {['Sangue', 'Energia', 'Morte', 'Conhecimento', 'Medo', 'Nenhum'].map(e => <option key={e} value={e}>{e}</option>)}
                          </select>
                       </div>
                       <div className="space-y-1">
                          <label className="text-[9px] font-black text-zinc-600 uppercase ml-1">Nível</label>
                          <select className="bg-zinc-950 border border-white/5 rounded-xl p-3 text-zinc-500 text-xs font-black uppercase outline-none w-full" value={customRitual.level} onChange={e => setCustomRitual({...customRitual, level: parseInt(e.target.value)})}>
                             <option value={1}>Lvl 1</option>
                             <option value={2}>Lvl 2</option>
                             <option value={3}>Lvl 3</option>
                             <option value={4}>Lvl 4</option>
                             <option value={5}>Supremo</option>
                          </select>
                       </div>
                     </div>
                   )}
                   <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                         <label className="text-[9px] font-black text-zinc-600 uppercase ml-1">Alcance</label>
                         <input placeholder="Curto" className="w-full bg-zinc-950 border border-white/5 rounded-xl p-3 text-white text-xs outline-none focus:border-paranormal-accent uppercase font-black" value={isDefiningTrueForm ? customTrueForm.range : customRitual.range} onChange={e => isDefiningTrueForm ? setCustomTrueForm({...customTrueForm, range: e.target.value}) : setCustomRitual({...customRitual, range: e.target.value})} />
                      </div>
                      <div className="space-y-1">
                         <label className="text-[9px] font-black text-zinc-600 uppercase ml-1">Duração</label>
                         <input placeholder="Instantâneo" className="w-full bg-zinc-950 border border-white/5 rounded-xl p-3 text-white text-xs outline-none focus:border-paranormal-accent uppercase font-black" value={isDefiningTrueForm ? customTrueForm.duration : customRitual.duration} onChange={e => isDefiningTrueForm ? setCustomTrueForm({...customTrueForm, duration: e.target.value}) : setCustomRitual({...customRitual, duration: e.target.value})} />
                      </div>
                   </div>
                   <div className="grid grid-cols-3 gap-2">
                     <div className="space-y-1">
                        <label className="text-[9px] font-black text-zinc-600 uppercase ml-1 block text-center">Custo SAN</label>
                        <input placeholder="0" className="bg-zinc-950 border border-white/5 rounded-xl p-3 text-white text-xs font-black text-center outline-none focus:border-paranormal-accent w-full" value={isDefiningTrueForm ? customTrueForm.costSan : customRitual.costSan} onChange={e => isDefiningTrueForm ? setCustomTrueForm({...customTrueForm, costSan: e.target.value}) : setCustomRitual({...customRitual, costSan: e.target.value})} />
                     </div>
                     <div className="space-y-1">
                        <label className="text-[9px] font-black text-zinc-600 uppercase ml-1 block text-center">Custo PE</label>
                        <input placeholder="0" className="bg-zinc-950 border border-white/5 rounded-xl p-3 text-white text-xs font-black text-center outline-none focus:border-paranormal-accent w-full" value={isDefiningTrueForm ? customTrueForm.costPE : customRitual.costPE} onChange={e => isDefiningTrueForm ? setCustomTrueForm({...customTrueForm, costPE: e.target.value}) : setCustomRitual({...customRitual, costPE: e.target.value})} />
                     </div>
                     <div className="space-y-1">
                        <label className="text-[9px] font-black text-zinc-600 uppercase ml-1 block text-center">DT Ritual</label>
                        <input placeholder="0" className="bg-zinc-950 border border-white/5 rounded-xl p-3 text-white text-xs font-black text-center outline-none focus:border-paranormal-accent w-full" value={isDefiningTrueForm ? customTrueForm.dt : customRitual.dt} onChange={e => isDefiningTrueForm ? setCustomTrueForm({...customTrueForm, dt: e.target.value}) : setCustomRitual({...customRitual, dt: e.target.value})} />
                     </div>
                   </div>
                   <div className="space-y-1">
                      <label className="text-[9px] font-black text-zinc-600 uppercase ml-1">Efeito / Descrição</label>
                      <textarea placeholder="EFEITO DO RITUAL" className="w-full bg-zinc-950 border border-white/5 rounded-xl p-4 text-white text-xs h-32 resize-none outline-none focus:border-paranormal-accent" value={isDefiningTrueForm ? customTrueForm.effect : customRitual.effect} onChange={e => isDefiningTrueForm ? setCustomTrueForm({...customTrueForm, effect: e.target.value}) : setCustomRitual({...customRitual, effect: e.target.value})} />
                   </div>
                   <div className="flex flex-col gap-2">
                     {!isDefiningTrueForm && customRitual.level && customRitual.level < 4 && (
                        <button onClick={() => setIsDefiningTrueForm(true)} className="w-full py-3 bg-zinc-800 border border-white/5 text-white font-black rounded-xl uppercase text-xs hover:bg-zinc-700 transition-colors">Definir Forma Verdadeira</button>
                     )}
                     {isDefiningTrueForm && (
                        <button onClick={() => setIsDefiningTrueForm(false)} className="w-full py-3 bg-paranormal-accent text-white font-black rounded-xl uppercase text-xs hover:bg-paranormal-accent/80 transition-colors">Salvar e Voltar</button>
                     )}
                     {!isDefiningTrueForm && (
                        <button onClick={handleAddCustomRitual} className="w-full py-4 bg-white text-black font-black rounded-xl uppercase text-xs active:scale-95 transition-transform">Memorizar Ritual</button>
                     )}
                   </div>
                 </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'skills' && (
          <div className="space-y-4 pb-20 duration-300">
            {!isAddingAbility ? <button onClick={() => { setIsAddingAbility(true); resetAbilityForm(); }} className="w-full py-4 bg-zinc-900/50 border-2 border-dashed border-zinc-800 rounded-2xl text-zinc-500 flex items-center justify-center gap-3 shadow-md"><Plus size={24}/> <span className="text-sm font-black uppercase">Nova Skill</span></button> : (
              <div className="bg-paranormal-panel border border-paranormal-accent rounded-2xl p-4 space-y-4 shadow-xl">
                <div className="flex justify-between items-center border-b border-zinc-800 pb-3"><h4 className="font-black text-white uppercase text-sm">{editingAbility ? 'Ajustar' : 'Nova'}</h4><button onClick={() => { setIsAddingAbility(false); resetAbilityForm(); }} className="text-zinc-500"><X size={24}/></button></div>
                <div className="grid grid-cols-3 gap-2">
                  <button onClick={() => setNewAbilityType('habilidades')} className={`p-3 rounded-xl border text-[9px] font-black uppercase ${newAbilityType === 'habilidades' ? 'bg-paranormal-accent border-white text-white' : 'bg-zinc-950 border-zinc-800 text-zinc-600'}`}>Habilidades</button>
                  <button onClick={() => setNewAbilityType('passivas')} className={`p-3 rounded-xl border text-[9px] font-black uppercase ${newAbilityType === 'passivas' ? 'bg-paranormal-accent border-white text-white' : 'bg-zinc-950 border-zinc-800 text-zinc-600'}`}>Passivas</button>
                  <button onClick={() => setNewAbilityType('habilidade de item')} className={`p-3 rounded-xl border text-[9px] font-black uppercase ${newAbilityType === 'habilidade de item' ? 'bg-paranormal-accent border-white text-white' : 'bg-zinc-950 border-zinc-800 text-zinc-600'}`}>Itens</button>
                </div>
                {newAbilityType && (
                  <div className="flex flex-col gap-4">
                    <input value={newAbilityName} onChange={e => setNewAbilityName(e.target.value)} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-white text-sm outline-none focus:border-paranormal-accent uppercase font-black" placeholder="TÍTULO" />
                    {newAbilityType === 'habilidade de item' && (
                      <div className="space-y-1.5">
                        <label className="text-[9px] font-black text-zinc-600 uppercase ml-1">Vincular a Item</label>
                        <select className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-white text-xs font-black uppercase outline-none" value={newAbilityLinkedItemId} onChange={e => setNewAbilityLinkedItemId(e.target.value)}>
                          <option value="">Nenhum item selecionado</option>
                          {character.inventory.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
                        </select>
                      </div>
                    )}
                    {(newAbilityType === 'habilidades' || newAbilityType === 'habilidade de item') && (
                      <div className="grid grid-cols-3 gap-2">
                        <div><label className="text-[9px] font-black text-zinc-600 uppercase ml-1">Custo PE</label><input type="number" value={getDisplayValue('new-ability-pe', newAbilityPE)} onChange={e => setNewAbilityPE(Number(e.target.value))} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-white text-lg font-black" /></div>
                        <div><label className="text-[9px] font-black text-zinc-600 uppercase ml-1">Custo SAN</label><input type="number" value={getDisplayValue('new-ability-san', newAbilitySan)} onChange={e => setNewAbilitySan(Number(e.target.value))} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-white text-lg font-black" /></div>
                        <div><label className="text-[9px] font-black text-zinc-600 uppercase ml-1">Usos</label><input type="number" value={getDisplayValue('new-ability-max', newAbilityMaxUses)} onChange={e => setNewAbilityMaxUses(Number(e.target.value))} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-white text-lg font-black" /></div>
                      </div>
                    )}
                    <textarea value={newAbilityDesc} onChange={e => setNewAbilityDesc(e.target.value)} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-white text-sm h-32 resize-none outline-none" placeholder="DESCRIÇÃO" />
                    <button onClick={handleAddAbility} className="w-full py-4 bg-white text-black font-black rounded-xl text-sm uppercase">Registrar</button>
                  </div>
                )}
              </div>
            )}
            <div className="space-y-4">
              {['passivas', 'habilidades', 'habilidade de item'].map(type => {
                const filteredAbilities = (character.abilities || []).filter(a => a.type === type);
                if (filteredAbilities.length === 0) return null;
                return (
                  <div key={type} className="space-y-3">
                    <h4 className="text-[11px] font-black text-zinc-600 uppercase tracking-widest ml-1 border-l-2 border-zinc-800 pl-3">{type === 'habilidade de item' ? 'Itens' : type}</h4>
                    {filteredAbilities.map(ability => {
                      const linkedItem = ability.linkedItemId ? character.inventory.find(i => i.id === ability.linkedItemId) : null;
                      return (
                        <div key={ability.id} className="bg-paranormal-panel border border-paranormal-border p-4 rounded-xl shadow-lg space-y-3 relative">
                          <div className="absolute top-3 right-3 flex gap-2">
                             <button onClick={() => startEditAbility(ability)} className="text-zinc-600"><Edit3 size={16}/></button>
                             <button onClick={() => setCharacter({...character, abilities: character.abilities.filter(a => a.id !== ability.id)})} className="text-zinc-600"><Trash2 size={16}/></button>
                          </div>
                          <div>
                            <h5 className="font-black text-white uppercase text-sm pr-12">{ability.name}</h5>
                            {linkedItem && <span className="text-[9px] font-black text-paranormal-accent uppercase">VÍNCULO: {linkedItem.name}</span>}
                          </div>
                          {ability.type !== 'passivas' && (
                            <div className="flex items-center gap-4">
                              <div className="flex items-center gap-3 bg-black/40 p-2 rounded-lg border border-white/5 w-fit">
                                <button onClick={() => handleAbilityDecrement(ability)} disabled={ability.currentUses <= 0} className="text-zinc-500"><Minus size={18}/></button>
                                <span className="text-sm font-black text-white min-w-[40px] text-center">{ability.currentUses}/{ability.maxUses}</span>
                                <button onClick={() => handleAbilityIncrement(ability)} className="text-zinc-500"><Plus size={18}/></button>
                              </div>
                              <div className="flex gap-2 text-[9px] font-black uppercase text-zinc-500">
                                {ability.peCost ? <span>{ability.peCost} PE</span> : null}
                                {ability.sanCost ? <span>{ability.sanCost} SAN</span> : null}
                              </div>
                            </div>
                          )}
                          <p className="text-[13px] text-zinc-400 italic leading-relaxed">{ability.description}</p>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'dice' && (
          <div className="space-y-6 pb-20 animate-in fade-in duration-500">
            <div className="bg-paranormal-panel border border-paranormal-border p-4 rounded-2xl shadow-xl">
              <h3 className="text-zinc-500 font-black text-[11px] uppercase tracking-widest mb-4">Lançador</h3>
              <div className="space-y-4">
                <button onClick={() => performRoll(`Teste d20`, 1, 20, 0, 'check')} className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl py-12 flex flex-col items-center justify-center shadow-inner active:scale-95 transition-all">
                  <span className="text-5xl font-black text-white">1d20</span>
                </button>
                <div className="flex bg-zinc-950 border border-zinc-800 rounded-xl overflow-hidden h-16 shadow-inner focus-within:border-paranormal-accent">
                  <input type="text" value={customDiceInput} onChange={e => setCustomDiceInput(e.target.value)} className="flex-1 bg-transparent px-4 text-white font-black text-center outline-none text-lg" placeholder="EX: 4D8 + 10" />
                  <button onClick={() => handleComplexCustomRoll(customDiceInput)} className="bg-paranormal-accent px-8 flex items-center justify-center text-white active:bg-paranormal-accent/80"><Play size={24} fill="currentColor" /></button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 bg-paranormal-panel/95 backdrop-blur-xl border-t border-paranormal-border grid grid-cols-7 p-1 pb-safe shadow-2xl z-40 overflow-x-auto no-scrollbar">
        {[
          { id: 'stats', label: 'Status', icon: User },
          { id: 'pericias', label: 'Skills', icon: Target },
          { id: 'mochila', label: 'Moch.', icon: Backpack },
          { id: 'inventario', label: 'Inven.', icon: Shirt },
          { id: 'skills', label: 'Talentos', icon: Layers },
          { id: 'rituals', label: 'Rituais', icon: Ghost },
          { id: 'dice', label: 'Dados', icon: Dice5 },
        ].map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id as any)} className={`flex flex-col items-center gap-1 p-2.5 transition-all min-w-[58px] ${activeTab === t.id ? 'text-paranormal-accent scale-105' : 'text-zinc-600'}`}>
            <t.icon size={20}/>
            <span className="text-[8px] font-black uppercase tracking-tighter text-center">{t.label}</span>
          </button>
        ))}
      </nav>

      {expandedImage && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/95 p-4" onClick={() => setExpandedImage(null)}>
          <img src={expandedImage} alt="Expanded" className="rounded-2xl max-w-full max-h-full shadow-2xl border border-white/10" />
        </div>
      )}
    </div>
  );
};

export default App;
