import type { CustomSchematicData, SchematicDiscipline } from '../types/maintenance';

export interface SimControls {
  // Electrical
  q1Closed: boolean;
  emergencyOk: boolean; // true = AU armé (NC fermé)
  startCmd: boolean; // S2/S1 marche
  thermalOk: boolean; // F1 OK
  vfdHz: number;
  // Hydraulic
  pumpRunning: boolean;
  hydValvePos: 'Y1' | '0' | 'Y2'; // Y1 = sortie vérin, 0 = centre fermé, Y2 = rentrée
  accuDepressurized: boolean;
  filterClogged: boolean;
  // Pneumatic
  airSupplyOpen: boolean; // Purge LOTO fermée = air passe
  pneuValvePos: 'YV1' | 'YV2'; // YV1 = sortie, YV2 = rentrée
  frlLeakTest: boolean;
}

export const DEFAULT_SIM_CONTROLS: SimControls = {
  q1Closed: true,
  emergencyOk: true,
  startCmd: true,
  thermalOk: true,
  vfdHz: 46.8,
  pumpRunning: true,
  hydValvePos: 'Y1',
  accuDepressurized: false,
  filterClogged: false,
  airSupplyOpen: true,
  pneuValvePos: 'YV1',
  frlLeakTest: false,
};

export interface SimulationResult {
  energizedNodes: Set<string>;
  energizedWires: Set<string>;
  faultNodes: Set<string>;
  motorRunning: boolean;
  motorRpm: number;
  estimatedCurrentA: number;
  systemPressureBar: number;
  cylinderExtension: number; // 0 to 100
  sensorA0: boolean;
  sensorA1: boolean;
  diagnostics: string[];
}

function isNodeConductive(
  symbolId: string,
  discipline: SchematicDiscipline,
  controls: SimControls
): { passes: boolean; fault: boolean } {
  if (discipline === 'Schéma électrique') {
    switch (symbolId) {
      case 'EL_SECTIONNEUR':
      case 'EL_DISJONCTEUR':
        return { passes: controls.q1Closed, fault: !controls.q1Closed };
      case 'EL_AU':
        return { passes: controls.emergencyOk, fault: !controls.emergencyOk };
      case 'EL_THERMIQUE':
        return { passes: controls.thermalOk, fault: !controls.thermalOk };
      case 'EL_BOUTON':
        return { passes: controls.startCmd && controls.emergencyOk, fault: false };
      case 'EL_CONTACTEUR':
        return {
          passes: controls.q1Closed && controls.emergencyOk && controls.thermalOk && controls.startCmd,
          fault: !controls.thermalOk || !controls.emergencyOk,
        };
      case 'EL_VFD':
        return {
          passes:
            controls.q1Closed &&
            controls.emergencyOk &&
            controls.thermalOk &&
            controls.startCmd &&
            controls.vfdHz > 0,
          fault: !controls.thermalOk,
        };
      default:
        return { passes: true, fault: false };
    }
  }

  if (discipline === 'Schéma hydraulique') {
    switch (symbolId) {
      case 'HYD_POMPE':
        return { passes: controls.pumpRunning && !controls.accuDepressurized, fault: false };
      case 'HYD_FILTRE':
        return { passes: true, fault: controls.filterClogged };
      case 'HYD_DISTRIB_43':
        return {
          passes: controls.pumpRunning && !controls.accuDepressurized && controls.hydValvePos !== '0',
          fault: false,
        };
      default:
        return { passes: true, fault: false };
    }
  }

  // Pneumatique
  switch (symbolId) {
    case 'PN_PURGE':
      return { passes: controls.airSupplyOpen, fault: !controls.airSupplyOpen };
    case 'PN_FRL':
      return { passes: controls.airSupplyOpen, fault: controls.frlLeakTest };
    case 'PN_DISTRIB_52':
      return { passes: controls.airSupplyOpen, fault: false };
    default:
      return { passes: true, fault: false };
  }
}

