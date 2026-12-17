import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CefrLevel,
  CurriculumBookId,
  TeacherId,
  TeachingMethodId,
  TranscriptEntry,
} from '../types/lesson';

export type LessonPhase =
  | 'connecting'
  | 'active'
  | 'finishing'
  | 'ended'
  | 'error';

interface UseGeminiLiveLessonOptions {
  teacherId: TeacherId;
  methodId?: TeachingMethodId;
  bookId?: CurriculumBookId;
  onLessonComplete: (finalTranscript: TranscriptEntry[], detectedLevel: CefrLevel | null, durationSeconds: number) => void;
}

function downsampleToInt16Base64(
  input: Float32Array,
  inputSampleRate: number,
  targetRate = 16000
): string {
  let samples: Float32Array;
  if (inputSampleRate === targetRate) {
    samples = input;
  } else {
    const ratio = inputSampleRate / targetRate;
    const newLength = Math.max(1, Math.floor(input.length / ratio));
    samples = new Float32Array(newLength);
    for (let i = 0; i < newLength; i++) {
      const pos = i * ratio;
      const idx = Math.floor(pos);
      const frac = pos - idx;
      const s0 = input[idx] ?? 0;
      const s1 = input[Math.min(idx + 1, input.length - 1)] ?? s0;
      samples[i] = s0 + (s1 - s0) * frac;
    }
  }

  const int16 = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    int16[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }

  const bytes = new Uint8Array(int16.buffer);
  let binary = '';
  const chunkSize = 0x2000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function decodeBase64ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const int16 = new Int16Array(
    bytes.buffer,
    bytes.byteOffset,
    Math.floor(bytes.byteLength / 2)
  );
  const float32 = new Float32Array(int16.length);
  for (let i = 0; i < int16.length; i++) {
    float32[i] = int16[i] / 32768;
  }
  return float32;
}

