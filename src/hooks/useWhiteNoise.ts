import { useState, useRef, useEffect } from 'react';

type NoiseType = 'none' | 'rain' | 'cafe' | 'keyboard' | 'white';

export function useWhiteNoise() {
  const [activeNoise, setActiveNoise] = useState<NoiseType>('none');
  const audioCtxRef = useRef<AudioContext | null>(null);
  const generatorNodeRef = useRef<AudioBufferSourceNode | null>(null);

  useEffect(() => {
    return () => {
      stopNoise();
      if (audioCtxRef.current) {
        audioCtxRef.current.close();
      }
    };
  }, []);

  const initAudio = () => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume();
    }
  };

  const stopNoise = () => {
    if (generatorNodeRef.current) {
      try {
        generatorNodeRef.current.stop();
        generatorNodeRef.current.disconnect();
      } catch (e) {}
      generatorNodeRef.current = null;
    }
  };

  const playPinkNoise = () => {
    initAudio();
    stopNoise();
    const ctx = audioCtxRef.current!;
    const bufferSize = 2 * ctx.sampleRate;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    
    // Pink noise approximation for rain
    let b0, b1, b2, b3, b4, b5, b6;
    b0 = b1 = b2 = b3 = b4 = b5 = b6 = 0.0;
    for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        output[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
        output[i] *= 0.11; 
        b6 = white * 0.115926;
    }

    const node = ctx.createBufferSource();
    node.buffer = noiseBuffer;
    node.loop = true;
    
    // Lowpass filter for more muffled rain like sound
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1000;
    
    node.connect(filter);
    filter.connect(ctx.destination);
    node.start();
    generatorNodeRef.current = node;
  };

  const playBrownNoise = () => {
    initAudio();
    stopNoise();
    const ctx = audioCtxRef.current!;
    const bufferSize = 2 * ctx.sampleRate;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + (0.02 * white)) / 1.02;
        lastOut = output[i];
        output[i] *= 3.5; 
    }

    const node = ctx.createBufferSource();
    node.buffer = noiseBuffer;
    node.loop = true;
    
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 400; // Deep rumble like cafe background
    
    node.connect(filter);
    filter.connect(ctx.destination);
    node.start();
    generatorNodeRef.current = node;
  };

  const toggleNoise = (type: NoiseType) => {
    if (activeNoise === type || type === 'none') {
      stopNoise();
      setActiveNoise('none');
      return;
    }

    setActiveNoise(type);
    
    if (type === 'rain') {
      playPinkNoise();
    } else if (type === 'cafe') {
      playBrownNoise();
    } else if (type === 'white' || type === 'keyboard') {
      // Just white noise for others roughly
      initAudio();
      stopNoise();
      const ctx = audioCtxRef.current!;
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const node = ctx.createBufferSource();
      node.buffer = buffer;
      node.loop = true;
      const gain = ctx.createGain();
      gain.gain.value = 0.05;
      const filter = ctx.createBiquadFilter();
      filter.type = type === 'keyboard' ? 'highpass' : 'lowpass';
      filter.frequency.value = type === 'keyboard' ? 2000 : 800;
      node.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      node.start();
      generatorNodeRef.current = node;
    } else {
      stopNoise();
    }
  };

  return { activeNoise, toggleNoise };
}

