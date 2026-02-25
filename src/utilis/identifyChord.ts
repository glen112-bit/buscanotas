import { GUITAR_CHORDS } from '../constants/chords';

const identifyChord = (notes: string[]): string | null => {
  if (notes.length < 2) return null;

  // 1. Limpiar octavas y normalizar (C#3 -> C#)
  const pc = Array.from(new Set(notes.map(n => n.replace(/[0-9]/g, ''))));
  
  // 2. Diccionario extendido de intervalos (Semitonos desde la tónica)
  // Maj: [0, 4, 7], Min: [0, 3, 7], 7: [0, 4, 7, 10], etc.
  const chordTypes: { [key: string]: number[] } = {
    '': [0, 4, 7],      // Mayor
    'M': [0, 4, 7],     // Mayor (alternativo)
    'm': [0, 3, 7],     // Menor
    '7': [0, 4, 7, 10],  // Dominante
    'maj7': [0, 4, 7, 11],
    'm7': [0, 3, 7, 10],
    'sus4': [0, 5, 7],
  };

  // 3. Probar cada nota como posible tónica (Root)
  for (const root of pc) {
    const rootIdx = NOTES.indexOf(root);
    // Calcular intervalos de las otras notas respecto a esta tónica
    const intervals = pc.map(note => (NOTES.indexOf(note) - rootIdx + 12) % 12).sort((a, b) => a - b);

    for (const [suffix, pattern] of Object.entries(chordTypes)) {
      // Si el patrón coincide con los intervalos detectados
      if (pattern.every(interval => intervals.includes(interval))) {
        return `${root}${suffix}`;
      }
    }
  }

  return null;
};
