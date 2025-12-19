
import React, { useState } from 'react';
import { PhotoAnalysis, AppLanguage } from '../types';

interface Props {
  analysis: PhotoAnalysis;
  lang: AppLanguage;
}

const translations = {
  en: {
    overall: 'Overall',
    composition: 'Composition',
    color: 'Color',
    lighting: 'Lighting',
    evaluation: 'Evaluation',
    tips: 'Actionable Tips',
    croppingAdvice: 'Cropping Advice',
    technique: 'Technique',
    exposure: 'Exposure & Lighting',
    tabComposition: 'Composition Analysis',
    tabColor: 'Color & Art Style',
    style: 'Style',
  },
  zh: {
    overall: '综合评分',
    composition: '构图',
    color: '色彩',
    lighting: '光影',
    evaluation: '专业评估',
    tips: '改进建议',
    croppingAdvice: '裁剪建议',
    technique: '构图技巧',
    exposure: '光线与曝光',
    tabComposition: '构图分析',
    tabColor: '色彩与风格',
    style: '风格建议',
  }
};

const ScoreBadge: React.FC<{ label: string, score: number, icon: string }> = ({ label, score, icon }) => (
  <div className="flex flex-col items-center p-4 rounded-2xl bg-slate-800/50 border border-slate-700">
    <div className="text-slate-400 text-[10px] uppercase tracking-widest mb-1">{label}</div>
    <div className="text-2xl font-black text-blue-400 flex items-center gap-2">
      <i className={`fa-solid ${icon}`}></i>
      {score}
    </div>
  </div>
);

const AnalysisDisplay: React.FC<Props> = ({ analysis, lang }) => {
  const [activeTab, setActiveTab] = useState<'composition' | 'color'>('composition');
  const t = translations[lang];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <ScoreBadge label={t.overall} score={analysis.overallScore} icon="fa-award" />
        <ScoreBadge label={t.composition} score={analysis.composition.score} icon="fa-crop-simple" />
        <ScoreBadge label={t.color} score={analysis.color.score} icon="fa-palette" />
        <ScoreBadge label={t.lighting} score={analysis.lighting.score} icon="fa-sun" />
      </div>

      <div className="flex justify-center p-1 bg-slate-800/50 rounded-xl w-fit mx-auto border border-slate-700">
        <button 
          onClick={() => setActiveTab('composition')}
          className={`px-6 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${activeTab === 'composition' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
        >
          <i className="fa-solid fa-crop-simple"></i>
          {t.tabComposition}
        </button>
        <button 
          onClick={() => setActiveTab('color')}
          className={`px-6 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${activeTab === 'color' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
        >
          <i className="fa-solid fa-palette"></i>
          {t.tabColor}
        </button>
      </div>

      <div className="grid md:grid-cols-2 gap-6 items-start">
        <div className="glass-panel p-6 rounded-2xl space-y-6">
          <h3 className="text-lg font-bold flex items-center gap-2 border-b border-slate-700 pb-2">
            <i className={`fa-solid ${activeTab === 'composition' ? 'fa-crop-simple text-blue-400' : 'fa-palette text-indigo-400'}`}></i>
            {activeTab === 'composition' ? t.tabComposition : t.tabColor}
          </h3>
          
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
            {activeTab === 'composition' ? (
              <section className="space-y-4">
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <h4 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">{t.composition}</h4>
                    <span className="text-[10px] bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded-full font-bold">{analysis.composition.technique}</span>
                  </div>
                  <p className="text-slate-200 text-sm leading-relaxed mb-4">{analysis.composition.feedback}</p>
                </div>
                <div className="bg-blue-600/10 p-4 rounded-xl border border-blue-500/20">
                  <h5 className="text-xs font-bold text-blue-400 mb-2 flex items-center gap-1">
                    <i className="fa-solid fa-scissors"></i> {t.croppingAdvice}
                  </h5>
                  <p className="text-sm text-slate-200 italic leading-relaxed">{analysis.composition.croppingSuggestion}</p>
                </div>
              </section>
            ) : (
              <section className="space-y-4">
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <h4 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">{t.color}</h4>
                    <span className="text-[10px] bg-indigo-500/20 text-indigo-400 px-2 py-0.5 rounded-full font-bold">{analysis.color.recommendedStyle}</span>
                  </div>
                  <p className="text-slate-200 text-sm leading-relaxed mb-4">{analysis.color.feedback}</p>
                  <div className="flex gap-2 mb-6">
                    {analysis.color.palette.map((color, idx) => (
                      <div key={idx} className="w-8 h-8 rounded-lg border border-slate-700 shadow-sm" style={{ backgroundColor: color }} />
                    ))}
                  </div>
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-2">{t.exposure}</h4>
                  <p className="text-slate-200 text-sm leading-relaxed mb-3">{analysis.lighting.feedback}</p>
                  <div className="flex flex-wrap gap-2">
                    {analysis.lighting.exposureIssues.map((issue, idx) => (
                      <span key={idx} className="text-[10px] text-red-400 bg-red-400/10 px-2 py-1 rounded-md border border-red-400/20">
                        {issue}
                      </span>
                    ))}
                  </div>
                </div>
              </section>
            )}
          </div>
        </div>

        <div className="glass-panel p-6 rounded-2xl space-y-4">
          <h3 className="text-lg font-bold flex items-center gap-2 border-b border-slate-700 pb-2">
            <i className="fa-solid fa-lightbulb text-yellow-400"></i>
            {t.tips}
          </h3>
          <ul className="space-y-3">
            {analysis.suggestions.map((tip, i) => (
              <li key={i} className="flex gap-4 text-sm text-slate-200 bg-slate-800/30 p-4 rounded-xl border border-slate-700/50 hover:bg-slate-800/50 transition-all">
                <div className="flex-shrink-0 w-7 h-7 bg-blue-600/20 rounded-full flex items-center justify-center text-blue-400 font-bold text-xs border border-blue-500/30">
                  {i + 1}
                </div>
                {tip}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default AnalysisDisplay;
