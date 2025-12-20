
import React, { useRef, useState, useCallback } from 'react';

interface Props {
  onPhotoSelect: (base64: string) => void;
  onStyleSelect: (base64: string | null) => void;
  styleReference: string | null;
  labels: {
    mainTitle: string;
    mainDesc: string;
    styleTitle: string;
    styleDesc: string;
    uploadBtn: string;
    cameraBtn: string;
    removeStyle: string;
    analyzeBtn: string;
  };
}

const PhotoUploader: React.FC<Props> = ({ onPhotoSelect, onStyleSelect, styleReference, labels }) => {
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [activeUploadType, setActiveUploadType] = useState<'main' | 'style'>('main');
  const [mainPhoto, setMainPhoto] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const startCamera = async (type: 'main' | 'style') => {
    setActiveUploadType(type);
    setError(null);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("Camera API not supported in this browser.");
      }
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } } 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsCameraActive(true);
      }
    } catch (err: any) {
      console.error("Camera access failed:", err);
      setError(err.name === 'NotAllowedError' ? "Permission denied. Please check camera settings." : "Could not start camera.");
    }
  };

  const stopCamera = useCallback(() => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
      setIsCameraActive(false);
    }
  }, []);

  const capturePhoto = () => {
    if (videoRef.current) {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = videoRef.current.videoWidth;
        canvas.height = videoRef.current.videoHeight;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(videoRef.current, 0, 0);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
          
          if (activeUploadType === 'main') {
            setMainPhoto(dataUrl);
          } else {
            onStyleSelect(dataUrl);
          }
          stopCamera();
        }
      } catch (e) {
        console.error("Capture failed:", e);
        setError("Failed to capture image.");
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        if (activeUploadType === 'main') {
          setMainPhoto(base64);
        } else {
          onStyleSelect(base64);
        }
      };
      reader.onerror = () => setError("Failed to read file.");
      reader.readAsDataURL(file);
    }
    // Reset input so same file can be selected again
    e.target.value = '';
  };

  const triggerUpload = (type: 'main' | 'style') => {
    setActiveUploadType(type);
    fileInputRef.current?.click();
  };

  return (
    <div className="w-full max-w-5xl mx-auto space-y-8">
      {isCameraActive ? (
        <div className="glass-panel p-4 rounded-3xl overflow-hidden animate-in fade-in duration-300">
          <div className="relative rounded-2xl overflow-hidden bg-black aspect-video flex items-center justify-center">
            <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
            <div className="absolute bottom-8 left-0 right-0 flex justify-center">
              <button 
                onClick={capturePhoto}
                className="w-20 h-20 bg-white border-[6px] border-slate-300/50 rounded-full flex items-center justify-center shadow-2xl active:scale-90 transition-all hover:border-white"
              >
                <div className="w-14 h-14 bg-white rounded-full border-2 border-slate-200" />
              </button>
            </div>
          </div>
          <button onClick={stopCamera} className="w-full mt-6 py-3 text-slate-400 hover:text-white transition-colors font-bold text-sm">取消拍摄</button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-8">
          {/* Main Photo Upload */}
          <div className={`p-10 rounded-[2.5rem] border-2 transition-all duration-300 ${mainPhoto ? 'border-blue-600 bg-blue-600/5 shadow-[0_0_30px_rgba(37,99,235,0.1)]' : 'border-dashed border-slate-800 glass-panel hover:border-slate-700'}`}>
            <div className="text-center">
              <div className="mb-6">
                {mainPhoto ? (
                  <div className="relative inline-block group">
                    <img src={mainPhoto} className="w-40 h-40 object-cover rounded-3xl border-4 border-blue-600/20 shadow-2xl transition-transform group-hover:scale-105" alt="Main" />
                    <button onClick={(e) => { e.stopPropagation(); setMainPhoto(null); }} className="absolute -top-3 -right-3 bg-red-600 text-white w-8 h-8 rounded-full flex items-center justify-center shadow-lg hover:bg-red-500 transition-colors"><i className="fa-solid fa-xmark"></i></button>
                  </div>
                ) : (
                  <div className="w-20 h-20 bg-blue-500/10 rounded-full flex items-center justify-center mx-auto mb-4 border border-blue-500/20">
                    <i className="fa-solid fa-camera-retro text-4xl text-blue-400"></i>
                  </div>
                )}
              </div>
              <h2 className="text-2xl font-black mb-2 tracking-tight">{labels.mainTitle}</h2>
              <p className="text-slate-500 text-sm mb-8 leading-relaxed max-w-[250px] mx-auto">{labels.mainDesc}</p>
              
              <div className="flex flex-col gap-4">
                <button onClick={() => triggerUpload('main')} className="w-full bg-blue-600 hover:bg-blue-500 text-white px-8 py-4 rounded-2xl font-black transition-all flex items-center justify-center gap-3 shadow-lg shadow-blue-500/20">
                  <i className="fa-solid fa-cloud-arrow-up"></i> {labels.uploadBtn}
                </button>
                <button onClick={() => startCamera('main')} className="w-full bg-slate-800/80 hover:bg-slate-700 text-white px-8 py-4 rounded-2xl font-black transition-all flex items-center justify-center gap-3 border border-white/5">
                  <i className="fa-solid fa-camera"></i> {labels.cameraBtn}
                </button>
              </div>
            </div>
          </div>

          {/* Style Reference Upload */}
          <div className={`p-10 rounded-[2.5rem] border-2 transition-all duration-300 ${styleReference ? 'border-indigo-600 bg-indigo-600/5 shadow-[0_0_30px_rgba(79,70,229,0.1)]' : 'border-dashed border-slate-800 glass-panel hover:border-slate-700'}`}>
            <div className="text-center">
              <div className="mb-6">
                {styleReference ? (
                  <div className="relative inline-block group">
                    <img src={styleReference} className="w-40 h-40 object-cover rounded-3xl border-4 border-indigo-600/20 shadow-2xl transition-transform group-hover:scale-105" alt="Style" />
                    <button onClick={(e) => { e.stopPropagation(); onStyleSelect(null); }} className="absolute -top-3 -right-3 bg-red-600 text-white w-8 h-8 rounded-full flex items-center justify-center shadow-lg hover:bg-red-500 transition-colors"><i className="fa-solid fa-xmark"></i></button>
                  </div>
                ) : (
                  <div className="w-20 h-20 bg-indigo-500/10 rounded-full flex items-center justify-center mx-auto mb-4 border border-indigo-500/20">
                    <i className="fa-solid fa-wand-sparkles text-4xl text-indigo-400"></i>
                  </div>
                )}
              </div>
              <h2 className="text-2xl font-black mb-2 tracking-tight">{labels.styleTitle}</h2>
              <p className="text-slate-500 text-sm mb-8 leading-relaxed max-w-[250px] mx-auto">{labels.styleDesc}</p>
              
              <div className="flex flex-col gap-4">
                <button onClick={() => triggerUpload('style')} className="w-full bg-slate-800/80 hover:bg-slate-700 text-white px-8 py-4 rounded-2xl font-black transition-all flex items-center justify-center gap-3 border border-white/5">
                   <i className="fa-solid fa-images"></i> {labels.uploadBtn}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-2xl text-center text-red-400 text-sm font-bold animate-in fade-in slide-in-from-top-2">
          <i className="fa-solid fa-circle-exclamation mr-2"></i> {error}
        </div>
      )}

      {mainPhoto && !isCameraActive && (
        <div className="flex justify-center pt-8 animate-in fade-in slide-in-from-top-6 duration-700">
          <button 
            onClick={() => onPhotoSelect(mainPhoto)}
            className="group relative inline-flex items-center justify-center px-16 py-6 font-black text-white transition-all duration-300 bg-blue-600 rounded-3xl focus:outline-none shadow-[0_20px_40px_rgba(37,99,235,0.4)] hover:shadow-[0_25px_50px_rgba(37,99,235,0.5)] hover:scale-105 active:scale-95 text-lg"
          >
            <i className="fa-solid fa-sparkles mr-4 animate-pulse"></i>
            {labels.analyzeBtn}
          </button>
        </div>
      )}

      <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />
    </div>
  );
};

export default PhotoUploader;
