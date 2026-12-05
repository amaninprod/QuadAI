import { useRef, useState } from 'react';
import { FileAudio, Loader2, Upload, X } from 'lucide-react';
import ErrorBanner from './ErrorBanner.jsx';
import { api, friendlyError } from '../lib/api.js';

const MAX_BYTES = 10 * 1024 * 1024;
const EXT_TO_MIME = {
  mp3: 'audio/mpeg',
  m4a: 'audio/x-m4a',
  mp4: 'audio/mp4',
  aac: 'audio/aac',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  oga: 'audio/ogg',
  opus: 'audio/ogg',
  webm: 'audio/webm',
  flac: 'audio/flac',
  amr: 'audio/amr',
};

function mimeFor(file) {
  if (file.type && file.type.startsWith('audio/')) return file.type;
  const ext = file.name.split('.').pop()?.toLowerCase();
  return EXT_TO_MIME[ext] || file.type || 'application/octet-stream';
}

function readBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
    reader.onerror = () => reject(new Error('Could not read the file.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Upload a saved call recording -> AI transcript -> Scam Intelligence report.
 * The audio is sent only after explicit consent, to the same Gemini backend the app already uses.
 */
export default function RecordingUpload({ disabled, onTranscript }) {
  const [file, setFile] = useState(null);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef(null);

  function pick(f) {
    setError('');
    if (!f) return;
    if (!mimeFor(f).startsWith('audio/') && !/\.(mp3|m4a|mp4|aac|wav|ogg|oga|opus|webm|flac|amr)$/i.test(f.name)) {
      setError('Please choose an audio file (MP3, M4A, WAV, OGG, AAC or FLAC).');
      return;
    }
    if (f.size > MAX_BYTES) {
      setError('That recording is larger than 10 MB. Please trim it or upload a shorter part of the call.');
      return;
    }
    setFile(f);
  }

  async function transcribe() {
    if (!file || !consent || busy) return;
    setBusy(true);
    setError('');
    try {
      const audioBase64 = await readBase64(file);
      const data = await api.transcribeRecording({ audioBase64, mimeType: mimeFor(file), language: 'auto' });
      const lines = (data.lines || []).filter((l) => l.text?.trim());
      if (!lines.length) {
        setError(data.notice || 'We could not hear a conversation in this recording. Try a clearer or longer recording.');
        return;
      }
      onTranscript({ lines, quality: data.quality, notice: data.notice, fileName: file.name });
    } catch (err) {
      const status = err?.response?.status;
      if (status === 404) setError('Recording upload is not available on this server yet. You can paste the call transcript instead.');
      else setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card mt-5 space-y-4 p-5 sm:p-7" aria-labelledby="rec-title">
      <div>
        <h2 id="rec-title" className="flex items-center gap-2 text-2xl text-neutral-900">
          <FileAudio className="h-5 w-5 text-electric-400" aria-hidden="true" /> Upload a call recording
        </h2>
        <p className="mt-1 text-base text-slate-400">Have a recording of the suspicious call? We will transcribe it and build the report from what was said.</p>
      </div>

      <div
        className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line bg-ink-950/60 p-6 text-center"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          pick(e.dataTransfer.files?.[0]);
        }}
      >
        {file ? (
          <div className="flex items-center gap-3">
            <FileAudio className="h-6 w-6 text-electric-400" aria-hidden="true" />
            <span className="text-base font-semibold text-neutral-900">{file.name}</span>
            <span className="text-sm text-slate-500">{(file.size / (1024 * 1024)).toFixed(1)} MB</span>
            <button
              type="button"
              onClick={() => {
                setFile(null);
                if (inputRef.current) inputRef.current.value = '';
              }}
              className="focus-ring grid h-9 w-9 place-items-center rounded-lg text-slate-400 hover:text-neutral-900"
              aria-label="Remove recording"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <>
            <Upload className="h-7 w-7 text-slate-400" aria-hidden="true" />
            <p className="text-base text-slate-300">Drag a recording here, or</p>
          </>
        )}
        <label className="focus-within:outline-2 focus-within:outline-electric-400 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-line bg-white px-4 text-base font-semibold text-neutral-900 hover:border-electric-500/50">
          <input
            ref={inputRef}
            type="file"
            accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac,.flac,.amr,.opus,.webm"
            className="sr-only"
            onChange={(e) => pick(e.target.files?.[0])}
          />
          {file ? 'Choose a different file' : 'Choose audio file'}
        </label>
        <p className="text-xs text-slate-500">MP3, M4A, WAV, OGG, AAC or FLAC · up to 10 MB (a few minutes of call)</p>
      </div>

      <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-slate-300">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-neutral-900" />
        <span>
          I was part of this call or have permission to share it. I understand the audio will be sent through Scamurai’s server to Google Gemini to create
          a transcript, and that Scamurai does not store the recording.
        </span>
      </label>

      <ErrorBanner message={error} />

      <button
        type="button"
        onClick={transcribe}
        disabled={!file || !consent || busy || disabled}
        className="focus-ring inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-neutral-900 px-6 text-lg font-bold text-white hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {busy ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <FileAudio className="h-5 w-5" aria-hidden="true" />}
        {busy ? 'Transcribing the recording…' : 'Transcribe & Generate Report'}
      </button>
    </section>
  );
}
