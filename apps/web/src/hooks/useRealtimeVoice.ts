import { useCallback, useEffect, useRef, useState } from "react";
import { createRealtimeSession } from "../lib/api";

export type VoiceTranscriptEntry = {
  id: string;
  role: "interviewer" | "candidate";
  content: string;
  partial?: boolean;
};

type VoiceStatus = "idle" | "connecting" | "connected" | "error";

type UseRealtimeVoiceResult = {
  status: VoiceStatus;
  error: string | null;
  transcript: VoiceTranscriptEntry[];
  start: () => Promise<void>;
  stop: () => void;
  isActive: boolean;
};

export function useRealtimeVoice(interviewId: string): UseRealtimeVoiceResult {
  const [status, setStatus] = useState<VoiceStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<VoiceTranscriptEntry[]>([]);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const dcRef = useRef<RTCDataChannel | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const interviewerEntryIdRef = useRef<string | null>(null);
  const interviewerTextRef = useRef<string>("");
  const startInFlightRef = useRef(false);

  const stop = useCallback(() => {
    startInFlightRef.current = false;

    const dc = dcRef.current;
    if (dc) {
      if (dc.readyState === "open" || dc.readyState === "connecting") {
        dc.close();
      }
      dcRef.current = null;
    }

    const pc = pcRef.current;
    if (pc) {
      pc.close();
      pcRef.current = null;
    }

    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;

    if (audioElRef.current) {
      audioElRef.current.srcObject = null;
      audioElRef.current = null;
    }

    interviewerEntryIdRef.current = null;
    interviewerTextRef.current = "";
    setStatus("idle");
  }, []);

  useEffect(() => () => stop(), [stop]);

  const handleDataChannelMessage = useCallback(
    (event: MessageEvent) => {
      try {
        const data = JSON.parse(String(event.data)) as {
          type?: string;
          delta?: string;
          transcript?: string;
        };

        if (data.type === "response.audio_transcript.delta" && data.delta) {
          // Accumulate the interviewer's in-progress response text.
          interviewerTextRef.current += data.delta;
          const text = interviewerTextRef.current.trim();
          setTranscript((prev) => {
            if (interviewerEntryIdRef.current) {
              const idCur = interviewerEntryIdRef.current;
              return prev.map((e) => (e.id === idCur ? { ...e, content: text, partial: true } : e));
            }
            const id = crypto.randomUUID();
            interviewerEntryIdRef.current = id;
            return [...prev, { id, role: "interviewer", content: text, partial: true }];
          });
        } else if (
          data.type === "response.audio_transcript.done" ||
          data.type === "response.audio_transcript.completed"
        ) {
          // Finalize the interviewer entry using the authoritative transcript when available.
          const finalText = (data.transcript ?? interviewerTextRef.current).trim();
          const idCur = interviewerEntryIdRef.current;
          setTranscript((prev) => {
            if (idCur) {
              return prev.map((e) => (e.id === idCur ? { ...e, content: finalText, partial: false } : e));
            }
            if (finalText) {
              return [...prev, { id: crypto.randomUUID(), role: "interviewer", content: finalText }];
            }
            return prev;
          });
          interviewerEntryIdRef.current = null;
          interviewerTextRef.current = "";
        } else if (
          data.type === "conversation.item.input_audio_transcription.completed" &&
          data.transcript
        ) {
          // Candidate transcription is always a new, independent final entry.
          const t = data.transcript.trim();
          if (t) {
            setTranscript((prev) => [...prev, { id: crypto.randomUUID(), role: "candidate", content: t }]);
          }
        }
      } catch {
        /* ignore non-JSON events */
      }
    },
    [],
  );

  const start = useCallback(async () => {
    if (startInFlightRef.current || pcRef.current) return;

    startInFlightRef.current = true;
    setError(null);
    setStatus("connecting");

    try {
      const session = await createRealtimeSession(interviewId);

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const pc = new RTCPeerConnection();
      pcRef.current = pc;

      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      const audioEl = document.createElement("audio");
      audioEl.autoplay = true;
      audioElRef.current = audioEl;
      pc.ontrack = (e) => {
        audioEl.srcObject = e.streams[0] ?? null;
      };

      const dc = pc.createDataChannel("oai-events");
      dcRef.current = dc;
      dc.addEventListener("message", handleDataChannelMessage);

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      const sdpResponse = await fetch("https://api.openai.com/v1/realtime/calls", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${session.clientSecret}`,
            "Content-Type": "application/sdp",
          },
          body: offer.sdp,
        },
      );

      if (!sdpResponse.ok) {
        throw new Error(`Realtime connection failed (${sdpResponse.status})`);
      }

      const answerSdp = await sdpResponse.text();
      await pc.setRemoteDescription({ type: "answer", sdp: answerSdp });

      setStatus("connected");
    } catch (err) {
      stop();
      const message =
        err instanceof Error ? err.message : "Failed to start voice interview";
      setError(message);
      setStatus("error");
    } finally {
      startInFlightRef.current = false;
    }
  }, [handleDataChannelMessage, interviewId, stop]);

  return {
    status,
    error,
    transcript,
    start,
    stop,
    isActive: status === "connecting" || status === "connected",
  };
}
