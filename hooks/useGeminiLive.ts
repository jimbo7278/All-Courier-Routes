import { useState, useRef, useCallback, useEffect } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { ConnectionState, AudioVolume } from '../types';
import { createPcmBlob, decode, decodeAudioData } from '../utils/audioUtils';

// Gemini Live API configuration
const MODEL_NAME = 'gemini-2.5-flash-native-audio-preview-09-2025';
const SYSTEM_INSTRUCTION = `You are "RouteBot", a specialized logistics assistant helping a delivery driver start their shift.
Your goal is to guide them through the following procedure efficiently and accurately:
1. Log into main computer.
2. Check emails.
3. Print route sheet.
4. Log into scanner phone.
5. Scan bar code for the route (located on shelf with route sheet).
6. Verify location on cork board (should say "interpath 1" -> "Portland 1").
7. Scan all packages for delivery.

Be concise, clear, and professional. Speak like a helpful co-worker. If they seem stuck, offer the next step. Keep responses relatively short to facilitate real-time interaction.`;

interface UseGeminiLiveProps {
  onVolumeChange?: (volume: AudioVolume) => void;
}

export const useGeminiLive = ({ onVolumeChange }: UseGeminiLiveProps = {}) => {
  const [connectionState, setConnectionState] = useState<ConnectionState>(ConnectionState.DISCONNECTED);
  const [error, setError] = useState<string | null>(null);

  // Audio Contexts and Nodes
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const inputSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const outputGainNodeRef = useRef<GainNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  
  // Session management
  const aiClientRef = useRef<GoogleGenAI | null>(null);
  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  const sessionRef = useRef<any>(null); // To hold the resolved session

  const disconnect = useCallback(() => {
    // Close session
    if (sessionRef.current) {
      // There isn't a documented close() on the session object in the provided snippets, 
      // but typically we stop sending data and close contexts. 
      // The snippet mentions "onclose" callback but not an explicit close method on session.
      // However, we can stop the audio processing to effectively "disconnect" from the client side.
      sessionRef.current = null;
    }
    sessionPromiseRef.current = null;

    // Stop input processing
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }
    if (inputSourceRef.current) {
      inputSourceRef.current.disconnect();
      inputSourceRef.current = null;
    }
    if (inputAudioContextRef.current) {
      inputAudioContextRef.current.close();
      inputAudioContextRef.current = null;
    }

    // Stop output processing
    activeSourcesRef.current.forEach(source => {
      try { source.stop(); } catch (e) { /* ignore */ }
    });
    activeSourcesRef.current.clear();
    
    if (outputAudioContextRef.current) {
      outputAudioContextRef.current.close();
      outputAudioContextRef.current = null;
    }

    setConnectionState(ConnectionState.DISCONNECTED);
  }, []);

  const connect = useCallback(async () => {
    try {
      setConnectionState(ConnectionState.CONNECTING);
      setError(null);

      // Initialize GoogleGenAI
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      aiClientRef.current = ai;

      // Setup Audio Contexts
      // Input: 16kHz for Gemini
      const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      inputAudioContextRef.current = inputCtx;
      
      // Output: 24kHz for Gemini
      const outputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      outputAudioContextRef.current = outputCtx;
      outputGainNodeRef.current = outputCtx.createGain();
      outputGainNodeRef.current.connect(outputCtx.destination);

      // Get Microphone Access
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      // Establish Live Connection
      const sessionPromise = ai.live.connect({
        model: MODEL_NAME,
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
          },
          systemInstruction: SYSTEM_INSTRUCTION,
        },
        callbacks: {
          onopen: () => {
            console.log("Gemini Live Session Opened");
            setConnectionState(ConnectionState.CONNECTED);
            
            // Start Audio Stream
            const source = inputCtx.createMediaStreamSource(stream);
            inputSourceRef.current = source;
            
            // Use ScriptProcessor for raw PCM access (bufferSize, inputChannels, outputChannels)
            const scriptProcessor = inputCtx.createScriptProcessor(4096, 1, 1);
            processorRef.current = scriptProcessor;

            scriptProcessor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              
              // Simple volume calculation for visualization
              let sum = 0;
              for(let i=0; i<inputData.length; i++) sum += inputData[i] * inputData[i];
              const rms = Math.sqrt(sum / inputData.length);
              if (onVolumeChange) {
                 // Mocking output volume here since we don't analyze output buffer directly in this simplified hook
                 onVolumeChange({ input: rms, output: 0 }); 
              }

              const pcmBlob = createPcmBlob(inputData);
              
              // Send to Gemini
              if (sessionPromiseRef.current) {
                sessionPromiseRef.current.then(session => {
                  session.sendRealtimeInput({ media: pcmBlob });
                }).catch(err => {
                  console.error("Error sending input:", err);
                });
              }
            };

            source.connect(scriptProcessor);
            scriptProcessor.connect(inputCtx.destination); // Mute self? usually destination is speakers. 
            // Note: Connecting scriptProcessor to destination is needed for it to run in some browsers, 
            // but we might hear ourselves. To avoid echo, we can connect to a GainNode with 0 gain.
            const muteNode = inputCtx.createGain();
            muteNode.gain.value = 0;
            scriptProcessor.connect(muteNode);
            muteNode.connect(inputCtx.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            const serverContent = message.serverContent;

            // Handle Interruption
            if (serverContent?.interrupted) {
              console.log("Model interrupted");
              activeSourcesRef.current.forEach(src => {
                try { src.stop(); } catch(e) {}
              });
              activeSourcesRef.current.clear();
              nextStartTimeRef.current = 0;
              return;
            }

            // Handle Audio Output
            const base64Audio = serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (base64Audio && outputAudioContextRef.current) {
              const ctx = outputAudioContextRef.current;
              // Ensure we schedule ahead
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);

              try {
                const audioBuffer = await decodeAudioData(
                  decode(base64Audio),
                  ctx,
                  24000,
                  1
                );

                const source = ctx.createBufferSource();
                source.buffer = audioBuffer;
                source.connect(outputGainNodeRef.current!);
                
                source.start(nextStartTimeRef.current);
                nextStartTimeRef.current += audioBuffer.duration;
                
                activeSourcesRef.current.add(source);
                source.onended = () => {
                  activeSourcesRef.current.delete(source);
                };
              } catch (decodeErr) {
                console.error("Error decoding audio:", decodeErr);
              }
            }
          },
          onclose: (e) => {
            console.log("Session closed", e);
            disconnect();
          },
          onerror: (e) => {
            console.error("Session error", e);
            setError("Connection error occurred. Please try again.");
            disconnect();
          }
        }
      });

      sessionPromiseRef.current = sessionPromise;
      sessionPromise.then(sess => {
        sessionRef.current = sess;
      });

    } catch (err: any) {
      console.error("Connection failed:", err);
      setError(err.message || "Failed to connect to microphone or API.");
      setConnectionState(ConnectionState.ERROR);
    }
  }, [disconnect, onVolumeChange]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  return {
    connectionState,
    error,
    connect,
    disconnect,
  };
};
