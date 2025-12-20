
export type AppLanguage = 'en' | 'zh';

export interface ReferenceImage {
  url: string;
  title: string;
  reason: string;
}

export interface PhotoAnalysis {
  overallScore: number;
  composition: {
    score: number;
    feedback: string;
    technique: string;
    croppingSuggestion: string;
  };
  color: {
    score: number;
    feedback: string;
    palette: string[];
    recommendedStyle: string;
  };
  lighting: {
    score: number;
    feedback: string;
    exposureIssues: string[];
  };
  suggestions: string[];
  improvementPrompt: string;
  inspirationImages: ReferenceImage[];
}

export interface HistoryItem {
  id: string;
  timestamp: number;
  original: string;
  improved: string;
  analysis: PhotoAnalysis;
}

export interface AppState {
  originalImage: string | null;
  styleReferenceImage: string | null;
  styleStrength: number;
  analyzedData: null | PhotoAnalysis;
  improvedImage: string | null;
  editHistory: string[];
  historyIndex: number;
  isLoading: boolean;
  isRefining: boolean;
  error: string | null;
  currentStep: 'upload' | 'analyzing' | 'result' | 'history';
  language: AppLanguage;
  comparisonMode: 'slider' | 'side-by-side' | 'toggle';
  refinementFeedback: string;
  downloadQuality: 'low' | 'medium' | 'high';
  persistentHistory: HistoryItem[];
  useProAI: boolean;
  isCreativeMode: boolean;
}
