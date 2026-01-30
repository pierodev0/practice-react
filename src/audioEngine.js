import * as Tone from 'tone';

class AudioEngine {
  constructor() {
    this.synth = null;
    this.loop = null;
    this.isInitialized = false;
    this.beatCount = 0;
  }

  async init() {
    if (this.isInitialized) return;
    await Tone.start();
    
    // Sintetizador optimizado para sonido de metrónomo (tick corto)
    this.synth = new Tone.MembraneSynth({
      pitchDecay: 0.008,
      octaves: 2,
      oscillator: { type: 'sine' },
      envelope: { attack: 0.001, decay: 0.1, sustain: 0, release: 0.1 }
    }).toDestination();

    // Loop infinito de negras (4n)
    this.loop = new Tone.Loop((time) => {
      // Acento en el primer tiempo (High tick)
      if (this.beatCount % 4 === 0) {
        this.synth.triggerAttackRelease('C4', '32n', time, 1);
      } else {
        this.synth.triggerAttackRelease('G3', '32n', time, 0.6);
      }
      this.beatCount++;
    }, '4n');

    this.isInitialized = true;
  }

  setBpm(bpm) {
    Tone.Transport.bpm.value = bpm;
  }

  start() {
    if (!this.isInitialized) this.init();
    this.beatCount = 0;
    Tone.Transport.start();
    this.loop.start(0);
  }

  stop() {
    Tone.Transport.stop();
    if(this.loop) this.loop.stop();
    this.beatCount = 0;
  }

  mute(shouldMute) {
    Tone.Destination.mute = shouldMute;
  }

  playBell() {
    // Sonido simple de campana al finalizar
    const bell = new Tone.MetalSynth({
      harmonicity: 12, resonance: 800, modulationIndex: 20,
      envelope: { decay: 1.4 }, volume: -10
    }).toDestination();
    bell.triggerAttackRelease("C5", "8n");
  }
}

export const audioEngine = new AudioEngine();