export function solveCustomSchematicSimulation(
  data: CustomSchematicData,
  controls: SimControls
): SimulationResult {
  const energizedNodes = new Set<string>();
  const energizedWires = new Set<string>();
  const faultNodes = new Set<string>();
  const diagnostics: string[] = [];

  const sourceSymbols =
    data.discipline === 'Schéma électrique'
      ? ['EL_ALIM_400V', 'EL_AU']
      : data.discipline === 'Schéma hydraulique'
      ? ['HYD_BACHE', 'HYD_POMPE', 'HYD_MOTEUR']
      : ['PN_SOURCE'];

  // Identify faulted nodes directly from controls
  for (const node of data.nodes) {
    const state = isNodeConductive(node.symbolId, data.discipline, controls);
    if (state.fault) {
      faultNodes.add(node.id);
    }
  }

  // BFS propagation from active sources across undirected/directed schematic wires
  const queue: string[] = [];
  for (const node of data.nodes) {
    if (sourceSymbols.includes(node.symbolId)) {
      const st = isNodeConductive(node.symbolId, data.discipline, controls);
      if (st.passes) {
        energizedNodes.add(node.id);
        queue.push(node.id);
      }
    }
  }

  while (queue.length > 0) {
    const currId = queue.shift()!;
    const currNode = data.nodes.find((n) => n.id === currId);
    if (!currNode) continue;

    const currCond = isNodeConductive(currNode.symbolId, data.discipline, controls);
    if (!currCond.passes) continue;

    for (const wire of data.wires) {
      let neighborId: string | null = null;
      if (wire.fromId === currId) neighborId = wire.toId;
      else if (wire.toId === currId) neighborId = wire.fromId;

      if (!neighborId) continue;

      // Return / PE wires energize only if they aren't blocked; keep PE visual distinct
      const neighbor = data.nodes.find((n) => n.id === neighborId);
      if (!neighbor) continue;

      energizedWires.add(wire.id);

      if (!energizedNodes.has(neighborId)) {
        energizedNodes.add(neighborId);
        const neighCond = isNodeConductive(neighbor.symbolId, data.discipline, controls);
        if (neighCond.passes) {
          queue.push(neighborId);
        }
      }
    }
  }

  // Compute physical outputs
  let motorRunning = false;
  let motorRpm = 0;
  let estimatedCurrentA = 0;
  let systemPressureBar = 0;
  let cylinderExtension = 0;

  if (data.discipline === 'Schéma électrique') {
    const motors = data.nodes.filter((n) => n.symbolId === 'EL_MOTEUR');
    const activeMotors = motors.filter((m) => energizedNodes.has(m.id));
    motorRunning = activeMotors.length > 0 && controls.vfdHz > 0;
    motorRpm = motorRunning ? Math.round((controls.vfdHz / 50) * 1475) : 0;
    estimatedCurrentA = motorRunning ? +(14.2 + (controls.vfdHz / 50) * 28.4).toFixed(1) : 0;

    if (!controls.emergencyOk) {
      diagnostics.push('Arrêt d’urgence (AU) enclenché — Chaîne de sécurité coupée.');
    } else if (!controls.q1Closed) {
      diagnostics.push('Sectionneur Q1 ouvert — Circuit consigné hors tension (0 V).');
    } else if (!controls.thermalOk) {
      diagnostics.push('Défaut relais thermique F1 — Bobine KM1 déclenchée.');
    } else if (!controls.startCmd) {
      diagnostics.push('Circuit prêt (24 V armé) — En attente ordre Marche S2.');
    } else if (motors.length === 0) {
      diagnostics.push('Aucun moteur M3~ présent sur la planche.');
    } else if (!motorRunning) {
      diagnostics.push('Câblage incomplet : le moteur M3~ n’est pas relié à la source 400 V.');
    } else {
      diagnostics.push(
        `Simulation OK : ${activeMotors.map((m) => m.label).join(', ')} en rotation à ${motorRpm} tr/min (${estimatedCurrentA} A).`
      );
    }
  } else if (data.discipline === 'Schéma hydraulique') {
    const cylinders = data.nodes.filter((n) => n.symbolId === 'HYD_VERIN');
    const activeCyls = cylinders.filter((c) => energizedNodes.has(c.id));
    if (controls.accuDepressurized) {
      systemPressureBar = 0;
      cylinderExtension = 0;
      diagnostics.push('Vanne de décharge accumulateur ouverte — Circuit dépressurisé à 0 bar.');
    } else if (!controls.pumpRunning) {
      systemPressureBar = 12;
      cylinderExtension = 0;
      diagnostics.push('Pompe P1 à l’arrêt — Pression résiduelle 12 bar.');
    } else {
      systemPressureBar = controls.hydValvePos === '0' ? 160 : 142;
      if (activeCyls.length > 0) {
        cylinderExtension = controls.hydValvePos === 'Y1' ? 100 : controls.hydValvePos === 'Y2' ? 0 : 50;
        diagnostics.push(
          controls.hydValvePos === 'Y1'
            ? `Pression ${systemPressureBar} bar : Distributeur Y1 actif → Vérin sorti (100 %).`
            : controls.hydValvePos === 'Y2'
            ? `Pression ${systemPressureBar} bar : Distributeur Y2 actif → Vérin rentré (0 %).`
            : `Distributeur centre fermé : Vérin maintenu en position sous ${systemPressureBar} bar.`
        );
      } else {
        diagnostics.push(
          controls.hydValvePos === '0'
            ? `Centrale en pression (${systemPressureBar} bar) — Distributeur 4/3 en position neutre.`
            : 'Attention : aucun vérin raccordé au refoulement hydraulique.'
        );
      }
      if (controls.filterClogged) {
        diagnostics.push('Alerte : ΔP filtre retour > 2.5 bar (colmatage simulé).');
      }
    }
  } else {
    // Pneumatique
    const cylinders = data.nodes.filter((n) => n.symbolId === 'PN_VERIN');
    const activeCyls = cylinders.filter((c) => energizedNodes.has(c.id));
    if (!controls.airSupplyOpen) {
      systemPressureBar = 0;
      cylinderExtension = 0;
      diagnostics.push('Vanne LOTO 3/2 fermée & circuit purgé (0.0 bar).');
    } else {
      systemPressureBar = controls.frlLeakTest ? 3.4 : 6.1;
      cylinderExtension = activeCyls.length > 0 ? (controls.pneuValvePos === 'YV1' ? 100 : 0) : 0;
      if (activeCyls.length === 0) {
        diagnostics.push(`Réseau sous ${systemPressureBar} bar — Reliez un vérin au distributeur 5/2.`);
      } else {
        diagnostics.push(
          controls.pneuValvePos === 'YV1'
            ? `Air ${systemPressureBar} bar : Pilotage YV1 → Tige sortie (capteur a1 = 1).`
            : `Air ${systemPressureBar} bar : Pilotage YV2 → Tige rentrée (capteur a0 = 1).`
        );
      }
      if (controls.frlLeakTest) {
        diagnostics.push('Chute de pression détectée (3.4 bar < seuil 5.5 bar) — Fuite FRL simulée.');
      }
    }
  }

  return {
    energizedNodes,
    energizedWires,
    faultNodes,
    motorRunning,
    motorRpm,
    estimatedCurrentA,
    systemPressureBar,
    cylinderExtension,
    sensorA0: cylinderExtension <= 10,
    sensorA1: cylinderExtension >= 90,
    diagnostics,
  };
}
