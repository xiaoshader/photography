
import React, { useState, useEffect } from 'react';
import { AppState, AppLanguage, HistoryItem } from './types';
import PhotoUploader from './components/PhotoUploader';
import AnalysisDisplay from './components/AnalysisDisplay';
import ComparisonViewer from './components/ComparisonViewer';
import { analyzePhoto, generateImprovedPhoto } from './services/geminiService';

const App: React.FC = () => {
  const [state, setState] = useState<AppState>({
    originalImage: null,
    styleReferenceImage: null,
    styleStrength: 50,
    analyzedData: null,
    improvedImage: null,
    editHistory: [],
    historyIndex: -1,
    isLoading: false,
    isRefining: false,
    error: null,
    currentStep: 'upload',
    language: 'zh',
    comparisonMode: 'slider',
    refinementFeedback: '',
    downloadQuality: 'medium',
    persistentHistory: []
  });

  // Load history from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('lenscraft_history');
    if (saved) {
      try {
        setState(prev => ({ ...prev, persistentHistory: JSON.parse(saved) }));
      } catch (e) {
        console.error("Failed to parse history");
      }
    }
  }, []);

  // Save history to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('lenscraft_history', JSON.stringify(state.persistentHistory));
  }, [state.persistentHistory]);

  const translations = {
    en: {
      title: 'LENSCRAFT AI',
      subtitle: 'Elevate Your Eye',
      desc: 'Professional photography feedback and strict fidelity AI editing.',
      startOver: 'Reset',
      reUpload: 'Upload New',
      analyzing: 'Analyzing...',
      original: 'Before',
      enhanced: 'After',
      refining: 'Refining Edit...',
      feedbackLabel: 'Have your own ideas? Tell us what to tweak:',
      feedbackPlaceholder: 'e.g., "Make the shadows cooler" or "Brighten the background"',
      refineBtn: 'Apply My Feedback',
      dataNotice: 'User feedback helps refine our professional aesthetic system.',
      undo: 'Undo',
      redo: 'Redo',
      styleStrengthLabel: 'Style Intensity',
      proTip: 'The best camera is the one that is with you.',
      historyTitle: 'My Archive',
      historyEmpty: 'Your photography journey starts here.',
      saveToArchive: 'Save to Archive',
      viewHistory: 'Archives',
      uploader: {
        mainTitle: 'Upload Photo',
        mainDesc: 'Analyze and improve your shot.',
        styleTitle: 'Style Guide (Optional)',
        styleDesc: 'Mimic this mood.',
        uploadBtn: 'Choose',
        cameraBtn: 'Capture',
        removeStyle: 'Remove',
        analyzeBtn: 'Analyze & Edit'
      }
    },
    zh: {
      title: '镜头大师 AI',
      subtitle: '升华你的视觉',
      desc: '专业的构图反馈与基于原图的高保真 AI 优化。',
      startOver: '全部重置',
      reUpload: '重新上传',
      analyzing: '分析中...',
      original: '修改前',
      enhanced: '修改后',
      refining: '正在按建议调整...',
      feedbackLabel: '想要更进一步？告诉我你的微调意见：',
      feedbackPlaceholder: '例如：“让阴影色调再冷一点” 或 “调亮背景”',
      refineBtn: '提交我的意见',
      dataNotice: '您的反馈将帮助我们不断完善专业的审美评价体系。',
      undo: '撤销',
      redo: '重现',
      styleStrengthLabel: '风格参考强度',
      proTip: '最好的相机就是你手头的那台。',
      historyTitle: '摄影档案',
      historyEmpty: '在这里开启你的摄影修行之旅。',
      saveToArchive: '存入档案',
      viewHistory: '我的档案',
      uploader: {
        mainTitle: '上传原图',
        mainDesc: '需要分析并改进的照片',
        styleTitle: '风格参考 (可选)',
        styleDesc: '你想要模仿的色调参考图',
        uploadBtn: '选择文件',
        cameraBtn: '拍摄照片',
        removeStyle: '移除',
        analyzeBtn: '开始分析与优化'
      }
    }
  };

  const t = translations[state.language];

  const pushToHistory = (newImage: string) => {
    setState(prev => {
      const newHistory = prev.editHistory.slice(0, prev.historyIndex + 1);
      newHistory.push(newImage);
      return {
        ...prev,
        improvedImage: newImage,
        editHistory: newHistory,
        historyIndex: newHistory.length - 1
      };
    });
  };

  const saveToPersistentHistory = () => {
    if (!state.originalImage || !state.improvedImage || !state.analyzedData) return;
    
    const newItem: HistoryItem = {
      id: Date.now().toString(),
      timestamp: Date.now(),
      original: state.originalImage,
      improved: state.improvedImage,
      analysis: state.analyzedData
    };

    setState(prev => ({
      ...prev,
      persistentHistory: [newItem, ...prev.persistentHistory]
    }));
    alert(state.language === 'zh' ? '已成功存入档案！' : 'Saved to archive!');
  };

  // Fix: Added handleUndo to navigate back in edit history
  const handleUndo = () => {
    setState(prev => {
      if (prev.historyIndex > 0) {
        const nextIndex = prev.historyIndex - 1;
        return {
          ...prev,
          historyIndex: nextIndex,
          improvedImage: prev.editHistory[nextIndex]
        };
      }
      return prev;
    });
  };

  // Fix: Added handleRedo to navigate forward in edit history
  const handleRedo = () => {
    setState(prev => {
      if (prev.historyIndex < prev.editHistory.length - 1) {
        const nextIndex = prev.historyIndex + 1;
        return {
          ...prev,
          historyIndex: nextIndex,
          improvedImage: prev.editHistory[nextIndex]
        };
      }
      return prev;
    });
  };

  const loadFromHistory = (item: HistoryItem) => {
    setState(prev => ({
      ...prev,
      originalImage: item.original,
      improvedImage: item.improved,
      analyzedData: item.analysis,
      currentStep: 'result',
      editHistory: [item.improved],
      historyIndex: 0
    }));
  };

  const deleteHistoryItem = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setState(prev => ({
      ...prev,
      persistentHistory: prev.persistentHistory.filter(i => i.id !== id)
    }));
  };

  const handlePhotoSelect = async (base64: string) => {
    setState(prev => ({ ...prev, originalImage: base64, isLoading: true, currentStep: 'analyzing', error: null }));
    try {
      const analysis = await analyzePhoto(base64, state.language);
      setState(prev => ({ ...prev, analyzedData: analysis }));
      const improved = await generateImprovedPhoto(base64, analysis.improvementPrompt, state.styleReferenceImage, state.styleStrength);
      setState(prev => ({ ...prev, currentStep: 'result', isLoading: false }));
      pushToHistory(improved);
    } catch (err: any) {
      setState(prev => ({ ...prev, isLoading: false, error: "Analysis failed.", currentStep: 'upload' }));
    }
  };

  const handleRefine = async () => {
    if (!state.refinementFeedback.trim() || !state.improvedImage) return;
    setState(prev => ({ ...prev, isRefining: true, error: null }));
    try {
      const refined = await generateImprovedPhoto(
        state.improvedImage!, 
        state.refinementFeedback, 
        null, 
        state.styleStrength,
        true
      );
      setState(prev => ({ ...prev, isRefining: false, refinementFeedback: '' }));
      pushToHistory(refined);
    } catch (err) {
      setState(prev => ({ ...prev, isRefining: false, error: "Refinement failed." }));
    }
  };

  return (
    <div className="min-h-screen pb-20">
      <nav className="p-4 border-b border-slate-800 glass-panel sticky top-0 z-50">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setState(p => ({...p, currentStep: 'upload'}))}>
            <div className="bg-blue-600 p-1.5 rounded-lg shadow-lg shadow-blue-500/20"><i className="fa-solid fa-camera-retro text-white"></i></div>
            <h1 className="text-lg font-black tracking-tighter hidden md:block">{t.title}</h1>
          </div>
          <div className="flex gap-3">
            <button 
              onClick={() => setState(p => ({...p, currentStep: 'history'}))}
              className={`text-xs font-bold px-4 py-2 rounded-lg transition-all flex items-center gap-2 ${state.currentStep === 'history' ? 'bg-indigo-600 text-white' : 'text-slate-400 bg-slate-800 border border-slate-700'}`}
            >
              <i className="fa-solid fa-box-archive"></i>
              {t.viewHistory}
            </button>
            <button onClick={() => setState(p => ({...p, language: p.language === 'en' ? 'zh' : 'en'}))} className="text-xs font-bold text-slate-400 bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700">
              {state.language === 'en' ? '中文' : 'EN'}
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto p-4 mt-4">
        {state.currentStep === 'upload' && (
          <div className="py-8 animate-in fade-in duration-500">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-black mb-2 bg-gradient-to-r from-blue-400 to-indigo-500 bg-clip-text text-transparent">{t.subtitle}</h2>
              <p className="text-slate-400 text-sm max-w-xl mx-auto">{t.desc}</p>
            </div>
            
            {state.styleReferenceImage && (
              <div className="max-w-md mx-auto mb-8 bg-indigo-900/10 p-4 rounded-2xl border border-indigo-500/20 shadow-inner">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">{t.styleStrengthLabel}</span>
                  <span className="text-xs font-bold text-indigo-300">{state.styleStrength}%</span>
                </div>
                <input 
                  type="range" 
                  min="0" max="100" 
                  value={state.styleStrength}
                  onChange={(e) => setState(p => ({...p, styleStrength: parseInt(e.target.value)}))}
                  className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-500" 
                />
              </div>
            )}

            <PhotoUploader 
              onPhotoSelect={handlePhotoSelect} 
              onStyleSelect={(b) => setState(p => ({...p, styleReferenceImage: b}))}
              styleReference={state.styleReferenceImage}
              labels={t.uploader}
            />
          </div>
        )}

        {state.currentStep === 'history' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-8">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-black">{t.historyTitle}</h2>
              <button onClick={() => setState(p => ({...p, currentStep: 'upload'}))} className="text-xs text-blue-400 font-bold hover:underline">
                + {state.language === 'zh' ? '上传新作品' : 'Upload New'}
              </button>
            </div>
            
            {state.persistentHistory.length === 0 ? (
              <div className="py-20 text-center glass-panel rounded-3xl border-dashed">
                <i className="fa-solid fa-folder-open text-4xl text-slate-700 mb-4"></i>
                <p className="text-slate-500 italic">{t.historyEmpty}</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {state.persistentHistory.map(item => (
                  <div 
                    key={item.id} 
                    onClick={() => loadFromHistory(item)}
                    className="group glass-panel rounded-2xl overflow-hidden border border-slate-700 hover:border-blue-500 transition-all cursor-pointer relative shadow-lg"
                  >
                    <div className="aspect-[4/3] relative">
                      <img src={item.improved} className="w-full h-full object-cover transition-transform group-hover:scale-105 duration-700" alt="Result" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-4 flex flex-col justify-end">
                        <p className="text-white font-bold text-sm">Score: {item.analysis.overallScore}</p>
                        <p className="text-slate-300 text-[10px]">{new Date(item.timestamp).toLocaleDateString()}</p>
                      </div>
                      <button 
                        onClick={(e) => deleteHistoryItem(item.id, e)}
                        className="absolute top-2 right-2 w-8 h-8 bg-black/40 backdrop-blur rounded-full flex items-center justify-center text-red-400 hover:bg-red-500 hover:text-white transition-all opacity-0 group-hover:opacity-100"
                      >
                        <i className="fa-solid fa-trash-can text-xs"></i>
                      </button>
                    </div>
                    <div className="p-3 bg-slate-800/80">
                      <p className="text-xs text-slate-400 truncate font-medium">{item.analysis.improvementPrompt}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {state.currentStep === 'analyzing' && (
          <div className="flex flex-col items-center justify-center py-20 space-y-6">
            <div className="relative">
              <div className="w-16 h-16 border-4 border-blue-600/20 border-t-blue-600 rounded-full animate-spin"></div>
              <div className="absolute inset-0 flex items-center justify-center text-blue-400">
                <i className="fa-solid fa-wand-sparkles animate-pulse"></i>
              </div>
            </div>
            <div className="text-center animate-pulse">
              <h3 className="text-xl font-bold mb-1">{t.analyzing}</h3>
            </div>
          </div>
        )}

        {state.currentStep === 'result' && state.analyzedData && (
          <div className="animate-in fade-in slide-in-from-top-4 duration-500 space-y-10">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div className="flex gap-2">
                <button onClick={() => setState(p => ({...p, currentStep: 'upload'}))} className="text-xs font-bold text-slate-400 flex items-center gap-2 bg-slate-800/50 px-3 py-2 rounded-xl border border-slate-700">
                  <i className="fa-solid fa-arrow-left"></i> {t.reUpload}
                </button>
                <button 
                  onClick={saveToPersistentHistory}
                  className="text-xs font-bold text-indigo-400 flex items-center gap-2 bg-indigo-500/10 px-3 py-2 rounded-xl border border-indigo-500/20 hover:bg-indigo-500/20 transition-all"
                >
                  <i className="fa-solid fa-bookmark"></i> {t.saveToArchive}
                </button>
                <div className="flex bg-slate-800/50 p-1 rounded-xl border border-slate-700">
                  <button 
                    disabled={state.historyIndex <= 0}
                    onClick={handleUndo}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold text-slate-400 hover:text-white disabled:opacity-30 transition-all"
                  >
                    <i className="fa-solid fa-undo mr-1"></i> {t.undo}
                  </button>
                  <button 
                    disabled={state.historyIndex >= state.editHistory.length - 1}
                    onClick={handleRedo}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold text-slate-400 hover:text-white disabled:opacity-30 transition-all"
                  >
                    <i className="fa-solid fa-redo mr-1"></i> {t.redo}
                  </button>
                </div>
              </div>
              
              <div className="flex bg-slate-800/50 p-1 rounded-xl border border-slate-700">
                {(['slider', 'side-by-side', 'toggle'] as const).map(mode => (
                  <button 
                    key={mode} 
                    onClick={() => setState(prev => ({...prev, comparisonMode: mode}))}
                    className={`px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all ${state.comparisonMode === mode ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
                  >
                    {mode.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <ComparisonViewer 
              original={state.originalImage!} 
              improved={state.improvedImage || state.originalImage!} 
              mode={state.comparisonMode} 
              labels={{ before: t.original, after: t.enhanced }} 
              quality={state.downloadQuality}
              onQualityChange={(q) => setState(p => ({...p, downloadQuality: q}))}
            />

            {/* Iterative Feedback Section */}
            <div className="glass-panel p-6 rounded-3xl border-2 border-blue-500/20 relative overflow-hidden">
               <div className="absolute top-0 left-0 w-1.5 h-full bg-blue-600"></div>
               <h4 className="text-sm font-bold flex items-center gap-2 mb-4">
                 <i className="fa-solid fa-comments text-blue-400"></i>
                 {t.feedbackLabel}
               </h4>
               <textarea 
                  value={state.refinementFeedback}
                  onChange={(e) => setState(p => ({...p, refinementFeedback: e.target.value}))}
                  placeholder={t.feedbackPlaceholder}
                  className="w-full bg-slate-900/50 border border-slate-700 rounded-xl p-4 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all min-h-[100px] text-slate-200"
               />
               <div className="flex flex-col md:flex-row items-center justify-between gap-4 mt-4">
                 <p className="text-[10px] text-slate-500 italic max-w-sm">{t.dataNotice}</p>
                 <button 
                    onClick={handleRefine}
                    disabled={!state.refinementFeedback.trim() || state.isRefining}
                    className="w-full md:w-fit bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold py-3 px-8 rounded-xl text-sm transition-all flex items-center justify-center gap-2 shadow-lg hover:shadow-blue-500/20 active:scale-95"
                 >
                   {state.isRefining ? <i className="fa-solid fa-circle-notch animate-spin"></i> : <i className="fa-solid fa-wand-magic-sparkles"></i>}
                   {state.isRefining ? t.refining : t.refineBtn}
                 </button>
               </div>
            </div>

            <AnalysisDisplay analysis={state.analyzedData} lang={state.language} />
          </div>
        )}

        {state.error && (
          <div className="mt-8 p-4 bg-red-900/30 border border-red-800 text-red-400 rounded-xl text-center">
            <i className="fa-solid fa-triangle-exclamation mr-2"></i>{state.error}
          </div>
        )}
      </main>
      
      <footer className="mt-20 border-t border-slate-800 pt-8 pb-12 opacity-50 text-center space-y-2">
        <p className="text-[10px] tracking-widest font-bold uppercase">{t.title} System v3.0</p>
        <p className="text-xs italic">"{t.proTip}"</p>
      </footer>
    </div>
  );
};

export default App;
