import type {
  CustomSchematicData,
  SchematicDiscipline,
  SchematicNode,
  SchematicWire,
} from '../types/maintenance';

export interface SchematicSymbolDef {
  id: string;
  discipline: SchematicDiscipline;
  name: string;
  defaultLabel: string;
  defaultSublabel: string;
  category: string;
}

export const SCHEMATIC_SYMBOLS: SchematicSymbolDef[] = [
  // Électrique (IEC 60617)
  { id: 'EL_ALIM_400V', discipline: 'Schéma électrique', name: 'Alimentation 400V 3~', defaultLabel: '400V 3~', defaultSublabel: 'L1/L2/L3', category: 'Source' },
  { id: 'EL_SECTIONNEUR', discipline: 'Schéma électrique', name: 'Sectionneur Q1', defaultLabel: 'Q1', defaultSublabel: 'LOTO 125A', category: 'Protection' },
  { id: 'EL_DISJONCTEUR', discipline: 'Schéma électrique', name: 'Disjoncteur magnétotherm.', defaultLabel: 'Q2', defaultSublabel: 'Courbe D', category: 'Protection' },
  { id: 'EL_CONTACTEUR', discipline: 'Schéma électrique', name: 'Contacteur puissance KM', defaultLabel: 'KM1', defaultSublabel: 'Bobine 24V', category: 'Commande' },
  { id: 'EL_THERMIQUE', discipline: 'Schéma électrique', name: 'Relais thermique F1', defaultLabel: 'F1', defaultSublabel: '28-40 A', category: 'Protection' },
  { id: 'EL_VFD', discipline: 'Schéma électrique', name: 'Variateur VFD', defaultLabel: 'VFD', defaultSublabel: '0-50 Hz', category: 'Puissance' },
  { id: 'EL_MOTEUR', discipline: 'Schéma électrique', name: 'Moteur triphasé M3~', defaultLabel: 'M1 3~', defaultSublabel: '15 kW', category: 'Actionneur' },
  { id: 'EL_AU', discipline: 'Schéma électrique', name: 'Arrêt d’urgence NC', defaultLabel: 'AU', defaultSublabel: 'Cat. 3', category: 'Sécurité' },
  { id: 'EL_BOUTON', discipline: 'Schéma électrique', name: 'Bouton Marche / Arrêt', defaultLabel: 'S1/S2', defaultSublabel: '24V DC', category: 'Commande' },
  { id: 'EL_VOYANT', discipline: 'Schéma électrique', name: 'Voyant signalisation', defaultLabel: 'H1', defaultSublabel: 'Marche', category: 'Signalisation' },
  { id: 'EL_TERRE', discipline: 'Schéma électrique', name: 'Prise de terre PE', defaultLabel: 'PE', defaultSublabel: 'Liaison équ.', category: 'Sécurité' },

  // Hydraulique (ISO 1219-1)
  { id: 'HYD_BACHE', discipline: 'Schéma hydraulique', name: 'Bâche / Réservoir', defaultLabel: 'BÂCHE', defaultSublabel: 'VG46 · 150L', category: 'Source' },
  { id: 'HYD_POMPE', discipline: 'Schéma hydraulique', name: 'Pompe cylindrée variable', defaultLabel: 'P1', defaultSublabel: '160 bar', category: 'Génération' },
  { id: 'HYD_MOTEUR', discipline: 'Schéma hydraulique', name: 'Moteur entraînement M', defaultLabel: 'M1', defaultSublabel: '18.5 kW', category: 'Génération' },
  { id: 'HYD_LIMITEUR', discipline: 'Schéma hydraulique', name: 'Limiteur de pression', defaultLabel: 'LP1', defaultSublabel: 'Taré 180b', category: 'Régulation' },
  { id: 'HYD_CLAPET', discipline: 'Schéma hydraulique', name: 'Clapet anti-retour', defaultLabel: 'CR1', defaultSublabel: '0.5 bar', category: 'Régulation' },
  { id: 'HYD_ACCU', discipline: 'Schéma hydraulique', name: 'Accumulateur azote N₂', defaultLabel: 'ACC1', defaultSublabel: 'N₂ 90 bar', category: 'Stockage' },
  { id: 'HYD_DISTRIB_43', discipline: 'Schéma hydraulique', name: 'Distributeur 4/3 Y1/Y2', defaultLabel: 'YV4/3', defaultSublabel: 'Centre fermé', category: 'Distribution' },
  { id: 'HYD_VERIN', discipline: 'Schéma hydraulique', name: 'Vérin double effet', defaultLabel: 'V1', defaultSublabel: 'Ø80/45', category: 'Actionneur' },
  { id: 'HYD_FILTRE', discipline: 'Schéma hydraulique', name: 'Filtre retour ΔP', defaultLabel: 'FLT1', defaultSublabel: '10 µm', category: 'Conditionnement' },
  { id: 'HYD_MANO', discipline: 'Schéma hydraulique', name: 'Manomètre pression', defaultLabel: 'PI-01', defaultSublabel: '0-250 bar', category: 'Mesure' },

  // Pneumatique (ISO 1219-1)
  { id: 'PN_SOURCE', discipline: 'Schéma pneumatique', name: 'Source air comprimé', defaultLabel: 'AIR 8b', defaultSublabel: 'Sécheur +3°C', category: 'Source' },
  { id: 'PN_FRL', discipline: 'Schéma pneumatique', name: 'Groupe FRL 5 µm', defaultLabel: 'FRL1', defaultSublabel: 'Régulé 6 bar', category: 'Conditionnement' },
  { id: 'PN_PURGE', discipline: 'Schéma pneumatique', name: 'Vanne purge / LOTO 3/2', defaultLabel: 'V-LOTO', defaultSublabel: 'Purge lente', category: 'Sécurité' },
  { id: 'PN_DISTRIB_52', discipline: 'Schéma pneumatique', name: 'Distributeur 5/2 bistable', defaultLabel: 'YV5/2', defaultSublabel: 'YV1 / YV2', category: 'Distribution' },
  { id: 'PN_LIM_DEBIT', discipline: 'Schéma pneumatique', name: 'Limiteur débit unidir.', defaultLabel: 'LD1', defaultSublabel: 'Réglage vit.', category: 'Régulation' },
  { id: 'PN_VERIN', discipline: 'Schéma pneumatique', name: 'Vérin double effet', defaultLabel: 'V1', defaultSublabel: 'Course 200mm', category: 'Actionneur' },
  { id: 'PN_CAPTEUR', discipline: 'Schéma pneumatique', name: 'Capteur fin de course', defaultLabel: 'a0 / a1', defaultSublabel: 'ILS 24V', category: 'Mesure' },
  { id: 'PN_MANO', discipline: 'Schéma pneumatique', name: 'Manomètre air', defaultLabel: 'PI-AIR', defaultSublabel: '0-10 bar', category: 'Mesure' },
  { id: 'PN_VENTOUSE', discipline: 'Schéma pneumatique', name: 'Éjecteur vide / Ventouse', defaultLabel: 'VIDE', defaultSublabel: '-0.8 bar', category: 'Actionneur' },
];

