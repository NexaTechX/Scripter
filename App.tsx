import React, { useState, useRef } from 'react';
import { FileText, Download, Sparkles, ChevronLeft, BrainCircuit, FileAudio, RefreshCw } from 'lucide-react';
import { jsPDF } from "jspdf";
import AudioRecorder from './components/AudioRecorder';
import FileUploader from './components/FileUploader';
import { transcribeAudio, analyzeTranscript } from './services/gemini';
import { AppStatus, AnalysisResult } from './types';

const App: React.FC = () => {
  const [status, setStatus] = useState<AppStatus>('idle');
  const [transcript, setTranscript] = useState<string>('');
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [audioName, setAudioName] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Helper: Convert Blob/File to Base64
  const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        // Remove data url prefix (e.g. "data:audio/wav;base64,")
        const base64 = base64String.split(',')[1];
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  };

  // Helper: Determine MIME type from Blob or File extension
  const getMimeType = (blob: Blob, fileName: string): string => {
    // If the browser detects a valid audio MIME type, use it.
    // We filter out empty string or generic binary types.
    if (blob.type && blob.type !== '' && blob.type !== 'application/octet-stream') {
        return blob.type;
    }

    // Fallback: deduce from extension
    const extension = fileName.split('.').pop()?.toLowerCase();
    
    switch (extension) {
      case 'mp3': return 'audio/mp3';
      case 'wav': return 'audio/wav';
      case 'aac': return 'audio/aac';
      case 'm4a': return 'audio/mp4';
      case 'flac': return 'audio/flac';
      case 'ogg': return 'audio/ogg';
      case 'webm': return 'audio/webm';
      case 'opus': return 'audio/ogg';
      default: return 'audio/wav'; // Default fallback
    }
  };

  const processAudio = async (audioBlob: Blob, fileName: string) => {
    setStatus('transcribing');
    setAudioName(fileName);
    setErrorMsg(null);
    setAnalysis(null);
    
    try {
      const base64 = await blobToBase64(audioBlob);
      const mimeType = getMimeType(audioBlob, fileName);
      
      const text = await transcribeAudio(base64, mimeType);
      setTranscript(text);
      setStatus('success');
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "An error occurred during transcription.");
      setStatus('error');
    }
  };

  const handleFileSelect = (file: File) => {
    processAudio(file, file.name);
  };

  const handleRecordingComplete = (blob: Blob) => {
    const timestamp = new Date().toLocaleString();
    processAudio(blob, `Recording ${timestamp}`);
  };

  const handleAnalyze = async () => {
    if (!transcript) return;
    setStatus('analyzing');
    try {
      const result = await analyzeTranscript(transcript);
      setAnalysis(result);
      setStatus('success');
    } catch (err: any) {
      console.error(err);
      setErrorMsg("Thinking mode analysis failed. Please try again.");
      setStatus('success'); // Return to success state to show transcript at least
    }
  };

  const handleDownloadPDF = () => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 15;
    const maxLineWidth = pageWidth - (margin * 2);
    
    let yPos = 20;

    // Title
    doc.setFontSize(22);
    doc.setTextColor(40, 40, 90);
    doc.text("Audio Transcription", margin, yPos);
    yPos += 10;

    // Metadata
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Source: ${audioName}`, margin, yPos);
    doc.text(`Date: ${new Date().toLocaleDateString()}`, margin, yPos + 5);
    yPos += 15;

    // Separator
    doc.setDrawColor(200);
    doc.line(margin, yPos, pageWidth - margin, yPos);
    yPos += 10;

    // Analysis Section (if available)
    if (analysis) {
        doc.setFontSize(16);
        doc.setTextColor(0, 0, 0);
        doc.text("AI Analysis", margin, yPos);
        yPos += 8;
        
        doc.setFontSize(11);
        doc.setFont("helvetica", "bold");
        doc.text("Summary:", margin, yPos);
        yPos += 6;
        doc.setFont("helvetica", "normal");
        const summaryLines = doc.splitTextToSize(analysis.summary, maxLineWidth);
        doc.text(summaryLines, margin, yPos);
        yPos += (summaryLines.length * 6) + 6;

        doc.setFont("helvetica", "bold");
        doc.text("Key Points:", margin, yPos);
        yPos += 6;
        doc.setFont("helvetica", "normal");
        analysis.keyPoints.forEach(point => {
             const pointText = `• ${point}`;
             const pointLines = doc.splitTextToSize(pointText, maxLineWidth);
             doc.text(pointLines, margin, yPos);
             yPos += (pointLines.length * 6);
        });
        yPos += 10;
        
        doc.setDrawColor(200);
        doc.line(margin, yPos, pageWidth - margin, yPos);
        yPos += 10;
    }

    // Transcript Section
    doc.setFontSize(16);
    doc.setTextColor(0, 0, 0);
    doc.setFont("helvetica", "bold");
    doc.text("Full Transcript", margin, yPos);
    yPos += 10;

    doc.setFontSize(12);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(50);

    // Split text to fit page
    const lines = doc.splitTextToSize(transcript, maxLineWidth);
    
    // Page loop
    for (let i = 0; i < lines.length; i++) {
      if (yPos > 280) {
        doc.addPage();
        yPos = 20;
      }
      doc.text(lines[i], margin, yPos);
      yPos += 7;
    }

    doc.save(`transcription-${Date.now()}.pdf`);
  };

  const resetApp = () => {
    setStatus('idle');
    setTranscript('');
    setAnalysis(null);
    setAudioName('');
    setErrorMsg(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-lg flex items-center justify-center text-white shadow-md">
              <FileText size={20} />
            </div>
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-700 to-purple-600">
              AudioScribe AI
            </h1>
          </div>
          <div className="text-xs font-medium text-slate-500 px-3 py-1 bg-slate-100 rounded-full">
            Powered by Gemini 2.5 Flash & 3 Pro
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        
        {/* Error Banner */}
        {errorMsg && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3 text-red-800">
             <div className="mt-1"><RefreshCw className="w-5 h-5" /></div>
             <div className="flex-1">
               <h3 className="font-bold text-sm">Operation Failed</h3>
               <p className="text-sm mt-1">{errorMsg}</p>
               <button 
                  onClick={resetApp}
                  className="mt-2 text-xs font-bold underline hover:no-underline"
               >
                 Try Again
               </button>
             </div>
          </div>
        )}

        {/* View: Idle (Input Selection) */}
        {status === 'idle' && !errorMsg && (
          <div className="max-w-2xl mx-auto">
             <div className="text-center mb-10">
               <h2 className="text-3xl font-bold text-slate-900 mb-4">Turn speech into actionable text</h2>
               <p className="text-lg text-slate-600">Upload an audio file or record directly. We'll transcribe it instantly using advanced AI.</p>
             </div>
             
             <div className="grid md:grid-cols-2 gap-6">
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col">
                  <div className="flex items-center gap-2 mb-4 text-slate-800 font-semibold">
                    <div className="p-2 bg-indigo-100 text-indigo-600 rounded-lg"><FileAudio size={20} /></div>
                    <h3>Upload File</h3>
                  </div>
                  <FileUploader onFileSelect={handleFileSelect} />
                </div>

                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col">
                  <div className="flex items-center gap-2 mb-4 text-slate-800 font-semibold">
                    <div className="p-2 bg-red-100 text-red-600 rounded-lg"><FileAudio size={20} /></div>
                    <h3>Record Audio</h3>
                  </div>
                  <AudioRecorder onRecordingComplete={handleRecordingComplete} />
                </div>
             </div>
          </div>
        )}

        {/* View: Processing States */}
        {(status === 'transcribing' || status === 'analyzing') && (
          <div className="max-w-2xl mx-auto text-center py-20">
             <div className="relative w-24 h-24 mx-auto mb-8">
                <div className="absolute inset-0 border-4 border-indigo-100 rounded-full"></div>
                <div className="absolute inset-0 border-4 border-indigo-600 rounded-full border-t-transparent animate-spin"></div>
                <div className="absolute inset-0 flex items-center justify-center text-indigo-600">
                   {status === 'transcribing' ? <FileAudio size={32} /> : <BrainCircuit size={32} />}
                </div>
             </div>
             <h2 className="text-2xl font-bold text-slate-900 mb-2">
               {status === 'transcribing' ? 'Transcribing Audio...' : 'Thinking Deeply...'}
             </h2>
             <p className="text-slate-500 max-w-md mx-auto">
               {status === 'transcribing' 
                 ? 'Our Gemini 2.5 Flash model is listening to your audio and converting it to text.' 
                 : 'Gemini 3 Pro is analyzing the content with an expanded thinking budget of 32k tokens for maximum reasoning.'}
             </p>
          </div>
        )}

        {/* View: Success / Result */}
        {status === 'success' && transcript && (
          <div className="grid lg:grid-cols-3 gap-8">
            
            {/* Sidebar / Actions */}
            <div className="lg:col-span-1 space-y-6">
               <button 
                 onClick={resetApp}
                 className="flex items-center gap-2 text-slate-500 hover:text-indigo-600 transition-colors text-sm font-medium mb-4"
               >
                 <ChevronLeft size={16} /> Start Over
               </button>

               <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
                 <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">Actions</h3>
                 
                 <div className="space-y-3">
                   <button
                      onClick={handleAnalyze}
                      disabled={status === 'analyzing' || !!analysis}
                      className={`w-full flex items-center justify-between p-4 rounded-lg border transition-all ${
                        analysis 
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700 cursor-default'
                        : 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white hover:shadow-lg hover:scale-[1.02] border-transparent'
                      }`}
                   >
                      <span className="flex items-center gap-2 font-semibold">
                        {analysis ? <Sparkles size={18} className="fill-current" /> : <BrainCircuit size={18} />}
                        {analysis ? 'Analysis Complete' : 'Deep Analysis'}
                      </span>
                      {!analysis && <span className="text-xs bg-white/20 px-2 py-1 rounded">Gemini 3 Pro</span>}
                   </button>

                   <button
                      onClick={handleDownloadPDF}
                      className="w-full flex items-center justify-between p-4 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-all"
                   >
                      <span className="flex items-center gap-2 font-semibold">
                        <Download size={18} />
                        Download PDF
                      </span>
                   </button>
                 </div>
               </div>

               {/* Analysis Result Card */}
               {analysis && (
                 <div className="bg-white rounded-xl shadow-sm border border-indigo-100 overflow-hidden animate-pulse-slow" style={{ animationDuration: '0s' /* Reset pulse, just fade in */ }}>
                    <div className="bg-indigo-50/50 p-4 border-b border-indigo-100">
                      <h3 className="font-bold text-indigo-900 flex items-center gap-2">
                        <Sparkles size={16} className="text-indigo-500" /> AI Insights
                      </h3>
                    </div>
                    <div className="p-5 space-y-6 text-sm">
                       <div>
                         <h4 className="font-semibold text-slate-700 mb-2">Summary</h4>
                         <p className="text-slate-600 leading-relaxed">{analysis.summary}</p>
                       </div>
                       
                       <div>
                         <h4 className="font-semibold text-slate-700 mb-2">Key Points</h4>
                         <ul className="list-disc list-outside pl-4 text-slate-600 space-y-1">
                           {analysis.keyPoints.map((pt, i) => <li key={i}>{pt}</li>)}
                         </ul>
                       </div>

                       <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                          <span className="text-slate-500 font-medium">Tone:</span>
                          <span className="px-2 py-1 bg-slate-100 rounded text-slate-700 capitalize">{analysis.sentiment}</span>
                       </div>
                    </div>
                 </div>
               )}
            </div>

            {/* Main Content: Transcript */}
            <div className="lg:col-span-2">
               <div className="bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col h-[80vh]">
                  <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 rounded-t-xl">
                     <div>
                       <h2 className="font-bold text-slate-800">Transcript</h2>
                       <p className="text-xs text-slate-500 mt-0.5">{audioName}</p>
                     </div>
                     <div className="text-xs font-mono text-slate-400">
                        {transcript.length} chars
                     </div>
                  </div>
                  <textarea
                    value={transcript}
                    onChange={(e) => setTranscript(e.target.value)}
                    className="flex-1 w-full p-6 resize-none focus:outline-none focus:bg-slate-50/30 transition-colors text-slate-700 leading-relaxed font-sans"
                    spellCheck={false}
                  />
               </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;