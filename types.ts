export interface AnalysisResult {
  summary: string;
  keyPoints: string[];
  sentiment: string;
  actionItems: string[];
}

export type AppStatus = 'idle' | 'recording' | 'transcribing' | 'success' | 'analyzing' | 'error';

export interface ToastMessage {
  type: 'success' | 'error' | 'info';
  message: string;
}