export function getTemplateForDiscipline(discipline: SchematicDiscipline): CustomSchematicData {
  if (discipline === 'Schéma électrique') {
    const nodes: SchematicNode[] = [
      { id: 'n1', symbolId: 'EL_ALIM_400V', label: '400V 3~', sublabel: 'L1/L2/L3', x: 100, y: 180 },
      { id: 'n2', symbolId: 'EL_SECTIONNEUR', label: 'Q1', sublabel: 'LOTO 125A', x: 240, y: 180 },
      { id: 'n3', symbolId: 'EL_CONTACTEUR', label: 'KM1', sublabel: '24V DC', x: 380, y: 180 },
      { id: 'n4', symbolId: 'EL_VFD', label: 'VFD', sublabel: '46.8 Hz', x: 540, y: 180 },
      { id: 'n5', symbolId: 'EL_MOTEUR', label: 'M1 3~', sublabel: '22 kW', x: 700, y: 180 },
      { id: 'n6', symbolId: 'EL_TERRE', label: 'PE', sublabel: '280 MΩ', x: 700, y: 300 },
      { id: 'n7', symbolId: 'EL_AU', label: 'AU', sublabel: 'Cat. 3', x: 240, y: 80 },
      { id: 'n8', symbolId: 'EL_BOUTON', label: 'S1/S2', sublabel: 'Marche', x: 380, y: 80 },
    ];
    const wires: SchematicWire[] = [
      { id: 'w1', fromId: 'n1', toId: 'n2', kind: 'power' },
      { id: 'w2', fromId: 'n2', toId: 'n3', kind: 'power' },
      { id: 'w3', fromId: 'n3', toId: 'n4', kind: 'power' },
      { id: 'w4', fromId: 'n4', toId: 'n5', kind: 'power' },
      { id: 'w5', fromId: 'n5', toId: 'n6', kind: 'return' },
      { id: 'w6', fromId: 'n7', toId: 'n8', kind: 'control' },
      { id: 'w7', fromId: 'n8', toId: 'n3', kind: 'control' },
    ];
    return { discipline, nodes, wires };
  }

  if (discipline === 'Schéma hydraulique') {
    const nodes: SchematicNode[] = [
      { id: 'n1', symbolId: 'HYD_BACHE', label: 'BÂCHE', sublabel: 'VG46 · 85%', x: 100, y: 280 },
      { id: 'n2', symbolId: 'HYD_MOTEUR', label: 'M1', sublabel: '18.5 kW', x: 100, y: 160 },
      { id: 'n3', symbolId: 'HYD_POMPE', label: 'P1', sublabel: '160 bar', x: 220, y: 160 },
      { id: 'n4', symbolId: 'HYD_CLAPET', label: 'CR1', sublabel: 'Anti-retour', x: 340, y: 160 },
      { id: 'n5', symbolId: 'HYD_LIMITEUR', label: 'LP1', sublabel: 'Taré 180b', x: 340, y: 280 },
      { id: 'n6', symbolId: 'HYD_ACCU', label: 'ACC1', sublabel: 'N₂ 90 bar', x: 460, y: 280 },
      { id: 'n7', symbolId: 'HYD_DISTRIB_43', label: 'YV4/3', sublabel: 'Y1 / Y2', x: 540, y: 160 },
      { id: 'n8', symbolId: 'HYD_VERIN', label: 'V1', sublabel: 'Double effet', x: 740, y: 160 },
      { id: 'n9', symbolId: 'HYD_FILTRE', label: 'FLT1', sublabel: 'ΔP 1.1b', x: 540, y: 280 },
    ];
    const wires: SchematicWire[] = [
      { id: 'w1', fromId: 'n1', toId: 'n3', kind: 'control' },
      { id: 'w2', fromId: 'n2', toId: 'n3', kind: 'return' },
      { id: 'w3', fromId: 'n3', toId: 'n4', kind: 'power' },
      { id: 'w4', fromId: 'n4', toId: 'n7', kind: 'power' },
      { id: 'w5', fromId: 'n4', toId: 'n5', kind: 'power' },
      { id: 'w6', fromId: 'n4', toId: 'n6', kind: 'power' },
      { id: 'w7', fromId: 'n7', toId: 'n8', kind: 'power' },
      { id: 'w8', fromId: 'n7', toId: 'n9', kind: 'return' },
      { id: 'w9', fromId: 'n9', toId: 'n1', kind: 'return' },
    ];
    return { discipline, nodes, wires };
  }

  // Pneumatique
  const nodes: SchematicNode[] = [
    { id: 'n1', symbolId: 'PN_SOURCE', label: 'AIR 8b', sublabel: 'Rosée +3°C', x: 100, y: 180 },
    { id: 'n2', symbolId: 'PN_FRL', label: 'FRL1', sublabel: '5µm · 6.0b', x: 240, y: 180 },
    { id: 'n3', symbolId: 'PN_PURGE', label: 'V-LOTO', sublabel: 'Purge 3/2', x: 380, y: 180 },
    { id: 'n4', symbolId: 'PN_DISTRIB_52', label: 'YV5/2', sublabel: 'YV1 / YV2', x: 520, y: 180 },
    { id: 'n5', symbolId: 'PN_LIM_DEBIT', label: 'LD1', sublabel: 'Réglage', x: 640, y: 120 },
    { id: 'n6', symbolId: 'PN_VERIN', label: 'V1', sublabel: 'Bridage', x: 760, y: 180 },
    { id: 'n7', symbolId: 'PN_CAPTEUR', label: 'a0 / a1', sublabel: 'ILS 24V', x: 760, y: 270 },
  ];
  const wires: SchematicWire[] = [
    { id: 'w1', fromId: 'n1', toId: 'n2', kind: 'power' },
    { id: 'w2', fromId: 'n2', toId: 'n3', kind: 'power' },
    { id: 'w3', fromId: 'n3', toId: 'n4', kind: 'power' },
    { id: 'w4', fromId: 'n4', toId: 'n5', kind: 'power' },
    { id: 'w5', fromId: 'n5', toId: 'n6', kind: 'power' },
    { id: 'w6', fromId: 'n4', toId: 'n6', kind: 'return' },
  ];
  return { discipline, nodes, wires };
}

