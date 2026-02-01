
import { ClassStats, Skill, AttributeKey, Ritual, MainClass, SubClass } from './types';

export const CLASS_HIERARCHY: Record<MainClass, SubClass[]> = {
  Especialista: ['Médico', 'Químico', 'Sorrateiro'],
  Combatente: ['Lutador', 'Comandante'],
  Ocultista: [], 
};

export const SUBCLASS_STATS: Record<string, ClassStats> = {
  'Médico': { name: 'Médico', hp: 13, san: 38, pe: 42, rituals: 2, armor: 1, resistance: 1, description: 'Especialista focado em medicina e suporte vital.' },
  'Químico': { name: 'Químico', hp: 11, san: 29, pe: 34, rituals: 2, armor: 2, resistance: 1, description: 'Especialista em misturas, venenos e tônicos.' },
  'Sorrateiro': { name: 'Sorrateiro', hp: 19, san: 22, pe: 30, rituals: 2, armor: 0, resistance: 0, description: 'Especialista em furtividade e infiltração.' },
  'Lutador': { name: 'Lutador', hp: 31, san: 28, pe: 38, rituals: 2, armor: 10, resistance: 5, description: 'Mestre em combate corpo a corpo.' },
  'Comandante': { name: 'Comandante', hp: 28, san: 41, pe: 40, rituals: 2, armor: 7, resistance: 3, resistanceNote: 'contra normal', description: 'Estrategista que lidera o campo de batalha.' },
  'Ocultista': { name: 'Ocultista', hp: 9, san: 58, pe: 34, rituals: 4, armor: 0, resistance: 0, description: 'Estudioso do Paranormal.' },
};

export const INITIAL_SKILLS: Omit<Skill, 'value'>[] = [
  { id: 'luta', name: 'Luta', attribute: 'FOR', description: 'Combate corpo a corpo.' },
  { id: 'escalar', name: 'Escalar', attribute: 'FOR', description: 'Subir paredes e cordas.' },
  { id: 'reflexos', name: 'Reflexos', attribute: 'AGI', description: 'Esquivar e reagir.' },
  { id: 'pontaria', name: 'Pontaria', attribute: 'AGI', description: 'Armas de disparo.' },
  { id: 'furtividade', name: 'Furtividade', attribute: 'AGI', description: 'Ser sorrateiro.' },
  { id: 'pilotagem', name: 'Pilotagem', attribute: 'AGI', description: 'Operar veículos.' },
  { id: 'medicina', name: 'Medicina', attribute: 'INT', description: 'Curar e estabilizar.' },
  { id: 'sobrevivencia', name: 'Sobrevivência', attribute: 'INT', description: 'Guiar em ermos e caçar.' },
  { id: 'tatica', name: 'Tática', attribute: 'INT', description: 'Analisar terreno e combate.' },
  { id: 'investigacao', name: 'Investigação', attribute: 'INT', description: 'Descobrir pistas.' },
  { id: 'quimica', name: 'Química', attribute: 'INT', description: 'Criar venenos e fórmulas.' },
  { id: 'biologia', name: 'Biologia', attribute: 'INT', description: 'Conhecimento sobre animais.' },
  { id: 'criacao', name: 'Criação', attribute: 'INT', description: 'Criar itens e ferramentas.' },
  { id: 'culinaria', name: 'Culinária', attribute: 'INT', description: 'Cozinhar.' },
  { id: 'diplomacia', name: 'Diplomacia', attribute: 'PER', description: 'Persuasão honesta.' },
  { id: 'enganacao', name: 'Enganação', attribute: 'PER', description: 'Mentira e indução ao erro.' },
  { id: 'percepcao', name: 'Percepção', attribute: 'PER', description: 'Notar detalhes.' },
  { id: 'intuicao', name: 'Intuição', attribute: 'PER', description: 'Sentir perigo.' },
  { id: 'vontade', name: 'Vontade', attribute: 'PER', description: 'Resistir mentalmente.' },
];

