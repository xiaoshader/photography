
import React, { useState, useRef, useEffect } from 'react';

interface Props {
  original: string;
  improved: string;
  mode: 'slider' | 'side-by-side' | 'toggle';
  labels: { before: string; after: string };
  quality: 'low' | 'medium' | 'high';
  onQualityChange: (q: 'low' | 'medium' | 'high') => void;
}

const ComparisonViewer: React.FC<Props> = ({ original, improved, mode, labels, quality, onQualityChange }) => {
  const [sliderPos, setSliderPos] = useState(50);
  const [showImproved, setShowImproved] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let interval: number;
    if (isAutoPlaying) {
      interval = window.setInterval(() => {
        if (mode === 'slider') {
          setSliderPos(prev => (prev >= 100 ? 0 : prev + 1));
        } else {
          setShowImproved(prev => !prev);
        }
      }, mode === 'slider' ? 30 : 1500);
    }
    return () => clearInterval(interval);
  }, [isAutoPlaying, mode]);

  const handleMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (mode !== 'slider' || !containerRef.current || isAutoPlaying) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const pos = ((x - rect.left) / rect.width) * 100;
    setSliderPos(Math.max(0, Math.min(100, pos)));
  };

  const downloadImage = () => {
    const qualityValues = { low: 0.7, medium: 0.9, high: 1.0 };
    const img = new Image();
    img.src = improved;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        const dataUrl = canvas.toDataURL('image/jpeg', qualityValues[quality]);
        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = `LensCraft-${quality}.jpg`;
        link.click();
      }
    };
  };

  const toggleZoom = () => setZoom(prev => prev === 1 ? 2.5 : 1);

  const commonImgClass = `w-full h-full object-contain transition-transform duration-300 pointer-events-none`;
  const zoomStyle = { transform: `scale(${zoom})`, transformOrigin: 'center' };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-800/40 p-3 rounded-2xl border border-slate-700">
        <div className="flex gap-2 items-center">
          <button 
            onClick={() => setIsAutoPlaying(!isAutoPlaying)}
            className={`p-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${isAutoPlaying ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20' : 'bg-slate-700 text-slate-300 hover:text-white'}`}
          >
            <i className={`fa-solid ${isAutoPlaying ? 'fa-pause' : 'fa-play'}`}></i>
            {isAutoPlaying ? 'Auto Stop' : 'Auto Compare'}
          </button>
          <button 
            onClick={toggleZoom}
            className="bg-slate-700 p-2 px-3 rounded-lg text-slate-300 hover:text-white transition-all text-xs flex items-center gap-2"
          >
            <i className={`fa-solid ${zoom > 1 ? 'fa-magnifying-glass-minus' : 'fa-magnifying-glass-plus'}`}></i>
            {zoom > 1 ? 'Reset' : 'Zoom'}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex bg-slate-900/50 p-1 rounded-lg border border-slate-700">
            {(['low', 'medium', 'high'] as const).map(q => (
              <button 
                key={q}
                onClick={() => onQualityChange(q)}
                className={`px-3 py-1 rounded text-[10px] font-bold transition-all ${quality === q ? 'bg-slate-600 text-white' : 'text-slate-500 hover:text-slate-300'}`}
              >
                {q.toUpperCase()}
              </button>
            ))}
          </div>
          <button 
            onClick={downloadImage}
            className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg text-white transition-all text-xs font-bold flex items-center gap-2"
          >
            <i className="fa-solid fa-download"></i>
            Save Image
          </button>
        </div>
      </div>

      <div 
        ref={containerRef}
        className="relative w-full aspect-[4/3] rounded-3xl overflow-hidden border border-slate-700 bg-slate-950 select-none shadow-2xl cursor-crosshair group"
        onMouseMove={handleMove}
        onTouchMove={handleMove}
      >
        <div className="w-full h-full" style={zoomStyle}>
          {mode === 'side-by-side' ? (
            <div className="grid grid-cols-2 h-full gap-0.5 bg-slate-800">
               <div className="relative overflow-hidden bg-slate-950 h-full">
                 <span className="absolute top-4 left-4 z-10 bg-black/60 backdrop-blur-sm px-2 py-1 rounded text-[8px] uppercase font-bold text-white border border-white/10">{labels.before}</span>
                 <img src={original} className={commonImgClass} />
               </div>
               <div className="relative overflow-hidden bg-slate-950 h-full">
                 <span className="absolute top-4 left-4 z-10 bg-blue-600/80 backdrop-blur-sm px-2 py-1 rounded text-[8px] uppercase font-bold text-white border border-white/10">{labels.after}</span>
                 <img src={improved} className={commonImgClass} />
               </div>
            </div>
          ) : mode === 'toggle' ? (
            <div className="relative w-full h-full" onClick={() => !isAutoPlaying && setShowImproved(!showImproved)}>
               <img src={showImproved ? improved : original} className={commonImgClass} />
               <div className="absolute top-4 left-4 flex gap-2">
                 <span className={`px-2 py-1 rounded text-[8px] uppercase font-bold border transition-all ${!showImproved ? 'bg-white text-black border-white' : 'bg-black/60 text-white border-white/20'}`}>{labels.before}</span>
                 <span className={`px-2 py-1 rounded text-[8px] uppercase font-bold border transition-all ${showImproved ? 'bg-blue-600 text-white border-blue-500' : 'bg-black/60 text-white border-white/20'}`}>{labels.after}</span>
               </div>
               {!isAutoPlaying && <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/10 pointer-events-none"><i className="fa-solid fa-sync text-2xl text-white drop-shadow-lg"></i></div>}
            </div>
          ) : (
            <>
              <img src={improved} className={`absolute inset-0 ${commonImgClass}`} />
              <div 
                className="absolute inset-0 overflow-hidden"
                style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
              >
                <img src={original} className={`absolute inset-0 ${commonImgClass}`} />
              </div>
              <div 
                className="absolute top-0 bottom-0 w-0.5 bg-white shadow-xl z-20 pointer-events-none"
                style={{ left: `${sliderPos}%` }}
              >
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-lg border-2 border-slate-200">
                   <i className="fa-solid fa-arrows-left-right text-slate-800 text-[10px]"></i>
                </div>
              </div>
              <div className="absolute bottom-4 left-4 z-30 pointer-events-none flex gap-2">
                <span className="bg-black/60 backdrop-blur-sm px-2 py-0.5 rounded text-[8px] uppercase font-bold text-white border border-white/10">{labels.before}</span>
                <span className="bg-blue-600/60 backdrop-blur-sm px-2 py-0.5 rounded text-[8px] uppercase font-bold text-white border border-blue-500/20">{labels.after}</span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ComparisonViewer;