export interface CadPalette {
  bg: string;
  grid: string;
  frame: string;
  text: string;
  muted: string;
  wirePrimary: string;
  wireSecondary: string;
  wirePower: string;
  wireDanger: string;
  wireSuccess: string;
  wireNeutral: string;
  boxFill: string;
  boxStroke: string;
}

export interface SymbolSimOverlay {
  active: boolean;
  energized: boolean;
  fault: boolean;
  cylinderExt?: number;
  motorRunning?: boolean;
  motorRpm?: number;
}

export function renderNormalizedSymbolSvg(
  node: SchematicNode,
  pal: CadPalette,
  selected = false,
  sim?: SymbolSimOverlay
) {
  const strokeMain = selected
    ? '#FBBF24'
    : sim?.active
    ? sim.fault
      ? pal.wireDanger
      : sim.energized
      ? pal.wireSuccess
      : pal.wireNeutral
    : pal.wirePrimary;
  const rot = node.rotation ?? 0;

  const drawShape = () => {
    switch (node.symbolId) {
      case 'EL_ALIM_400V':
        return (
          <g>
            <rect x="-30" y="-22" width="60" height="44" rx="4" fill={pal.boxFill} stroke={pal.wirePower} strokeWidth="2.2" />
            <line x1="-18" y1="-10" x2="18" y2="-10" stroke={pal.wirePower} strokeWidth="2" />
            <line x1="-18" y1="0" x2="18" y2="0" stroke={pal.wirePrimary} strokeWidth="2" />
            <line x1="-18" y1="10" x2="18" y2="10" stroke={pal.wireSecondary} strokeWidth="2" />
          </g>
        );
      case 'EL_SECTIONNEUR':
      case 'EL_DISJONCTEUR':
        return (
          <g>
            <rect x="-26" y="-22" width="52" height="44" rx="4" fill={pal.boxFill} stroke={strokeMain} strokeWidth="2" />
            <circle cx="-12" cy="8" r="2.5" fill={pal.wirePower} />
            <line x1="-12" y1="8" x2="10" y2="-12" stroke={pal.wireSuccess} strokeWidth="2.4" />
            <line x1="4" y1="-12" x2="14" y2="-12" stroke={pal.wireDanger} strokeWidth="2" />
            <line x1="-16" y1="0" x2="16" y2="0" stroke={pal.muted} strokeWidth="1.2" strokeDasharray="3 2" />
          </g>
        );
      case 'EL_CONTACTEUR':
        return (
          <g>
            <rect x="-28" y="-22" width="56" height="44" rx="4" fill={pal.boxFill} stroke={strokeMain} strokeWidth="2" />
            <line x1="-18" y1="-8" x2="-4" y2="-8" stroke={pal.wirePower} strokeWidth="2" />
            <line x1="4" y1="-8" x2="18" y2="-8" stroke={pal.wirePower} strokeWidth="2" />
            <line x1="-4" y1="-14" x2="4" y2="-2" stroke={pal.wireSuccess} strokeWidth="2.2" />
            <rect x="-12" y="4" width="24" height="12" fill="none" stroke={pal.wirePrimary} strokeWidth="1.8" />
          </g>
        );
      case 'EL_THERMIQUE':
        return (
          <g>
            <rect x="-26" y="-22" width="52" height="44" rx="4" fill={pal.boxFill} stroke={strokeMain} strokeWidth="2" />
            <path d="M -16 0 L -8 0 L -4 -10 L 4 10 L 8 0 L 16 0" fill="none" stroke={pal.wirePower} strokeWidth="2.2" />
          </g>
        );
      case 'EL_VFD':
        return (
          <g>
            <rect x="-34" y="-24" width="68" height="48" rx="4" fill={pal.boxFill} stroke={pal.wirePrimary} strokeWidth="2.4" />
            <line x1="-22" y1="12" x2="22" y2="-12" stroke={pal.wirePrimary} strokeWidth="1.4" />
            <text x="-15" y="-4" fill={pal.wirePower} fontSize="11" fontFamily="monospace" fontWeight="700">=</text>
            <text x="8" y="14" fill={pal.wireSuccess} fontSize="11" fontFamily="monospace" fontWeight="700">~</text>
          </g>
        );
      case 'EL_MOTEUR':
      case 'HYD_MOTEUR': {
        const running = Boolean(sim?.active && sim.motorRunning && sim.energized);
        return (
          <g>
            <circle
              cx="0"
              cy="0"
              r="24"
              fill={pal.boxFill}
              stroke={running ? pal.wireSuccess : sim?.active && !sim.energized ? pal.wireNeutral : pal.text}
              strokeWidth="2.4"
            />
            {running && (
              <circle
                cx="0"
                cy="0"
                r="29"
                fill="none"
                stroke={pal.wireSuccess}
                strokeWidth="1.5"
                strokeDasharray="6 4"
              />
            )}
            <text x="0" y="5" textAnchor="middle" fill={running ? pal.wireSuccess : pal.text} fontSize="13" fontFamily="monospace" fontWeight="700">
              {node.symbolId === 'EL_MOTEUR' ? 'M3~' : 'M'}
            </text>
          </g>
        );
      }
      case 'EL_AU':
        return (
          <g>
            <rect x="-26" y="-20" width="52" height="40" rx="4" fill={pal.boxFill} stroke={pal.wireDanger} strokeWidth="2.2" />
            <path d="M -14 0 A 14 14 0 0 1 14 0 Z" fill={pal.wireDanger} fillOpacity="0.35" stroke={pal.wireDanger} strokeWidth="1.8" />
            <line x1="0" y1="0" x2="0" y2="12" stroke={pal.wireDanger} strokeWidth="2" />
          </g>
        );
      case 'EL_BOUTON':
        return (
          <g>
            <rect x="-26" y="-20" width="52" height="40" rx="4" fill={pal.boxFill} stroke={pal.wireSuccess} strokeWidth="2" />
            <line x1="-16" y1="6" x2="-4" y2="6" stroke={pal.wireSuccess} strokeWidth="2" />
            <line x1="4" y1="6" x2="16" y2="6" stroke={pal.wireSuccess} strokeWidth="2" />
            <line x1="-6" y1="-2" x2="6" y2="-2" stroke={pal.text} strokeWidth="2.2" />
            <line x1="0" y1="-10" x2="0" y2="-2" stroke={pal.text} strokeWidth="1.8" />
          </g>
        );
      case 'EL_VOYANT':
        return (
          <g>
            <circle cx="0" cy="0" r="18" fill={pal.boxFill} stroke={pal.wireSuccess} strokeWidth="2.2" />
            <line x1="-12" y1="-12" x2="12" y2="12" stroke={pal.wireSuccess} strokeWidth="1.8" />
            <line x1="12" y1="-12" x2="-12" y2="12" stroke={pal.wireSuccess} strokeWidth="1.8" />
          </g>
        );
      case 'EL_TERRE':
        return (
          <g>
            <rect x="-24" y="-20" width="48" height="40" rx="4" fill={pal.boxFill} stroke={pal.wireSuccess} strokeWidth="1.6" strokeDasharray="3 2" />
            <line x1="0" y1="-14" x2="0" y2="2" stroke={pal.wireSuccess} strokeWidth="2.2" />
            <line x1="-14" y1="2" x2="14" y2="2" stroke={pal.wireSuccess} strokeWidth="2.4" />
            <line x1="-9" y1="8" x2="9" y2="8" stroke={pal.wireSuccess} strokeWidth="2" />
            <line x1="-4" y1="14" x2="4" y2="14" stroke={pal.wireSuccess} strokeWidth="1.8" />
          </g>
        );
      // Hydraulique
      case 'HYD_BACHE':
        return (
          <g>
            <path d="M -28 -16 L -28 20 L 28 20 L 28 -16" fill="none" stroke={pal.text} strokeWidth="2.4" />
            <rect x="-26" y="-2" width="52" height="20" fill={pal.wirePrimary} fillOpacity="0.25" />
          </g>
        );
      case 'HYD_POMPE':
        return (
          <g>
            <circle cx="0" cy="0" r="24" fill={pal.boxFill} stroke={pal.wirePrimary} strokeWidth="2.4" />
            <polygon points="0,-20 -7,-8 7,-8" fill={pal.wirePrimary} />
            <line x1="-22" y1="22" x2="22" y2="-22" stroke={pal.wirePower} strokeWidth="1.8" />
            <polygon points="22,-22 13,-19 19,-13" fill={pal.wirePower} />
          </g>
        );
      case 'HYD_LIMITEUR':
        return (
          <g>
            <rect x="-20" y="-20" width="40" height="40" fill={pal.boxFill} stroke={pal.wireDanger} strokeWidth="2" />
            <line x1="0" y1="-15" x2="0" y2="14" stroke={pal.wireDanger} strokeWidth="2" />
            <polygon points="0,15 -5,6 5,6" fill={pal.wireDanger} />
            <path d="M 20 -6 L 26 -10 L 20 -14" fill="none" stroke={pal.wirePower} strokeWidth="1.6" />
          </g>
        );
      case 'HYD_CLAPET':
        return (
          <g>
            <rect x="-24" y="-18" width="48" height="36" rx="4" fill={pal.boxFill} stroke={strokeMain} strokeWidth="1.8" />
            <circle cx="4" cy="0" r="7" fill={pal.boxFill} stroke={pal.wirePrimary} strokeWidth="2" />
            <path d="M -8 -9 L 4 0 L -8 9" fill="none" stroke={pal.wirePrimary} strokeWidth="2" />
          </g>
        );
      case 'HYD_ACCU':
        return (
          <g>
            <rect x="-18" y="-26" width="36" height="52" rx="16" fill={pal.boxFill} stroke={pal.wirePower} strokeWidth="2.2" />
            <path d="M -16 0 Q 0 -9 16 0" fill="none" stroke={pal.wirePrimary} strokeWidth="2" />
            <text x="0" y="-6" textAnchor="middle" fill={pal.text} fontSize="10" fontFamily="monospace" fontWeight="700">N₂</text>
          </g>
        );
      case 'HYD_DISTRIB_43':
        return (
          <g>
            <rect x="-42" y="-18" width="28" height="36" fill={pal.boxFill} stroke={strokeMain} strokeWidth="2" />
            <rect x="-14" y="-18" width="28" height="36" fill={pal.boxFill} stroke={strokeMain} strokeWidth="2" />
            <rect x="14" y="-18" width="28" height="36" fill={pal.boxFill} stroke={strokeMain} strokeWidth="2" />
            <line x1="-34" y1="12" x2="-34" y2="-12" stroke={pal.wireSuccess} strokeWidth="1.8" />
            <line x1="-22" y1="-12" x2="-22" y2="12" stroke={pal.wireSuccess} strokeWidth="1.8" />
            <line x1="-6" y1="6" x2="6" y2="6" stroke={pal.muted} strokeWidth="2" />
            <line x1="20" y1="12" x2="36" y2="-12" stroke={pal.wirePower} strokeWidth="1.8" />
            <line x1="36" y1="12" x2="20" y2="-12" stroke={pal.wirePower} strokeWidth="1.8" />
          </g>
        );
      case 'HYD_FILTRE':
        return (
          <g>
            <polygon points="-24,0 0,-22 24,0 0,22" fill={pal.boxFill} stroke={pal.wireSecondary} strokeWidth="2" />
            <line x1="0" y1="-22" x2="0" y2="22" stroke={pal.wireSecondary} strokeWidth="1.6" strokeDasharray="3 2" />
          </g>
        );
      case 'HYD_MANO':
      case 'PN_MANO':
        return (
          <g>
            <circle cx="0" cy="0" r="18" fill={pal.boxFill} stroke={pal.wirePower} strokeWidth="2" />
            <line x1="0" y1="0" x2="10" y2="-10" stroke={pal.wireDanger} strokeWidth="2" />
          </g>
        );
      case 'HYD_VERIN':
      case 'PN_VERIN': {
        const extRatio = sim?.active ? (sim.cylinderExt ?? 0) / 100 : 0.45;
        const pistonX = -28 + Math.round(extRatio * 42);
        return (
          <g>
            <rect
              x="-38"
              y="-18"
              width="76"
              height="36"
              fill={pal.boxFill}
              stroke={sim?.active && sim.energized ? pal.wireSuccess : pal.text}
              strokeWidth="2.2"
            />
            <rect
              x={pistonX}
              y="-16"
              width="9"
              height="32"
              fill={sim?.active && sim.energized ? pal.wireSuccess : pal.wirePrimary}
            />
            <rect x={pistonX + 9} y="-5" width="44" height="10" fill={pal.text} />
          </g>
        );
      }
      // Pneumatique
      case 'PN_SOURCE':
        return (
          <g>
            <circle cx="0" cy="0" r="22" fill={pal.boxFill} stroke={pal.wirePrimary} strokeWidth="2.2" />
            <polygon points="11,0 -6,-8 -6,8" fill="none" stroke={pal.wirePrimary} strokeWidth="2" />
          </g>
        );
      case 'PN_FRL':
        return (
          <g>
            <rect x="-34" y="-22" width="68" height="44" rx="4" fill={pal.boxFill} stroke={pal.wirePrimary} strokeWidth="2" strokeDasharray="5 3" />
            <polygon points="-24,0 -12,-12 0,0 -12,12" fill="none" stroke={pal.wirePrimary} strokeWidth="1.6" />
            <circle cx="14" cy="-6" r="9" fill="none" stroke={pal.wirePower} strokeWidth="1.6" />
            <line x1="14" y1="-6" x2="19" y2="-11" stroke={pal.wirePower} strokeWidth="1.6" />
          </g>
        );
      case 'PN_PURGE':
        return (
          <g>
            <rect x="-26" y="-18" width="52" height="36" rx="3" fill={pal.boxFill} stroke={pal.wirePower} strokeWidth="2" />
            <line x1="-14" y1="10" x2="14" y2="-10" stroke={pal.wirePower} strokeWidth="2" />
            <polygon points="-4,18 4,18 0,25" fill={pal.muted} />
          </g>
        );
      case 'PN_DISTRIB_52':
        return (
          <g>
            <rect x="-34" y="-18" width="34" height="36" fill={pal.boxFill} stroke={strokeMain} strokeWidth="2" />
            <rect x="0" y="-18" width="34" height="36" fill={pal.boxFill} stroke={strokeMain} strokeWidth="2" />
            <line x1="-25" y1="12" x2="-25" y2="-12" stroke={pal.wireSuccess} strokeWidth="1.8" />
            <line x1="-9" y1="-12" x2="-9" y2="12" stroke={pal.wireSuccess} strokeWidth="1.8" />
            <line x1="8" y1="12" x2="26" y2="-12" stroke={pal.wirePower} strokeWidth="1.8" />
            <line x1="26" y1="12" x2="8" y2="-12" stroke={pal.wirePower} strokeWidth="1.8" />
          </g>
        );
      case 'PN_LIM_DEBIT':
        return (
          <g>
            <rect x="-22" y="-18" width="44" height="36" rx="4" fill={pal.boxFill} stroke={pal.wirePower} strokeWidth="1.8" />
            <path d="M -12 -10 Q 0 0 -12 10" fill="none" stroke={pal.wirePower} strokeWidth="2" />
            <path d="M 12 -10 Q 0 0 12 10" fill="none" stroke={pal.wirePower} strokeWidth="2" />
          </g>
        );
      case 'PN_CAPTEUR':
        return (
          <g>
            <rect x="-24" y="-14" width="48" height="28" rx="3" fill={pal.boxFill} stroke={pal.wireSuccess} strokeWidth="2" />
            <polygon points="-14,0 -6,-6 -6,6" fill={pal.wireSuccess} />
            <line x1="-2" y1="0" x2="14" y2="0" stroke={pal.wireSuccess} strokeWidth="2" />
          </g>
        );
      case 'PN_VENTOUSE':
        return (
          <g>
            <rect x="-22" y="-18" width="44" height="24" fill={pal.boxFill} stroke={pal.wirePrimary} strokeWidth="1.8" />
            <path d="M -18 16 L -10 6 L 10 6 L 18 16 Z" fill={pal.wirePrimary} fillOpacity="0.3" stroke={pal.wirePrimary} strokeWidth="2" />
          </g>
        );
      default:
        return <rect x="-24" y="-18" width="48" height="36" rx="4" fill={pal.boxFill} stroke={strokeMain} strokeWidth="2" />;
    }
  };

  return (
    <g transform={`translate(${node.x}, ${node.y})`}>
      {selected && (
        <rect
          x="-48"
          y="-34"
          width="96"
          height="84"
          rx="6"
          fill="none"
          stroke="#FBBF24"
          strokeWidth="1.8"
          strokeDasharray="4 3"
        />
      )}
      <g transform={`rotate(${rot})`}>{drawShape()}</g>
      {sim?.active && (
        <circle
          cx="34"
          cy="-22"
          r="5"
          fill={sim.fault ? pal.wireDanger : sim.energized ? pal.wireSuccess : pal.wireNeutral}
          stroke={pal.bg}
          strokeWidth="1.5"
        />
      )}
      <text
        x="0"
        y="36"
        textAnchor="middle"
        fill={sim?.active && sim.fault ? pal.wireDanger : pal.text}
        fontSize="11"
        fontFamily="monospace"
        fontWeight="700"
      >
        {node.label}
      </text>
      {node.sublabel && (
        <text
          x="0"
          y="49"
          textAnchor="middle"
          fill={sim?.active && sim.motorRunning && node.symbolId === 'EL_MOTEUR' ? pal.wireSuccess : pal.muted}
          fontSize="9.5"
          fontFamily="monospace"
        >
          {sim?.active && sim.motorRunning && node.symbolId === 'EL_MOTEUR'
            ? `${sim.motorRpm ?? 0} tr/min`
            : node.sublabel}
        </text>
      )}
    </g>
  );
}
