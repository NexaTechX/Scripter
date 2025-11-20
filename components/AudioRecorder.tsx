import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, AlertCircle } from 'lucide-react';

interface AudioRecorderProps {
  onRecordingComplete: (blob: Blob) => void;
}

const AudioRecorder: React.FC<AudioRecorderProps> = ({ onRecordingComplete }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState<string | null>(null);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<number | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, []);

  const startRecording = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        onRecordingComplete(blob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      
      const startTime = Date.now();
      timerRef.current = window.setInterval(() => {
        setDuration(Math.floor((Date.now() - startTime) / 1000));
      }, 1000);
      
    } catch (err) {
      console.error("Microphone access error:", err);
      setError("Could not access microphone. Please ensure permissions are granted.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setDuration(0);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-slate-300 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors">
      {error && (
        <div className="mb-4 p-3 text-sm text-red-600 bg-red-50 rounded-lg flex items-center gap-2">
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      <div className="mb-4 h-12 flex items-end gap-1">
        {isRecording ? (
           Array.from({ length: 5 }).map((_, i) => (
             <div 
                key={i} 
                className="w-2 bg-indigo-500 rounded-full wave-bar" 
                style={{ 
                  height: `${Math.random() * 100 + 20}%`,
                  animationDelay: `${i * 0.1}s` 
                }}
             ></div>
           ))
        ) : (
          <div className="text-slate-400 font-medium">Ready to record</div>
        )}
      </div>

      <div className="mb-4 font-mono text-2xl font-bold text-slate-700">
        {isRecording ? formatTime(duration) : '00:00'}
      </div>

      {!isRecording ? (
        <button
          onClick={startRecording}
          className="group relative flex items-center justify-center w-16 h-16 rounded-full bg-red-500 hover:bg-red-600 text-white shadow-lg transition-all hover:scale-105 focus:outline-none focus:ring-4 focus:ring-red-200"
          aria-label="Start Recording"
        >
           <Mic className="w-8 h-8" />
           <span className="absolute -bottom-8 text-xs font-semibold text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">Start Recording</span>
        </button>
      ) : (
        <button
          onClick={stopRecording}
          className="group relative flex items-center justify-center w-16 h-16 rounded-full bg-slate-800 hover:bg-slate-900 text-white shadow-lg transition-all hover:scale-105 focus:outline-none focus:ring-4 focus:ring-slate-200"
          aria-label="Stop Recording"
        >
          <Square className="w-6 h-6 fill-current" />
          <span className="absolute -bottom-8 text-xs font-semibold text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">Stop Recording</span>
        </button>
      )}
    </div>
  );
};

export default AudioRecorder;