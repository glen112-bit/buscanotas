// src/utilis/audioUtils.ts

export const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

export const frequencyToNote = (frequency: number) => {
  const noteNum = 12 * (Math.log(frequency / 440) / Math.log(2)) + 69;
  const noteName = NOTE_NAMES[Math.round(noteNum) % 12];
  const octave = Math.floor(Math.round(noteNum) / 12) - 1;
  return `${noteName}${octave}`;
};


export const autoCorrelateReal = (buffer: Float32Array, sampleRate: number) => {
  // 1. Umbral de energía: Si la señal es muy débil, ignorar
  let sum = 0;
  for (let i = 0; i < buffer.length; i++) sum += buffer[i] * buffer[i];
  if (Math.sqrt(sum / buffer.length) < 0.01) return -1;

  // 2. Autocorrelación
  const size = buffer.length;
  const c = new Float32Array(size);
  for (let lag = 0; lag < size; lag++) {
    for (let i = 0; i < size - lag; i++) {
      c[lag] += buffer[i] * buffer[i + lag];
    }
  }

  // 3. Encontrar el primer pico significativo (no solo el máximo absoluto)
  // Esto evita que la nota salte a octavas superiores erróneamente
  let d = 0;
  while (c[d] > c[d + 1]) d++; // Bajamos la colina inicial
  
  let maxval = -1;
  let maxpos = -1;
  
  // Buscamos el primer pico que destaque
  for (let i = d; i < size; i++) {
    if (c[i] > maxval) {
      maxval = c[i];
      maxpos = i;
    }
  }

  // 4. Validación de confianza
  // Si el pico encontrado no es al menos el 10% del pico inicial (c[0]), es ruido
  if (maxval < c[0] * 0.1) return -1;

  // 5. Interpolación Parabólica (Para mayor precisión entre samples)
  // Esto hace que la nota sea mucho menos "saltarina"
  let finalMaxPos = maxpos;
  if (maxpos > 0 && maxpos < size - 1) {
    const y0 = c[maxpos - 1];
    const y1 = c[maxpos];
    const y2 = c[maxpos + 1];
    const a = (y0 + y2 - 2 * y1) / 2;
    const b = (y2 - y0) / 2;
    if (a !== 0) finalMaxPos = maxpos - b / (2 * a);
  }

  return sampleRate / finalMaxPos;
};
