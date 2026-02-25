import { GUITAR_CHORDS } from '../constants/chords';

export const identifyChord = (activeNotes: string[]): string | null => {
  if (activeNotes.length === 0) return null;

  // Limpiamos octavas: ["C3", "E3", "G3"] -> ["C", "E", "G"]
  const currentNotes = [...new Set(activeNotes.map(n => n.replace(/[0-9]/g, '')))];

  let bestMatch: string | null = null;
  let maxMatches = 0;

  // Recorremos el diccionario de acordes
  for (const [chordName, data] of Object.entries(GUITAR_CHORDS)) {
    // Obtenemos las notas que componen este acorde según sus trastes
    const chordNotes = data.frets
      .map((fret, sIdx) => {
        if (fret === -1) return null;
        const strings = ['E', 'B', 'G', 'D', 'A', 'E']; // Notas base
        const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
        const rootIdx = NOTES.indexOf(strings[sIdx]);
        return NOTES[(rootIdx + fret) % 12];
      })
      .filter(n => n !== null) as string[];

    const uniqueChordNotes = [...new Set(chordNotes)];
    
    // Contamos cuántas de las notas activas están en este acorde
    const matches = currentNotes.filter(n => uniqueChordNotes.includes(n)).length;

    // Si coinciden todas las notas del acorde y es la mejor coincidencia hasta ahora
    if (matches > maxMatches && matches >= Math.min(uniqueChordNotes.length, 3)) {
      maxMatches = matches;
      bestMatch = chordName;
    }
  }

  return bestMatch;
};
