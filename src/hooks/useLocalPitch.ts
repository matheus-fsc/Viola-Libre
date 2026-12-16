import { sessaoDoMicrofone, sessaoParaTocar } from '../engine/sessaoDeAudio';
import { useCallback, useEffect, useRef, useState } from 'react';
import { detectPitch } from '../engine/pitchDetect';
import { useLatest } from './useLatest';

type MicrophoneStatus = 'idle' | 'requesting' | 'listening' | 'denied' | 'unavailable';

interface Capture {
  context?: AudioContext;
  stream?: MediaStream;
  timer?: number;
}

export function useLocalPitch(onSample: (frequency: number | null, time: number) => void | 'stop') {
  const [status, setStatus] = useState<MicrophoneStatus>('idle');
  const sampleHandler = useLatest(onSample);
  const active = useRef<Capture | null>(null);
  const referenceContext = useRef<AudioContext | null>(null);
  const suppressUntil = useRef(0);

  const releaseCapture = useCallback(() => {
    const capture = active.current;
    active.current = null;
    window.clearInterval(capture?.timer);
    capture?.stream?.getTracks().forEach(track => track.stop());
    if (capture?.context) void capture.context.close().catch(() => {});
    if (capture) sessaoDoMicrofone(false);
  }, []);

  const releaseReference = useCallback(() => {
    const context = referenceContext.current;
    referenceContext.current = null;
    if (context) void context.close().catch(() => {});
  }, []);

  const stop = useCallback(() => {
    releaseCapture();
    releaseReference();
    setStatus('idle');
    sampleHandler.current(null, performance.now());
  }, [releaseCapture, releaseReference, sampleHandler]);

  useEffect(() => {
    // O microfone só fica ligado com a tela à vista: trocar de aba ou de app desliga.
    const hidden = () => { if (document.visibilityState === 'hidden' && active.current) stop(); };
    window.addEventListener('pagehide', stop);
    document.addEventListener('visibilitychange', hidden);
    return () => {
      window.removeEventListener('pagehide', stop);
      document.removeEventListener('visibilitychange', hidden);
      releaseCapture();
      releaseReference();
    };
  }, [stop, releaseCapture, releaseReference]);

  const start = async () => {
    if (active.current) return;
    if (!navigator.mediaDevices?.getUserMedia || typeof AudioContext === 'undefined') {
      setStatus('unavailable');
      return;
    }

    const capture: Capture = {};
    active.current = capture;
    setStatus('requesting');
    try {
      sessaoDoMicrofone(true);
      const context = new AudioContext();
      capture.context = context;
      const resumed = context.resume().then(() => true, () => false);
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      // A solicitação pode terminar depois que a pessoa pausou ou saiu da página.
      if (active.current !== capture) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }

      capture.stream = stream;
      for (const track of stream.getAudioTracks()) {
        track.addEventListener('ended', () => {
          if (active.current !== capture) return;
          stop();
          setStatus('unavailable');
        }, { once: true });
      }
      if (!await resumed || !stream.getAudioTracks().some(track => track.readyState === 'live')) {
        throw new Error();
      }
      if (active.current !== capture) return;

      const analyser = context.createAnalyser();
      analyser.fftSize = Math.min(32768, 2 ** Math.ceil(Math.log2(context.sampleRate / 6)));
      context.createMediaStreamSource(stream).connect(analyser);
      const samples = new Float32Array(analyser.fftSize);

      capture.timer = window.setInterval(() => {
        const time = performance.now();
        // Aguarda a saída do tom de referência da janela do analisador.
        if (referenceContext.current || time < suppressUntil.current || context.state !== 'running') {
          sampleHandler.current(null, time);
          return;
        }
        analyser.getFloatTimeDomainData(samples);
        if (sampleHandler.current(detectPitch(samples, context.sampleRate), time) === 'stop') stop();
      }, 40);
      setStatus('listening');
    } catch (error) {
      if (active.current !== capture) return;
      releaseCapture();
      setStatus(error instanceof DOMException && ['NotAllowedError', 'SecurityError'].includes(error.name)
        ? 'denied' : 'unavailable');
    }
  };

  /** Toca uma nota ou uma sequência (o trecho inteiro) num único contexto de áudio. */
  const playReference = (frequency: number | readonly number[], noteSeconds = 0.8) => {
    releaseReference();
    if (typeof AudioContext === 'undefined') return;
    const frequencies = typeof frequency === 'number' ? [frequency] : frequency;
    if (!frequencies.length) return;
    try {
      sessaoParaTocar();
      const context = new AudioContext();
      referenceContext.current = context;
      const gain = context.createGain();
      gain.connect(context.destination);
      const now = context.currentTime;
      let last: OscillatorNode | null = null;
      frequencies.forEach((value, index) => {
        const begin = now + index * noteSeconds;
        const end = begin + noteSeconds * 0.92;
        const oscillator = context.createOscillator();
        oscillator.frequency.value = value;
        gain.gain.setValueAtTime(0, begin);
        gain.gain.linearRampToValueAtTime(0.22, begin + 0.02);
        gain.gain.setValueAtTime(0.22, end - 0.06);
        gain.gain.linearRampToValueAtTime(0, end);
        oscillator.connect(gain);
        oscillator.start(begin);
        oscillator.stop(end);
        last = oscillator;
      });
      (last as OscillatorNode | null)!.onended = () => {
        if (referenceContext.current !== context) return;
        suppressUntil.current = performance.now() + 220;
        releaseReference();
      };
      void context.resume().catch(() => {
        if (referenceContext.current === context) releaseReference();
      });
    } catch {
      releaseReference();
    }
  };

  /** Ignora o microfone por um tempo: o som que sai do próprio aparelho não é a corda da pessoa. */
  const silenciar = (ms: number) => { suppressUntil.current = performance.now() + ms; };

  return { status, start, stop, playReference, silenciar };
}
