import React, { useState, useRef, useMemo } from 'react';
import { AudioInputProcessor } from '../../components/AudioInputProcessor';
import { GuitarFretboard } from '../../components/GuitarFretboard';
import { PianoRoll } from '../../components/PianoRoll';
import { identifyChord } from '../../utilis/chordAnalyzer'; // Corregido 'utilis' -> 'utils'

export const Dashboard = () => {
  // --- ESTADOS ---
  const [currentNotes, setCurrentNotes] = useState<{ lead: string[], rhythm: string[] }>({ 
    lead: [], 
    rhythm: [] 
  });
  const [selectedTrack, setSelectedTrack] = useState<string | null>(null);
  const [isAnalysisActive, setIsAnalysisActive] = useState(true);
const [currentAnalysis, setCurrentAnalysis] = useState({ note: null, track: null });

  // --- REFERENCIAS ---
  const leadHistoryRef = useRef<string[][]>([]);
  const rhythmHistoryRef = useRef<string[][]>([]);

  // --- LÓGICA DE PROCESAMIENTO ---
  const processNotes = (raw: any): string[] => {
    if (!raw) return [];
    const arr = Array.isArray(raw) ? raw : [raw];
    return arr
    .filter(Boolean)
    .map((n: string) => String(n).trim().toUpperCase()); // Quitamos el replace de números aquí
  };



  const handleNoteDetected = (notes: any) => {
    // SI ESTÁ PAUSADO: Limpiamos y no hacemos nada más
    if (!isAnalysisActive) {
      setCurrentNotes({ lead: [], rhythm: [] });
      return;
    }

    // SI NO HAY NOTAS: Limpiamos el estado
    if (!notes || (!notes.lead && !notes.rhythm)) {
      setCurrentNotes({ lead: [], rhythm: [] });
      return;
    }

    // SI HAY NOTAS: Procesamos y actualizamos
    setCurrentNotes({
      lead: processNotes(notes.lead),
      rhythm: processNotes(notes.rhythm)
    });
  };
  // 3. Forzar limpieza al cambiar el botón de pausa
  const handleToggleAnalysis = () => {
    setIsAnalysisActive(prev => {
      const newState = !prev;
      if (!newState) {
        setCurrentNotes({ lead: [], rhythm: [] });
      }
      return newState;
    });
  };
  const handleTrackSelect = (track: string) => {
    setSelectedTrack(track);
    setCurrentNotes({ lead: [], rhythm: [] });
    leadHistoryRef.current = [];
    rhythmHistoryRef.current = [];
  };

  // Memorizamos el acorde detectado para evitar cálculos innecesarios en cada render
  const detectedChord = useMemo(() => {
    return identifyChord(currentNotes.rhythm);
  }, [currentNotes.rhythm]);

  return (
    <>
      <div className="min-h-screen bg-[#050505] text-white p-3 md:p-8">
        <AudioInputProcessor 
          isActive={isAnalysisActive}
onNoteDetected={(data: any) => {
    // data ahora es { note: "C4", pureNote: "C", trackName: "guitar" }
    setCurrentAnalysis({ note: data.note, track: data.trackName });
  }}
          // onNoteDetected={handleNoteDetected} // <-- Asegúrate que sea esta función
          onTrackSelect={handleTrackSelect}
          onPlayStateChange={(playing) => console.log("Playing:", playing)}
        />

        <div className="mt-8">
          <div className="flex justify-end mb-4">
            <button
              onClick={handleToggleAnalysis}
              className={`flex items-center gap-3 px-6 py-2 rounded-full border-2 transition-all duration-300 font-bold tracking-tighter text-xs ${
                isAnalysisActive 
                  ? 'border-cyan-500/50 bg-cyan-500/10 text-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.2)]' 
                  : 'border-white/10 bg-white/5 text-slate-500'
              }`}
            >
              <div className={`w-2 h-2 rounded-full ${isAnalysisActive ? 'bg-cyan-400 animate-pulse' : 'bg-slate-600'}`} />
              {isAnalysisActive ? 'MICROPHONE ACTIVE' : 'ANALYSIS PAUSED'}
            </button>
          </div>

          {!selectedTrack ? (
            <div className="text-center p-20 border-2 border-dashed border-white/5 rounded-[3rem] opacity-30">
              <p className="text-slate-400 uppercase tracking-widest text-xs font-bold">
                Selecciona "SOLO" en una pista para activar el análisis visual
              </p>
            </div>
          ) : (selectedTrack === 'guitar' || selectedTrack === 'track_4') ? (
            <div className="flex flex-col gap-12">
              <div className="relative">
                <GuitarFretboard 
activeNote={currentAnalysis.note} 
  trackName={currentAnalysis.track}
                  // activeNote={currentNotes}
                  // trackName={detectedChord}
                  color="#22d3ee"
                />
              </div>
            </div>
          ) : (
            <div className="animate-in fade-in zoom-in duration-500">
              <PianoRoll 
                activeNote={[...currentNotes.lead, ...currentNotes.rhythm]} 
                trackName={selectedTrack} 
              />
            </div>
          )}
        </div>
      </div>
    </>
  );
};
