import React, { useEffect, useRef, useState } from 'react';
import { Mic, Square, Trash2 } from 'lucide-react';

interface VoiceRecorderControlProps {
  onRecorded: (audioDataUrl: string, durationSec: number) => void;
  disabled?: boolean;
  compact?: boolean;
}

export const VoiceRecorderControl: React.FC<VoiceRecorderControlProps> = ({
  onRecorded,
  disabled,
  compact,
}) => {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        try {
          recorderRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const startRecording = async () => {
    setErrorMsg('');
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setErrorMsg('Maayikiroofooniin browser kana keessatti hin argamne.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/ogg')
          ? 'audio/ogg'
          : '';
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
      chunksRef.current = [];
      startTimeRef.current = Date.now();
      setSeconds(0);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((tr) => tr.stop());
        if (timerRef.current) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        const blob = new Blob(chunksRef.current, { type: mimeType || 'audio/webm' });
        const dur = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
        const reader = new FileReader();
        reader.onloadend = () => {
          const dataUrl = typeof reader.result === 'string' ? reader.result : '';
          if (dataUrl) {
            setPreviewUrl(dataUrl);
            onRecorded(dataUrl, dur);
          }
        };
        reader.readAsDataURL(blob);
      };

      recorder.start();
      recorderRef.current = recorder;
      setRecording(true);
      timerRef.current = window.setInterval(() => {
        setSeconds((s) => {
          if (s >= 120) {
            stopRecording();
            return s;
          }
          return s + 1;
        });
      }, 1000);
    } catch {
      setErrorMsg('Hayyama maayikiroofoonii banuu hin dandeenye.');
    }
  };

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    setRecording(false);
  };

  const clearPreview = () => {
    setPreviewUrl('');
    setSeconds(0);
    onRecorded('', 0);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {!recording ? (
        <button
          type="button"
          disabled={disabled}
          onClick={startRecording}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-700/25 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 text-xs font-semibold disabled:opacity-50"
        >
          <Mic className="w-3.5 h-3.5" />
          {compact ? 'Voice' : 'Sagalee Waraabi (Voice)'}
        </button>
      ) : (
        <button
          type="button"
          onClick={stopRecording}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 text-white hover:bg-rose-700 text-xs font-semibold"
        >
          <Square className="w-3.5 h-3.5" />
          Dhaabi ({seconds}s)
        </button>
      )}
      {previewUrl && !recording && (
        <div className="flex items-center gap-2 bg-slate-100 px-2 py-1 rounded-lg border border-slate-200">
          <audio src={previewUrl} controls className="h-7 w-40" />
          <button
            type="button"
            onClick={clearPreview}
            className="text-rose-600 hover:text-rose-800 p-1"
            title="Haqi"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
      {errorMsg && <span className="text-[11px] text-rose-600">{errorMsg}</span>}
    </div>
  );
};
