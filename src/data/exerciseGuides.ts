export type ExerciseGuide = {
  setup: string;
  movement: string;
  trajectory: string;
  muscles: string[];
  tips: string;
};

const GUIDES: Record<string, ExerciseGuide> = {
  'panca piana': {
    setup: 'Sdraiati con piedi ben piantati a terra, scapole addotte e depresse, leggero arco lombare naturale.',
    movement: 'Scendi controllato portando il bilanciere allo sterno basso, poi spingi esplosivo verso l’alto.',
    trajectory: 'Leggermente a J: dal petto basso verso la linea verticale delle spalle.',
    muscles: ['Gran pettorale', 'Tricipiti', 'Deltoide anteriore'],
    tips: 'Mantieni i gomiti a circa 45° dal busto per proteggere le spalle.',
  },
  'panca inclinata': {
    setup: 'Imposta la panca tra 25° e 35°, scapole chiuse e petto aperto.',
    movement: 'Controlla la discesa fino alla parte alta del petto e spingi mantenendo tensione costante.',
    trajectory: 'Verticale sopra la clavicola / petto alto.',
    muscles: ['Petto alto (fasci clavicolari)', 'Deltoide anteriore', 'Tricipiti'],
    tips: 'Evita inclinazioni oltre i 45° per non spostare tutto il carico sui deltoidi.',
  },
  squat: {
    setup: 'Bilanciere stabile sui trapezi, piedi larghezza spalle con punte leggermente extraruotate, core contratto.',
    movement: 'Fletti contemporaneamente anche e ginocchia scendendo almeno al parallelo, poi risali spingendo col centro del piede.',
    trajectory: 'Verticale perfetta sopra il mesopiede.',
    muscles: ['Quadricipiti', 'Glutei', 'Core', 'Adduttori'],
    tips: 'Inspira in pancia (bracing) prima di iniziare la discesa.',
  },
  'stacco da terra': {
    setup: 'Bilanciere a metà piede, tibie vicino all’asta, schiena neutra e petto alto, presa salda.',
    movement: 'Metti in tensione il bilanciere, spingi il pavimento con le gambe e chiudi le anche senza iperestendere la schiena.',
    trajectory: 'Asta aderente a tibie e cosce lungo tutta la salita.',
    muscles: ['Catena posteriore', 'Glutei', 'Femorali', 'Dorsali', 'Trapezio'],
    tips: 'Pensa a "spingere via il pavimento" invece di tirare con la schiena.',
  },
  'trazioni alla sbarra': {
    setup: 'Presa leggermente più ampia delle spalle, spalle depresse lontano dalle orecchie.',
    movement: 'Tira portando il petto verso la sbarra guidando il movimento con i gomiti verso il basso.',
    trajectory: 'Verticale con leggera apertura del petto in chiusura.',
    muscles: ['Gran dorsale', 'Bicipiti', 'Romboidi', 'Core'],
    tips: 'Controlla la fase eccentrica fino alla completa estensione delle braccia.',
  },
  'military press': {
    setup: 'In piedi, glutei e addome ben contratti, bilanciere appoggiato sui deltoidi anteriori.',
    movement: 'Spingi il bilanciere sopra la testa infilando leggermente la testa in avanti a chiusura.',
    trajectory: 'Verticale stretta davanti al viso, chiusura sopra le orecchie.',
    muscles: ['Deltoidi', 'Tricipiti', 'Core', 'Trapezio superiore'],
    tips: 'Non inarcare eccessivamente la zona lombare: stringi forte i glutei.',
  },
  'rematore con bilanciere': {
    setup: 'Busto inclinato a circa 45°, ginocchia leggermente flesse, schiena neutra e stabile.',
    movement: 'Tira il bilanciere verso l’ombelico avvicinando le scapole con controllo.',
    trajectory: 'Diagonale controllata verso il basso addome.',
    muscles: ['Gran dorsale', 'Romboidi', 'Trapezio medio', 'Bicipiti'],
    tips: 'Evita strattoni con la zona lombare.',
  },
  'hip thrust': {
    setup: 'Parte bassa delle scapole appoggiata alla panca, piedi ben saldi, mento leggermente chiuso.',
    movement: 'Estendi le anche spingendo sui talloni fino ad allineare busto e cosce, pausa 1s in contrazione.',
    trajectory: 'Arco controllato con retroversione del bacino in alto.',
    muscles: ['Glutei', 'Femorali'],
    tips: 'Mantieni le tibie verticali al punto massimo della spinta.',
  },
};

export function getExerciseGuide(name: string, group?: string): ExerciseGuide {
  const key = name.trim().toLocaleLowerCase('it-IT');
  if (GUIDES[key]) return GUIDES[key];

  // Fallback intelligente basato sul gruppo muscolare
  const grp = (group || 'Altro').toLowerCase();
  if (grp === 'petto') {
    return {
      setup: 'Scapole addotte e depresse, petto aperto e presa simmetrica.',
      movement: 'Fase eccentrica controllata (2-3s) e spinta esplosiva mantenendo tensione sul pettorale.',
      trajectory: 'Convergente verso la linea centrale del petto.',
      muscles: ['Gran pettorale', 'Tricipiti', 'Deltoide anteriore'],
      tips: 'Non rimbalzare nel punto di massimo allungamento.',
    };
  }
  if (grp === 'schiena') {
    return {
      setup: 'Colonna neutra, spalle lontane dalle orecchie e core attivo.',
      movement: 'Inizia il movimento deprimendo e retraendo le scapole, portando i gomiti indietro.',
      trajectory: 'Trazione controllata verso il busto o i fianchi.',
      muscles: ['Gran dorsale', 'Trapezio', 'Romboidi', 'Bicipiti'],
      tips: 'Immagina le mani come ganci e guida sempre con i gomiti.',
    };
  }
  if (grp === 'gambe') {
    return {
      setup: 'Appoggio stabile su tutto il piede, ginocchia allineate alle punte e core contratto.',
      movement: 'Discesa fluida fino al range completo senza perdere la curvatura lombare.',
      trajectory: 'Carico centrato sul mesopiede.',
      muscles: ['Quadricipiti', 'Glutei', 'Femorali'],
      tips: 'Controlla la respirazione ad ogni ripetizione.',
    };
  }

  return {
    setup: 'Assumi una postura stabile con core attivo e articolazioni allineate.',
    movement: 'Esegui il movimento con pieno controllo sia in salita che in discesa (2-3s in eccentrica).',
    trajectory: 'Lineare e fluida, evitando compensi con slanci del busto.',
    muscles: [group || 'Gruppo target'],
    tips: 'Prioritizza la qualità tecnica prima di incrementare il carico.',
  };
}
