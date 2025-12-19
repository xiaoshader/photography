
import React, { useRef, useState } from 'react';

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
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const startCamera = async (type: 'main' | 'style') => {
    setActiveUploadType(type);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsCameraActive(true);
      }
    } catch (err) {
      alert("Could not access camera. Please check permissions.");
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      setIsCameraActive(false);
    }
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(videoRef.current, 0, 0);
      const dataUrl = canvas.toDataURL('image/jpeg');
      
      if (activeUploadType === 'main') {
        setMainPhoto(dataUrl);
      } else {
        onStyleSelect(dataUrl);
      }
      stopCamera();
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
      reader.readAsDataURL(file);
    }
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
            <div className="absolute bottom-6 left-0 right-0 flex justify-center gap-6">
              <button 
                onClick={capturePhoto}
                className="w-16 h-16 bg-white border-4 border-slate-300 rounded-full flex items-center justify-center shadow-2xl active:scale-90 transition-transform"
              />
            </div>
          </div>
          <button onClick={stopCamera} className="w-full mt-4 py-2 text-slate-400 hover:text-white transition-colors font-medium">Cancel</button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-8">
          {/* Main Photo Upload */}
          <div className={`p-8 rounded-3xl border-2 transition-all ${mainPhoto ? 'border-blue-600 bg-blue-600/5' : 'border-dashed border-slate-700 glass-panel'}`}>
            <div className="text-center">
              <div className="mb-4">
                {mainPhoto ? (
                  <div className="relative inline-block">
                    <img src={mainPhoto} className="w-32 h-32 object-cover rounded-2xl border-2 border-blue-500 shadow-lg" alt="Main" />
                    <button onClick={() => setMainPhoto(null)} className="absolute -top-2 -right-2 bg-red-600 text-white w-6 h-6 rounded-full flex items-center justify-center shadow-lg"><i className="fa-solid fa-xmark text-xs"></i></button>
                  </div>
                ) : (
                  <i className="fa-solid fa-camera-retro text-5xl text-blue-400 opacity-80"></i>
                )}
              </div>
              <h2 className="text-xl font-bold mb-1">{labels.mainTitle}</h2>
              <p className="text-slate-400 text-sm mb-6">{labels.mainDesc}</p>
              
              <div className="flex flex-col gap-3">
                <button onClick={() => triggerUpload('main')} className="w-full bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-xl font-bold transition-all flex items-center justify-center gap-2">
                  <i className="fa-solid fa-upload"></i> {labels.uploadBtn}
                </button>
                <button onClick={() => startCamera('main')} className="w-full bg-slate-800 hover:bg-slate-700 text-white px-6 py-2.5 rounded-xl font-bold transition-all flex items-center justify-center gap-2">
                  <i className="fa-solid fa-camera"></i> {labels.cameraBtn}
                </button>
              </div>
            </div>
          </div>

          {/* Style Reference Upload */}
          <div className={`p-8 rounded-3xl border-2 transition-all ${styleReference ? 'border-indigo-600 bg-indigo-600/5' : 'border-dashed border-slate-700 glass-panel'}`}>
            <div className="text-center">
              <div className="mb-4">
                {styleReference ? (
                  <div className="relative inline-block">
                    <img src={styleReference} className="w-32 h-32 object-cover rounded-2xl border-2 border-indigo-500 shadow-lg" alt="Style" />
                    <button onClick={() => onStyleSelect(null)} className="absolute -top-2 -right-2 bg-red-600 text-white w-6 h-6 rounded-full flex items-center justify-center shadow-lg"><i className="fa-solid fa-xmark text-xs"></i></button>
                  </div>
                ) : (
                  <i className="fa-solid fa-wand-magic-sparkles text-5xl text-indigo-400 opacity-80"></i>
                )}
              </div>
              <h2 className="text-xl font-bold mb-1">{labels.styleTitle}</h2>
              <p className="text-slate-400 text-sm mb-6">{labels.styleDesc}</p>
              
              <div className="flex flex-col gap-3">
                <button onClick={() => triggerUpload('style')} className="w-full bg-slate-800 border border-slate-700 hover:bg-slate-700 text-white px-6 py-2.5 rounded-xl font-bold transition-all flex items-center justify-center gap-2">
                   <i className="fa-solid fa-image"></i> {labels.uploadBtn}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {mainPhoto && !isCameraActive && (
        <div className="flex justify-center pt-4 animate-in fade-in slide-in-from-top-4 duration-500">
          <button 
            onClick={() => onPhotoSelect(mainPhoto)}
            className="group relative inline-flex items-center justify-center px-10 py-4 font-bold text-white transition-all duration-200 bg-blue-600 font-pj rounded-full focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-900 shadow-[0_0_20px_rgba(37,99,235,0.4)] hover:scale-105 active:scale-95"
          >
            <i className="fa-solid fa-sparkles mr-3"></i>
            {labels.analyzeBtn}
          </button>
        </div>
      )}

      <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />
    </div>
  );
};

export default PhotoUploader;
