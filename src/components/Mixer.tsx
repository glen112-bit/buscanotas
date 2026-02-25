import React, { useState, useEffect } from 'react';
import { getEmoji } from './getEmoji';

interface MixerProps {
  stems: { [key: string]: string };
  volumes: { [key: string]: number };
  onChange: (track: string, value: number) => void;
  colors: { [key: string]: string };
  audioRefs: React.MutableRefObject<{ [key: string]: HTMLAudioElement | null }>;
  selectedTrack: string | null;
  onSelectTrack: (name: string) => void;
  audioContext?: AudioContext | null; 
  // onSetupAnalysis?: (element: HTMLAudioElement, name: string) => void;
onSetupAnalysis: (audioElement: HTMLAudioElement, trackName: string) => Promise<void>;
}

export const Mixer = ({ 
  stems = {}, volumes = {}, onChange, colors, audioRefs, 
  selectedTrack, onSelectTrack, audioContext, onSetupAnalysis 
}: MixerProps) => {
  const [soloTrack, setSoloTrack] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [localUrls, setLocalUrls] = useState<{ [key: string]: string }>({});

  useEffect(() => {
    const convertToBlobs = async () => {
      const newLocalUrls: { [key: string]: string } = {};
      for (const [name, url] of Object.entries(stems)) {
        if (url.startsWith('blob:')) { newLocalUrls[name] = url; continue; }
        try {
          const response = await fetch(url);
          const blob = await response.blob();
          newLocalUrls[name] = URL.createObjectURL(blob);
        } catch (error) { newLocalUrls[name] = url; }
      }
      setLocalUrls(newLocalUrls);
    };
    if (Object.keys(stems).length > 0) convertToBlobs();
  }, [stems]);

  useEffect(() => {
    let animationFrameId: number;
    const syncTimer = () => {
      const masterKey = selectedTrack || Object.keys(stems)[0];
      const masterAudio = audioRefs.current[masterKey];
      if (masterAudio && !masterAudio.paused) {
        setCurrentTime(masterAudio.currentTime);
        if (duration === 0) setDuration(masterAudio.duration);
      }
      animationFrameId = requestAnimationFrame(syncTimer);
    };
    animationFrameId = requestAnimationFrame(syncTimer);
    return () => cancelAnimationFrame(animationFrameId);
  }, [audioRefs, stems, duration, selectedTrack]);

  useEffect(() => {
    Object.keys(stems).forEach((track) => {
      const audio = audioRefs.current[track];
      if (audio) {
        const isMutedBySolo = soloTrack !== null && soloTrack !== track;
        audio.volume = isMutedBySolo ? 0 : (volumes[track] ?? 0.8);
      }
    });
  }, [volumes, soloTrack, stems]);

  const togglePlay = async () => {
    const audios = Object.values(audioRefs.current).filter(a => a !== null) as HTMLAudioElement[];
    if (audioContext?.state === 'suspended') await audioContext.resume();
    if (isPlaying) { audios.forEach(a => a.pause()); setIsPlaying(false); }
    else { try { await Promise.all(audios.map(a => a.play())); setIsPlaying(true); } catch (e) {}}
  };

  return (
    <div className="bg-[#0b0e14]/50 p-6 rounded-[2.5rem] border border-white/5 shadow-2xl backdrop-blur-sm">
      {/* BARRA DE PROGRESO */}
      <div className="w-full mb-8 px-2">
        <div className="flex justify-between text-[10px] font-mono text-white/40 mb-2 uppercase tracking-tighter">
          <span>{Math.floor(currentTime / 60)}:{(Math.floor(currentTime % 60)).toString().padStart(2, '0')}</span>
          <button onClick={togglePlay} className={`font-bold transition-all ${isPlaying ? 'text-red-400' : 'text-cyan-400'}`}>
            {isPlaying ? 'PAUSE SESSION' : 'PLAY ALL'}
          </button>
          <span>{Math.floor(duration / 60)}:{(Math.floor(duration % 60)).toString().padStart(2, '0')}</span>
        </div>
        <div className="relative h-1.5 bg-white/5 rounded-full overflow-hidden">
          <div className="absolute top-0 left-0 h-full bg-cyan-500 shadow-[0_0_10px_rgba(6,182,212,0.5)] transition-all duration-100"
            style={{ width: `${((currentTime || 0) / (duration || 1)) * 100}%` }} />
        </div>
      </div>

      {/* CANALES DEL MIXER */}
      <div className="flex justify-around items-end gap-2 h-80">
        {Object.entries(stems).map(([name, url]) => {
          // LÓGICA DE ESTILOS SEGÚN SELECCIÓN
          const isSelected = selectedTrack === name;
          const isDimmed = selectedTrack !== null && !isSelected;

          return (
            <div key={name} className={`flex flex-col items-center gap-4 h-full transition-all duration-500 ${isDimmed ? 'opacity-20 scale-90 grayscale' : 'opacity-100 scale-100'}`}>
              <audio ref={(el) => { if (el) audioRefs.current[name] = el; }} src={localUrls[name] || url} crossOrigin="anonymous" />

             <button
  onClick={async () => {
    onSelectTrack(name);
    const el = audioRefs.current[name];
    if (el) {
      // Usamos el nombre de la prop, no una función interna inexistente
      await onSetupAnalysis(el, name);
    }
  }}
  // ... resto del estilo
>
  {isSelected ? '👁️' : '🔍'}
</button>

              <button 
                onClick={() => setSoloTrack(soloTrack === name ? null : name)}
                className={`text-[9px] font-black px-3 py-1 rounded-md ${soloTrack === name ? 'bg-yellow-400 text-black' : 'bg-white/5 text-white/20'}`}
              >
                SOLO
              </button>

              {/* FADER VERTICAL */}
              <div className="relative w-10 h-44 bg-black/40 rounded-2xl flex flex-col items-center justify-end p-1.5 border border-white/5 overflow-hidden">
                <input
                  type="range" min="0" max="1" step="0.01"
                  value={volumes[name] ?? 0.8}
                  onChange={(e) => onChange(name, parseFloat(e.target.value))}
                  className="absolute inset-0 w-full h-full cursor-pointer z-20 opacity-0"
                  style={{ appearance: 'slider-vertical', WebkitAppearance: 'slider-vertical' } as any}
                />
                <div 
                  className="w-full rounded-xl transition-all duration-300 relative z-10"
                  style={{ 
                    height: `${(volumes[name] ?? 0.8) * 100}%`, 
                    backgroundColor: colors[name] || '#666',
                    boxShadow: isSelected ? `0 0 25px ${colors[name]}` : 'none'
                  }}
                />
              </div>

              <div className="flex flex-col items-center">
                <span className="text-xl mb-1">{getEmoji(name)}</span>
                <span className={`text-[9px] font-bold uppercase tracking-widest ${isSelected ? 'text-cyan-400' : 'text-white/30'}`}>
                  {name}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