function mergeTranscriptText(prev: string, chunk: string): string {
  if (!prev) return chunk.trimStart();
  if (!chunk) return prev;
  // If chunk looks like a cumulative prefix replacement
  if (chunk.length > prev.length && chunk.startsWith(prev.trim())) {
    return chunk;
  }
  const needsSpace =
    !/\s$/.test(prev) &&
    !/^[\s.,!?;:„"”()\-]/.test(chunk);
  return needsSpace ? `${prev} ${chunk}` : `${prev}${chunk}`;
}

export function useGeminiLiveLesson({
  teacherId,
  methodId = 'auto',
  bookId = 'auto',
  onLessonComplete,
}: UseGeminiLiveLessonOptions) {
  const [phase, setPhase] = useState<LessonPhase>('connecting');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [micPermissionDenied, setMicPermissionDenied] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isAiSpeaking, setIsAiSpeaking] = useState(false);
  const [isUserSpeaking, setIsUserSpeaking] = useState(false);
  const [aiLevel, setAiLevel] = useState(0);
  const [micLevel, setMicLevel] = useState(0);
  const [detectedLevel, setDetectedLevel] = useState<CefrLevel | null>(null);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  const isMutedRef = useRef(false);
  const phaseRef = useRef<LessonPhase>('connecting');
  const transcriptRef = useRef<TranscriptEntry[]>([]);
  const detectedLevelRef = useRef<CefrLevel | null>(null);
  const activeTeacherTurnIdRef = useRef<string | null>(null);
  const activeStudentTurnIdRef = useRef<string | null>(null);
  const startTimestampRef = useRef<number>(Date.now());
  const rafRef = useRef<number | null>(null);
  const finishFallbackTimerRef = useRef<number | null>(null);
  const mountedRef = useRef(true);

  const updatePhase = useCallback((next: LessonPhase) => {
    phaseRef.current = next;
    if (mountedRef.current) setPhase(next);
  }, []);

  const stopAllPlayback = useCallback(() => {
    activeSourcesRef.current.forEach((src) => {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // ignore already stopped
      }
    });
    activeSourcesRef.current.clear();
    if (outputCtxRef.current) {
      nextStartTimeRef.current = outputCtxRef.current.currentTime;
    } else {
      nextStartTimeRef.current = 0;
    }
    if (mountedRef.current) {
      setIsAiSpeaking(false);
      setAiLevel(0);
    }
  }, []);

  const cleanupResources = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (finishFallbackTimerRef.current !== null) {
      window.clearTimeout(finishFallbackTimerRef.current);
      finishFallbackTimerRef.current = null;
    }
    stopAllPlayback();

    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
      } catch {
        // ignore
      }
      processorRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (inputCtxRef.current) {
      inputCtxRef.current.close().catch(() => {});
      inputCtxRef.current = null;
    }
    if (outputCtxRef.current) {
      outputCtxRef.current.close().catch(() => {});
      outputCtxRef.current = null;
    }
    analyserRef.current = null;

    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    }
  }, [stopAllPlayback]);

  const completeAndExit = useCallback(() => {
    if (phaseRef.current === 'ended') return;
    updatePhase('ended');
    const durationSeconds = Math.max(
      1,
      Math.round((Date.now() - startTimestampRef.current) / 1000)
    );
    const finalTranscript = [...transcriptRef.current];
    const finalLevel = detectedLevelRef.current;
    cleanupResources();
    onLessonComplete(finalTranscript, finalLevel, durationSeconds);
  }, [cleanupResources, onLessonComplete, updatePhase]);

  const appendTranscript = useCallback(
    (speaker: 'teacher' | 'student', chunk: string, finished: boolean) => {
      const cleaned = chunk;
      if (!cleaned.trim() && !finished) return;

      const activeIdRef =
        speaker === 'teacher' ? activeTeacherTurnIdRef : activeStudentTurnIdRef;
      const otherIdRef =
        speaker === 'teacher' ? activeStudentTurnIdRef : activeTeacherTurnIdRef;

      // Close out opposite speaker's open turn when new speaker starts
      otherIdRef.current = null;

      setTranscript((prev) => {
        const next = [...prev];
        let targetIdx = activeIdRef.current
          ? next.findIndex((item) => item.id === activeIdRef.current)
          : -1;

        if (targetIdx === -1 && cleaned.trim()) {
          const newId = `${speaker}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
          activeIdRef.current = newId;
          next.push({
            id: newId,
            speaker,
            text: cleaned.trimStart(),
            isFinal: finished,
            timestamp: Date.now(),
          });
        } else if (targetIdx !== -1) {
          const current = next[targetIdx];
          next[targetIdx] = {
            ...current,
            text: mergeTranscriptText(current.text, cleaned),
            isFinal: finished || current.isFinal,
          };
        }

        if (finished) {
          activeIdRef.current = null;
        }

        transcriptRef.current = next;

        // Backup CEFR detection if teacher states the level in Georgian/English
        if (speaker === 'teacher' && targetIdx !== -1) {
          const combined = next[targetIdx]?.text || '';
          if (/დონე|level/i.test(combined)) {
            const match = combined.match(/\b(A1|A2|B1|B2|C1|C2)\b/i);
            if (match && !detectedLevelRef.current) {
              const lvl = match[1].toUpperCase() as CefrLevel;
              detectedLevelRef.current = lvl;
              setDetectedLevel(lvl);
            }
          }
        }

        return next;
      });
    },
    []
  );

  const playAudioChunk = useCallback((base64Pcm: string) => {
    const ctx = outputCtxRef.current;
    const analyser = analyserRef.current;
    if (!ctx || !analyser) return;

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const float32 = decodeBase64ToFloat32(base64Pcm);
    if (float32.length === 0) return;

    const buffer = ctx.createBuffer(1, float32.length, 24000);
    buffer.getChannelData(0).set(float32);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(analyser);

    const now = ctx.currentTime;
    const startTime =
      nextStartTimeRef.current <= now ? now + 0.015 : nextStartTimeRef.current;
    source.start(startTime);
    nextStartTimeRef.current = startTime + buffer.duration;

    activeSourcesRef.current.add(source);
    if (mountedRef.current) setIsAiSpeaking(true);

    source.onended = () => {
      activeSourcesRef.current.delete(source);
      if (activeSourcesRef.current.size === 0 && mountedRef.current) {
        setIsAiSpeaking(false);
        setAiLevel(0);
        if (phaseRef.current === 'finishing') {
          window.setTimeout(() => {
            if (
              phaseRef.current === 'finishing' &&
              activeSourcesRef.current.size === 0
            ) {
              completeAndExit();
            }
          }, 900);
        }
      }
    };
  }, [completeAndExit]);

  useEffect(() => {
    mountedRef.current = true;
    startTimestampRef.current = Date.now();

    const timer = window.setInterval(() => {
      if (phaseRef.current === 'active' || phaseRef.current === 'finishing') {
        setElapsedSeconds(
          Math.floor((Date.now() - startTimestampRef.current) / 1000)
        );
      }
    }, 1000);

    let cancelled = false;

    async function initSession() {
      try {
        const outCtx = new AudioContext({ sampleRate: 24000 });
        const analyser = outCtx.createAnalyser();
        analyser.fftSize = 128;
        analyser.smoothingTimeConstant = 0.72;
        analyser.connect(outCtx.destination);
        outputCtxRef.current = outCtx;
        analyserRef.current = analyser;

        // Visualiser loop for AI output audio
        const freqData = new Uint8Array(analyser.frequencyBinCount);
        const tickVisualizer = () => {
          if (!mountedRef.current) return;
          if (activeSourcesRef.current.size > 0 && analyserRef.current) {
            analyserRef.current.getByteFrequencyData(freqData);
            let sum = 0;
            for (let i = 0; i < freqData.length; i++) {
              sum += freqData[i];
            }
            const avg = sum / freqData.length / 255;
            setAiLevel(Math.min(1, avg * 1.9));
          } else {
            setAiLevel((prev) => (prev > 0.01 ? prev * 0.8 : 0));
          }
          rafRef.current = requestAnimationFrame(tickVisualizer);
        };
        rafRef.current = requestAnimationFrame(tickVisualizer);

        // Request microphone (gracefully handle denied permissions so user can still listen & type)
        let micStream: MediaStream | null = null;
        try {
          micStream = await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            },
          });
        } catch {
          if (!cancelled) {
            setMicPermissionDenied(true);
            isMutedRef.current = true;
            setIsMuted(true);
          }
        }

        if (cancelled) {
          micStream?.getTracks().forEach((t) => t.stop());
          return;
        }

        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const params = new URLSearchParams({
          teacher: teacherId,
          method: methodId,
          book: bookId,
        });
        const ws = new WebSocket(
          `${protocol}//${window.location.host}/ws/live?${params.toString()}`
        );
        wsRef.current = ws;

        ws.onopen = () => {
          if (micStream) {
            streamRef.current = micStream;
            const inCtx = new AudioContext({ sampleRate: 16000 });
            inputCtxRef.current = inCtx;
            const source = inCtx.createMediaStreamSource(micStream);
            const processor = inCtx.createScriptProcessor(4096, 1, 1);
            const silentGain = inCtx.createGain();
            silentGain.gain.value = 0;

            processor.onaudioprocess = (e) => {
              if (
                isMutedRef.current ||
                !wsRef.current ||
                wsRef.current.readyState !== WebSocket.OPEN ||
                phaseRef.current === 'ended'
              ) {
                setMicLevel(0);
                setIsUserSpeaking(false);
                return;
              }

              const input = e.inputBuffer.getChannelData(0);
              let sumSq = 0;
              for (let i = 0; i < input.length; i++) {
                sumSq += input[i] * input[i];
              }
              const rms = Math.sqrt(sumSq / input.length);
              const normalized = Math.min(1, rms * 5.5);
              setMicLevel(normalized);
              setIsUserSpeaking(normalized > 0.08);

              const base64 = downsampleToInt16Base64(
                input,
                inCtx.sampleRate,
                16000
              );
              wsRef.current.send(
                JSON.stringify({ type: 'audio', data: base64 })
              );
            };

            source.connect(processor);
            processor.connect(silentGain);
            silentGain.connect(inCtx.destination);
            processorRef.current = processor;
          }
        };

        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data as string) as {
              type: string;
              data?: string;
              text?: string;
              finished?: boolean;
              level?: string;
              message?: string;
            };

            if (msg.type === 'ready') {
              updatePhase('active');
            } else if (msg.type === 'audio' && msg.data) {
              playAudioChunk(msg.data);
            } else if (msg.type === 'interrupted') {
              stopAllPlayback();
            } else if (msg.type === 'input_transcript' && msg.text) {
              appendTranscript('student', msg.text, Boolean(msg.finished));
            } else if (msg.type === 'output_transcript' && msg.text) {
              appendTranscript('teacher', msg.text, Boolean(msg.finished));
            } else if (msg.type === 'turn_complete') {
              activeTeacherTurnIdRef.current = null;
              if (
                phaseRef.current === 'finishing' &&
                activeSourcesRef.current.size === 0
              ) {
                window.setTimeout(() => {
                  if (
                    phaseRef.current === 'finishing' &&
                    activeSourcesRef.current.size === 0
                  ) {
                    completeAndExit();
                  }
                }, 800);
              }
            } else if (msg.type === 'level' && msg.level) {
              const lvl = msg.level as CefrLevel;
              detectedLevelRef.current = lvl;
              setDetectedLevel(lvl);
            } else if (msg.type === 'error') {
              setErrorMsg(
                msg.message || 'Voice connection error. Please try again.'
              );
              updatePhase('error');
            } else if (msg.type === 'closed') {
              if (phaseRef.current === 'finishing') {
                completeAndExit();
              }
            }
          } catch {
            // ignore malformed frames
          }
        };

        ws.onerror = () => {
          if (phaseRef.current !== 'ended' && mountedRef.current) {
            setErrorMsg('ხმოვანი კავშირი გაწყდა. გთხოვთ სცადოთ ხელახლა.');
            updatePhase('error');
          }
        };
      } catch (err) {
        if (mountedRef.current) {
          setErrorMsg(
            err instanceof Error
              ? err.message
              : 'მიკროფონთან ან სერვერთან დაკავშირება ვერ მოხერხდა.'
          );
          updatePhase('error');
        }
      }
    }

    initSession();

    return () => {
      cancelled = true;
      mountedRef.current = false;
      window.clearInterval(timer);
      cleanupResources();
    };
  }, [
    appendTranscript,
    bookId,
    cleanupResources,
    methodId,
    playAudioChunk,
    stopAllPlayback,
    teacherId,
    updatePhase,
  ]);

  const toggleMute = useCallback(() => {
    if (micPermissionDenied) return;
    if (outputCtxRef.current?.state === 'suspended') {
      outputCtxRef.current.resume().catch(() => {});
    }
    if (inputCtxRef.current?.state === 'suspended') {
      inputCtxRef.current.resume().catch(() => {});
    }
    const nextMuted = !isMutedRef.current;
    isMutedRef.current = nextMuted;
    setIsMuted(nextMuted);
    if (nextMuted) {
      setMicLevel(0);
      setIsUserSpeaking(false);
    }
  }, [micPermissionDenied]);

  const sendTextMessage = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
        return;
      }
      if (outputCtxRef.current?.state === 'suspended') {
        outputCtxRef.current.resume().catch(() => {});
      }
      appendTranscript('student', trimmed, true);
      wsRef.current.send(JSON.stringify({ type: 'text', text: trimmed }));
    },
    [appendTranscript]
  );

  const finishLesson = useCallback(() => {
    if (phaseRef.current === 'finishing' || phaseRef.current === 'ended') {
      return;
    }
    if (phaseRef.current === 'error' || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      completeAndExit();
      return;
    }

    updatePhase('finishing');
    isMutedRef.current = true;
    setIsMuted(true);
    setMicLevel(0);
    setIsUserSpeaking(false);

    wsRef.current.send(JSON.stringify({ type: 'finish' }));

    // Safety timeout so the user is never stuck waiting if network stalls
    finishFallbackTimerRef.current = window.setTimeout(() => {
      if (phaseRef.current === 'finishing') {
        completeAndExit();
      }
    }, 18000);
  }, [completeAndExit, updatePhase]);

  const skipFarewellAndFinishNow = useCallback(() => {
    completeAndExit();
  }, [completeAndExit]);

  return {
    phase,
    errorMsg,
    micPermissionDenied,
    isMuted,
    isAiSpeaking,
    isUserSpeaking,
    aiLevel,
    micLevel,
    detectedLevel,
    transcript,
    elapsedSeconds,
    toggleMute,
    sendTextMessage,
    finishLesson,
    skipFarewellAndFinishNow,
  };
}
