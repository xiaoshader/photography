
import React, { useState, useEffect, useCallback } from 'react';
import { AppState, AppLanguage, HistoryItem, PhotoAnalysis } from './types';
import PhotoUploader from './components/PhotoUploader';
import AnalysisDisplay from './components/AnalysisDisplay';
import ComparisonViewer from './components/ComparisonViewer';
import { analyzePhoto, generateImprovedPhoto } from './services/geminiService';

const HISTORY_KEY = 'lenscraft_v2_storage';
const HISTORY_LIMIT = 20;

const App: React.FC = () => {
  const [hasKey, setHasKey] = useState<boolean | null>(null);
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
    persistentHistory: [],
    useProAI: false,
    isCreativeMode: false
  });

  const safeCheckKey = useCallback(async () => {
    try {
      if (window.aistudio && typeof window.aistudio.hasSelectedApiKey === 'function') {
        const isSelected = await window.aistudio.hasSelectedApiKey();
        setHasKey(isSelected);
        return isSelected;
      }
      setHasKey(false);
      return false;
    } catch (e) {
      setHasKey(false);
      return false;
    }
  }, []);

  const safeOpenKeySelector = useCallback(async () => {
    try {
      if (window.aistudio && typeof window.aistudio.openSelectKey === 'function') {
        await window.aistudio.openSelectKey();
        setHasKey(true);
        return true;
      }
      return false;
    } catch (e) {
      return false;
    }
  }, []);

  useEffect(() => {
    safeCheckKey();
    try {
      const saved = localStorage.getItem(HISTORY_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setState(prev => ({ ...prev, persistentHistory: parsed }));
        }
      }
    } catch (e) {}
  }, [safeCheckKey]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(state.persistentHistory));
    } catch (e) {}
  }, [state.persistentHistory]);

  const handlePhotoSelect = async (base64: string) => {
    if (!base64) return;
    
    if (state.useProAI && !hasKey) {
      const success = await safeOpenKeySelector();
      if (!success) {
        setState(p => ({ ...p, error: state.language === 'zh' ? "专业模式需要连接付费项目密钥。" : "Pro mode requires a connected paid project key." }));
        return;
      }
    }

    setState(prev => ({ 
      ...prev, 
      originalImage: base64, 
      isLoading: true, 
      currentStep: 'analyzing', 
      error: null 
    }));
    
    try {
      const analysis = await analyzePhoto(base64, state.language, state.useProAI);
      
      const improved = await generateImprovedPhoto(
        base64, 
        analysis.improvementPrompt, 
        state.isCreativeMode,
        state.styleReferenceImage, 
        state.styleStrength
      );
      
      setState(prev => ({
        ...prev,
        analyzedData: analysis,
        improvedImage: improved,
        editHistory: [improved],
        historyIndex: 0,
        currentStep: 'result',
        isLoading: false,
      }));

      const newItem: HistoryItem = { 
        id: Date.now().toString(), 
        timestamp: Date.now(), 
        original: base64, 
        improved, 
        analysis 
      };
      setState(prev => ({ 
        ...prev, 
        persistentHistory: [newItem, ...prev.persistentHistory.slice(0, HISTORY_LIMIT - 1)] 
      }));

    } catch (err: any) {
      let errorMsg = state.language === 'zh' ? "处理失败。请重试或检查图片格式。" : "Processing failed. Please retry or check image format.";
      if (err.message?.includes("API_KEY_OR_PROJECT_NOT_FOUND")) {
        setHasKey(false);
        errorMsg = state.language === 'zh' ? "API 密钥失效。请重新连接。" : "API key invalid. Please reconnect.";
      } else if (err.message) {
        errorMsg = `${err.message}`;
      }
      setState(prev => ({ ...prev, isLoading: false, currentStep: 'upload', error: errorMsg }));
    }
  };

  const handleApplyRefinement = async () => {
    if (!state.refinementFeedback.trim() || !state.improvedImage) return;
    
    setState(p => ({ ...p, isRefining: true, error: null }));
    try {
      const refined = await generateImprovedPhoto(
        state.improvedImage, 
        state.refinementFeedback, 
        state.isCreativeMode,
        null, 
        state.styleStrength
      );
      
      setState(p => ({
        ...p,
        improvedImage: refined,
        editHistory: [...p.editHistory, refined],
        historyIndex: p.historyIndex + 1,
        isRefining: false,
        refinementFeedback: ''
      }));
    } catch (e: any) {
      setState(p => ({ ...p, isRefining: false, error: e.message || "Refinement failed." }));
    }
  };

  const translations = {
    en: {
      title: 'LensCraft Pro',
      tagline: 'AI Photography Mentor',
      engineStandard: 'Standard Engine',
      enginePro: 'Pro Vision (Paid)',
      modeRealistic: 'Realistic Edit',
      modeCreative: 'Creative Remaster',
      modeDescRealistic: 'Technical adjustment of color and exposure only.',
      modeDescCreative: 'AI can reimagine elements and add artistic flair.',
      analyzing: 'Decoding Aesthetics...',
      errorTitle: 'System Alert',
      back: 'Back',
      history: 'Archives',
      refine: 'Fine-tune',
      apply: 'Apply Edit'
    },
    zh: {
      title: '镜头大师 Pro',
      tagline: 'AI 摄影审美进阶导师',
      engineStandard: '基础引擎',
      enginePro: '专业视觉引擎 (需付费)',
      modeRealistic: '写实调优',
      modeCreative: '创意重塑',
      modeDescRealistic: '仅调整色彩、曝光与画质，保持原图结构。',
      modeDescCreative: '允许 AI 进行艺术想象与大幅度画面改造。',
      analyzing: '正在解析美学规律...',
      errorTitle: '系统提示',
      back: '返回',
      history: '档案库',
      refine: '精细调优',
      apply: '执行修改'
    }
  };

  const t = translations[state.language];

  return (
    <div className="min-h-screen pb-20 selection:bg-blue-500/30">
      <nav className="p-4 border-b border-white/5 glass-panel sticky top-0 z-50">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setState(p => ({...p, currentStep: 'upload', error: null}))}>
            <div className="bg-gradient-to-br from-blue-600 to-indigo-700 p-2 rounded-xl shadow-lg">
              <i className="fa-solid fa-camera-retro text-white"></i>
            </div>
            <h1 className="text-xl font-black hidden md:block tracking-tight">{t.title}</h1>
          </div>
          <div className="flex gap-4">
             <button 
              onClick={() => setState(p => ({...p, currentStep: 'history', error: null}))}
              className={`text-xs font-bold px-4 py-2 rounded-xl border transition-all ${state.currentStep === 'history' ? 'bg-white text-slate-900 border-white' : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10'}`}
            >
              {t.history}
            </button>
            <button 
              onClick={() => setState(p => ({...p, language: p.language === 'en' ? 'zh' : 'en'}))} 
              className="text-xs font-bold text-slate-500 hover:text-white"
            >
              {state.language === 'en' ? '中文' : 'EN'}
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto p-4 mt-8">
        {state.currentStep === 'upload' && (
          <div className="animate-in fade-in zoom-in-95 duration-500">
            <div className="text-center mb-12">
              <h2 className="text-4xl md:text-5xl font-black mb-4 bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-500 bg-clip-text text-transparent">
                {t.tagline}
              </h2>
              
              <div className="flex flex-col items-center gap-6 mt-8">
                {/* Engine Selector */}
                <div className="max-w-sm w-full flex p-1.5 bg-slate-900/50 rounded-2xl border border-white/5 shadow-2xl">
                  <button 
                    onClick={() => setState(p => ({...p, useProAI: false, error: null}))}
                    className={`flex-1 py-2.5 px-4 rounded-xl text-[10px] font-black tracking-widest uppercase transition-all ${!state.useProAI ? 'bg-slate-700 text-white shadow-lg border border-white/10' : 'text-slate-500'}`}
                  >
                    {t.engineStandard}
                  </button>
                  <button 
                    onClick={() => setState(p => ({...p, useProAI: true, error: null}))}
                    className={`flex-1 py-2.5 px-4 rounded-xl text-[10px] font-black tracking-widest uppercase transition-all ${state.useProAI ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500'}`}
                  >
                    {t.enginePro}
                  </button>
                </div>

                {/* Optimization Mode Selector */}
                <div className="max-w-md w-full glass-panel p-4 rounded-3xl border border-white/10 space-y-3">
                  <div className="flex p-1 bg-black/40 rounded-xl border border-white/5">
                    <button 
                      onClick={() => setState(p => ({...p, isCreativeMode: false}))}
                      className={`flex-1 py-3 px-4 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-all ${!state.isCreativeMode ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-slate-200'}`}
                    >
                      <i className="fa-solid fa-camera"></i>
                      {t.modeRealistic}
                    </button>
                    <button 
                      onClick={() => setState(p => ({...p, isCreativeMode: true}))}
                      className={`flex-1 py-3 px-4 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-all ${state.isCreativeMode ? 'bg-purple-600 text-white shadow-lg' : 'text-slate-400 hover:text-slate-200'}`}
                    >
                      <i className="fa-solid fa-wand-magic-sparkles"></i>
                      {t.modeCreative}
                    </button>
                  </div>
                  <p className="text-[10px] text-slate-500 text-center font-medium">
                    {state.isCreativeMode ? t.modeDescCreative : t.modeDescRealistic}
                  </p>
                </div>
              </div>
            </div>

            {state.error && (
              <div className="mb-10 p-6 bg-red-500/10 border border-red-500/20 rounded-3xl text-center">
                <i className="fa-solid fa-triangle-exclamation text-red-500 text-3xl mb-3"></i>
                <h3 className="font-bold text-red-400 mb-1">{t.errorTitle}</h3>
                <p className="text-sm text-red-300/80 mb-4">{state.error}</p>
              </div>
            )}

            <PhotoUploader 
              onPhotoSelect={handlePhotoSelect} 
              onStyleSelect={(b) => setState(p => ({...p, styleReferenceImage: b}))}
              styleReference={state.styleReferenceImage}
              labels={{
                mainTitle: state.language === 'zh' ? '上传你的摄影作品' : 'Upload Your Artwork',
                mainDesc: state.language === 'zh' ? '从构图、色彩、光线维度进行专业诊断' : 'AI analysis of composition, color, and lighting',
                styleTitle: state.language === 'zh' ? '风格倾向 (可选)' : 'Style Bias (Optional)',
                styleDesc: state.language === 'zh' ? '参考此图片的色调进行调色优化' : 'Influences the final aesthetic tone',
                uploadBtn: state.language === 'zh' ? '选取本地照片' : 'Choose Local File',
                cameraBtn: state.language === 'zh' ? '使用相机拍摄' : 'Capture from Camera',
                removeStyle: state.language === 'zh' ? '移除参考图' : 'Remove Style',
                analyzeBtn: state.language === 'zh' ? '启动 AI 诊断' : 'Start AI Analysis'
              }}
            />
          </div>
        )}

        {state.currentStep === 'analyzing' && (
          <div className="flex flex-col items-center justify-center py-40 space-y-8">
            <div className="relative">
              <div className="w-20 h-20 border-4 border-blue-500/10 border-t-blue-500 rounded-full animate-spin"></div>
              <div className="absolute inset-0 flex items-center justify-center">
                <i className="fa-solid fa-wand-sparkles text-blue-400 text-xl animate-pulse"></i>
              </div>
            </div>
            <div className="text-center">
              <p className="text-xl font-black text-white tracking-tight mb-2">{t.analyzing}</p>
              <p className="text-slate-500 text-sm">{state.language === 'zh' ? '深度学习模型正在评估美学参数...' : 'Neural engine evaluating aesthetic parameters...'}</p>
            </div>
          </div>
        )}

        {state.currentStep === 'result' && state.analyzedData && (
          <div className="animate-in fade-in slide-in-from-top-8 duration-700 space-y-12">
            <div className="flex justify-between items-center border-b border-white/5 pb-8">
              <button onClick={() => setState(p => ({...p, currentStep: 'upload', error: null}))} className="text-xs font-black flex items-center gap-2 bg-white/5 px-5 py-2.5 rounded-xl border border-white/10 hover:bg-white/10 transition-all">
                <i className="fa-solid fa-arrow-left"></i> {t.back}
              </button>
              
              <div className="flex items-center gap-3">
                <div className={`px-3 py-1.5 rounded-lg text-[10px] font-black border uppercase tracking-widest ${state.isCreativeMode ? 'bg-purple-600/20 border-purple-500/40 text-purple-400' : 'bg-indigo-600/20 border-indigo-500/40 text-indigo-400'}`}>
                  {state.isCreativeMode ? t.modeCreative : t.modeRealistic}
                </div>
                <div className="flex bg-slate-900/80 p-1 rounded-2xl border border-white/5 shadow-inner">
                  {(['slider', 'side-by-side', 'toggle'] as const).map(m => (
                    <button key={m} onClick={() => setState(p => ({...p, comparisonMode: m}))} className={`px-4 py-2 rounded-xl text-[10px] font-black tracking-widest transition-all ${state.comparisonMode === m ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-400'}`}>{m.toUpperCase()}</button>
                  ))}
                </div>
              </div>
            </div>

            <ComparisonViewer 
              original={state.originalImage!} 
              improved={state.improvedImage!} 
              mode={state.comparisonMode} 
              labels={{ before: state.language === 'zh' ? '源片' : 'Source', after: state.language === 'zh' ? 'AI 优化' : 'Optimized' }}
              quality={state.downloadQuality}
              onQualityChange={(q) => setState(p => ({...p, downloadQuality: q}))}
            />

            <div className="glass-panel p-8 rounded-[2.5rem] border border-blue-500/20 shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-5">
                <i className="fa-solid fa-sliders text-8xl"></i>
              </div>
              <h4 className="font-black text-xl mb-6 flex items-center gap-3">
                <i className="fa-solid fa-wand-magic-sparkles text-blue-400"></i>
                {t.refine}
              </h4>
              <textarea 
                value={state.refinementFeedback}
                onChange={e => setState(p => ({...p, refinementFeedback: e.target.value}))}
                placeholder={state.language === 'zh' ? '告诉 AI 如何更进一步调优，例如：“增加阴影深度”、“冷调处理”、“强调天空”...' : 'Tell AI how to further refine, e.g., "Add more contrast", "Cooler tone", "Focus on sky"...'}
                className="w-full bg-slate-950/40 border border-white/5 rounded-2xl p-6 text-base min-h-[140px] outline-none focus:ring-2 focus:ring-blue-500/30 transition-all placeholder:text-slate-600"
              />
              <button 
                onClick={handleApplyRefinement}
                disabled={!state.refinementFeedback.trim() || state.isRefining}
                className="mt-6 w-full md:w-auto bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-black py-4 px-12 rounded-2xl flex items-center justify-center gap-3 transition-all shadow-xl shadow-blue-500/20"
              >
                {state.isRefining ? <i className="fa-solid fa-circle-notch animate-spin"></i> : <i className="fa-solid fa-bolt"></i>}
                {state.isRefining ? (state.language === 'zh' ? '处理中...' : 'Processing...') : t.apply}
              </button>
            </div>

            <AnalysisDisplay analysis={state.analyzedData} lang={state.language} />
          </div>
        )}

        {state.currentStep === 'history' && (
          <div className="space-y-10 animate-in slide-in-from-bottom-8 duration-600">
            <div className="flex justify-between items-end">
               <h2 className="text-3xl font-black">{state.language === 'zh' ? '我的历史存档' : 'My Archive'}</h2>
               <button onClick={() => { localStorage.removeItem(HISTORY_KEY); setState(p => ({...p, persistentHistory: []})) }} className="text-[10px] font-bold text-red-500/50 hover:text-red-500 transition-colors uppercase tracking-widest">清空存档</button>
            </div>
            
            {state.persistentHistory.length === 0 ? (
              <div className="py-32 text-center bg-white/5 rounded-[3rem] border border-dashed border-white/10">
                <i className="fa-solid fa-box-open text-slate-700 text-5xl mb-4"></i>
                <p className="text-slate-500 font-bold">{state.language === 'zh' ? '暂无分析历史' : 'No history yet'}</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                {state.persistentHistory.map(item => (
                  <div 
                    key={item.id} 
                    onClick={() => setState(p => ({...p, ...item, originalImage: item.original, improvedImage: item.improved, analyzedData: item.analysis, currentStep: 'result', error: null}))} 
                    className="glass-panel group rounded-[2.5rem] overflow-hidden cursor-pointer hover:border-blue-500/50 transition-all shadow-xl hover:-translate-y-1"
                  >
                    <div className="aspect-[4/3] relative overflow-hidden">
                      <img src={item.improved} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" alt="Archive" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-6">
                        <span className="text-white text-xs font-black tracking-widest uppercase">查看详情 <i className="fa-solid fa-chevron-right ml-2"></i></span>
                      </div>
                    </div>
                    <div className="p-6">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-blue-400 text-xs font-black uppercase tracking-widest">{item.analysis.color.recommendedStyle}</span>
                        <span className="text-slate-600 text-[10px] font-bold">{new Date(item.timestamp).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