export const GRIMOIRE: Ritual[] = [
  // RITUAIS DE SANGUE - NÍVEL 1
  {
    id: 'sangue_acelerado',
    name: 'Sangue Acelerado',
    element: 'Sangue',
    level: 1,
    description: 'O conjurador estimula a circulação do próprio sangue ou de um aliado, acelerando reflexos e reação corporal.',
    effect: 'O alvo recebe: +1 AGI',
    duration: '2 turnos',
    range: 'Pessoal ou Toque',
    costSan: '5',
    costPE: '7',
    dt: '12 (Vontade)',
    trueForm: {
      name: 'Pulso Ritmado',
      requirement: 'Nível 2',
      affinityRequired: false,
      effect: '+1 AGI, +5 Reflexos',
      duration: '3 turnos',
      costSan: '10',
      costPE: '8',
      dt: '18'
    }
  },
  {
    id: 'fortificacao_hematica',
    name: 'Fortificação Hemática',
    element: 'Sangue',
    level: 1,
    description: 'O sangue se adensa temporariamente, protegendo músculos e órgãos vitais, não é acumulável com qualquer outro ritual de nível 1.',
    effect: '+23 Vida máxima temporária',
    duration: '3 turnos',
    range: 'Toque',
    costSan: '8',
    costPE: '10',
    dt: '—',
    trueForm: {
      name: 'Carne Sustentada',
      requirement: 'Nível 2',
      affinityRequired: false,
      effect: '+46 Vida máxima temporária',
      duration: 'Dura até o fim do combate',
      costSan: '17',
      costPE: '19',
      dt: '—'
    }
  },
  {
    id: 'golpe_impulsionado',
    name: 'Golpe Impulsionado',
    element: 'Sangue',
    level: 1,
    description: 'O conjurador força o sangue a inundar os músculos no instante do ataque.',
    effect: '+1d8 de dano físico e 1d4 de dano de sangue no próximo ataque corpo a corpo.',
    duration: '1 turno',
    range: 'Pessoal ou Toque',
    costSan: '7',
    costPE: '6',
    dt: '—',
    trueForm: {
      name: 'Explosão Muscular',
      requirement: 'Nível 3',
      affinityRequired: false,
      effect: 'O ataque causa +3d14 de dano físico e 3d6 de dano de sangue. Empurra o alvo atingido em 2 metros.',
      costSan: '14',
      costPE: '12',
      dt: '—'
    }
  },
  {
    id: 'sangue_persistente',
    name: 'Sangue Persistente',
    element: 'Sangue',
    level: 1,
    description: 'O sangue do alvo se recusa a escorrer ou enfraquecer, mantendo o corpo funcional apesar da dor.',
    effect: 'O alvo ignora a próxima penalidade por ferimento sofrido.',
    duration: '2 turnos',
    range: 'Pessoal ou Toque',
    costSan: '6',
    costPE: '5',
    dt: '—',
    trueForm: {
      name: 'Vontade Encarnada',
      requirement: 'Nível 3',
      affinityRequired: true,
      effect: 'Ignora todas as penalidades por ferimento durante a duração, mas não ignora ataques fatais.',
      duration: 'Até o fim do combate',
      costSan: '10',
      costPE: '10',
      dt: '—'
    }
  },
  {
    id: 'vinculo_hematico',
    name: 'Vínculo Hemático',
    element: 'Sangue',
    level: 1,
    description: 'O conjurador cria uma ligação instintiva entre dois corpos através do sangue.',
    effect: 'Escolha um aliado: Sempre que ele causar dano, recupera 1d4 de Vida.',
    duration: '2 turnos',
    range: 'Curto (~9m)',
    costSan: '5',
    costPE: '5',
    dt: '—',
    trueForm: {
      name: 'Laço Rubro',
      requirement: 'Nível 2',
      affinityRequired: false,
      effect: 'Cura passa para 2d8. Funciona também quando causar dano à distância.',
      duration: '3 turnos',
      costSan: '9',
      costPE: '9',
      dt: '—'
    }
  },
  // RITUAIS DE SANGUE - NÍVEL 2
  {
    id: 'pulso_carmesim',
    name: 'Pulso Carmesim',
    element: 'Sangue',
    level: 2,
    description: 'O conjurador sincroniza o próprio coração ou o de um alvo com um ritmo paranormal. Cada batimento acelera a circulação, levando oxigênio e adrenalina em excesso aos músculos.',
    effect: 'O alvo recebe: +1 dado em testes físicos (FOR ou AGI) e ignora a primeira penalidade de ferimento leve durante a duração.',
    duration: '3 turnos',
    range: 'Toque',
    costSan: '9',
    costPE: '9',
    dt: '18 (Vontade)',
    trueForm: {
      name: 'Pulso do Coração Antigo',
      requirement: 'Nível 3',
      affinityRequired: false,
      effect: '+2 dados em testes físicos e resistência parcial a dano físico (reduz 2d7 por ataque recebido).',
      costSan: '13',
      costPE: '14',
      dt: '27'
    }
  },
  {
    id: 'sangue_endurecido_n2',
    name: 'Sangue Endurecido',
    element: 'Sangue',
    level: 2,
    description: 'O sangue do alvo se torna mais denso e viscoso, criando uma resistência interna contra impactos e cortes.',
    effect: 'Enquanto ativo: Reduz todo dano físico recebido em 1d10. Não afeta dano paranormal direto.',
    duration: '2 turnos',
    range: 'Pessoal ou Toque',
    costSan: '8',
    costPE: '8',
    dt: '—',
    trueForm: {
      name: 'Carapaça Viva',
      requirement: 'Nível 4',
      affinityRequired: true,
      effect: 'Redução passa para 3d14. O usuário sofre 1d8 de dano ao fim da duração (exaustão interna).',
      duration: '5 turnos',
      costSan: '17',
      costPE: '16',
      dt: '—'
    }
  },
  {
    id: 'marca_sacrificio',
    name: 'Marca do Sacrifício',
    element: 'Sangue',
    level: 2,
    description: 'O conjurador marca um aliado com um símbolo feito de sangue. Enquanto a marca existir, o corpo do alvo responde melhor à dor.',
    effect: 'Sempre que o alvo sofrer dano: Recupera 1d8 de Vida. Esse efeito pode ocorrer até 3 vezes.',
    duration: 'Até ativar 3 vezes ou fim da cena',
    range: 'Toque',
    costSan: '9',
    costPE: '8',
    dt: '—',
    trueForm: {
      name: 'Juramento de Carne',
      requirement: 'Nível 3',
      affinityRequired: false,
      effect: 'Cura aumenta para 2d8. Após cada ativação, o alvo recebe +5 em testes físicos até o fim da duração.',
      costSan: '14',
      costPE: '13',
      dt: '22'
    }
  },
  {
    id: 'investida_hemodinamica',
    name: 'Investida Hemodinâmica',
    element: 'Sangue',
    level: 2,
    description: 'O conjurador força o sangue a se mover violentamente, criando uma explosão de força muscular momentânea.',
    effect: 'O usuário ou alvo pode realizar uma ação física extra no turno (recebe +4 no dado). Se usado ofensivamente: 2d7 físico.',
    duration: '1 turno',
    range: 'Pessoal',
    costSan: '12',
    costPE: '12',
    dt: '—',
    trueForm: {
      name: 'Carga da Carne Viva',
      requirement: 'Nível 4',
      affinityRequired: true,
      effect: 'Ação extra passa a ignorar reações inimigas, o bônus passa para +8 e você ganha +1 dado nessa ação. Dano: 3d8 físico.',
      costSan: '17',
      costPE: '19',
      dt: '—'
    }
  },
  {
    id: 'transfusao_forcada',
    name: 'Transfusão Forçada',
    element: 'Sangue',
    level: 2,
    description: 'O conjurador puxa o próprio sangue ou o de outro ser para alimentar um aliado, criando uma transferência vital instável.',
    effect: 'Escolha dois alvos: Um sofre 2d8 de dano, o outro recupera a quantidade causada de dano.',
    duration: 'Instantâneo',
    range: 'Curto (~9m)',
    costSan: '10',
    costPE: '9',
    dt: '19 (Vontade)',
    trueForm: {
      name: 'Circulação Compartilhada',
      requirement: 'Nível 4',
      affinityRequired: true,
      effect: 'Duração de 2 turnos. A cada turno, o efeito se repete automaticamente.',
      costSan: '13',
      costPE: '13',
      dt: '26'
    }
  }
];

export const SANITY_THRESHOLDS = {
  STABLE: 0.75,
  UNSTABLE: 0.50,
  FRACTURED: 0.25,
  BROKEN: 0.01,
  MADNESS: 0,
};
