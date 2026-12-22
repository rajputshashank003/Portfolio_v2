// Typewriter sounds, made from short noise bursts and damped tones. There are no audio files: the reference recordings
// are silent. Every buffer is built once, so no key press has to wait for one.
const RATE = 44100;
type Draw = (data: Float32Array, random: () => number) => void;
export type SoundName = 'strike' | 'dull' | 'space' | 'back' | 'feed' | 'bell' | 'lamp';

const LEVEL: Record<SoundName, number> = { strike: 0.55, dull: 0.6, space: 0.5, back: 0.42, feed: 0.45, bell: 0.14, lamp: 0.45 };

const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const tone = (data: Float32Array, at: number, from: number, to: number, decay: number, gain: number, attack = 0.0004) => {
    let phase = 0;
    for (let i = Math.floor(at * RATE); i < data.length; i += 1) {
        const t = i / RATE - at;
        const level = Math.exp(-t / decay);
        if (level < 0.0008) break;
        phase += (2 * Math.PI * (to + (from - to) * Math.exp(-t / 0.012))) / RATE;
        data[i] += Math.sin(phase) * gain * level * Math.min(1, t / attack);
    }
};

// Noise through a resonant band-pass filter: the "tick" and "thud" of metal and rubber.
const burst = (data: Float32Array, random: () => number, at: number, pitch: number, focus: number, decay: number, gain: number) => {
    const step = 2 * Math.sin((Math.PI * pitch) / RATE);
    let low = 0;
    let band = 0;
    for (let i = Math.floor(at * RATE); i < data.length; i += 1) {
        const t = i / RATE - at;
        if (t > decay * 9) break;
        band += step * (random() * 2 - 1 - low - band / focus);
        low += step * band;
        data[i] += band * gain * Math.exp(-t / decay) * Math.min(1, t / 0.0003);
    }
};

const build = (seconds: number, seed: number, draw: Draw) => {
    const data = new Float32Array(Math.ceil(seconds * RATE));
    draw(data, seeded(seed));
    const peak = data.reduce((top, value) => Math.max(top, Math.abs(value)), 0) || 1;
    const buffer = new AudioBuffer({ length: data.length, sampleRate: RATE });
    buffer.getChannelData(0).set(data.map((value) => value / peak));
    return buffer;
};

const strike = (seed: number) => build(0.19, seed, (data, random) => {
    const v = 0.94 + random() * 0.12;
    const settle = 0.036 + random() * 0.012;
    tone(data, 0, 190 * v, 92 * v, 0.015, 0.55);
    burst(data, random, 0, 430 * v, 1.1, 0.02, 0.42);
    burst(data, random, 0.0015, 2500 * v, 0.8, 0.0062, 1.15);
    burst(data, random, 0.0015, 6200, 0.7, 0.0028, 0.5);
    [[1180, 0.022, 0.17], [2230, 0.016, 0.15], [3470, 0.011, 0.1], [5120, 0.007, 0.06]]
        .forEach(([pitch, decay, gain]) => tone(data, 0.0012, pitch * v * (0.975 + random() * 0.05), pitch * v, decay, gain));
    burst(data, random, settle, 3200 * v, 2, 0.0032, 0.32);
});

const dull = (seed: number) => build(0.19, seed, (data, random) => {
    tone(data, 0, 180, 88, 0.015, 0.55);
    burst(data, random, 0.0015, 1500, 0.8, 0.0062, 0.9);
    tone(data, 0.012, 120, 70, 0.03, 0.5);
    burst(data, random, 0.02, 900, 1.4, 0.01, 0.5);
});

const space = (seed: number) => build(0.2, seed, (data, random) => {
    const v = 0.95 + random() * 0.1;
    tone(data, 0, 135 * v, 72 * v, 0.024, 0.62);
    burst(data, random, 0, 310 * v, 1, 0.03, 0.55);
    burst(data, random, 0.001, 1150 * v, 0.9, 0.009, 0.45);
    burst(data, random, 0.045, 2500 * v, 1.8, 0.004, 0.26);
});

const back = () => build(0.14, 51, (data, random) => {
    burst(data, random, 0, 2100, 1.4, 0.005, 0.55);
    tone(data, 0, 150, 95, 0.012, 0.3);
    burst(data, random, 0.03, 2900, 2, 0.0035, 0.42);
    burst(data, random, 0.034, 1500, 0.8, 0.02, 0.12);
});

// Carriage return: a run of ratchet teeth, then the carriage stops against its end.
const feed = () => build(0.34, 77, (data, random) => {
    burst(data, random, 0, 800, 0.7, 0.07, 0.3);
    for (let i = 0; i < 11; i += 1) {
        const at = 0.012 + 0.15 * (i / 10) ** 1.15;
        burst(data, random, at, 2700 + random() * 600, 2.4, 0.0028, 0.42);
        tone(data, at, 1700 + random() * 200, 1650, 0.005, 0.06);
    }
    tone(data, 0.18, 165, 70, 0.03, 0.8);
    burst(data, random, 0.18, 520, 1, 0.026, 0.62);
    burst(data, random, 0.181, 2300, 0.9, 0.006, 0.6);
});

const bell = () => build(1.1, 9, (data) => {
    [[2349, 0.42, 0.3], [4720, 0.24, 0.13], [6890, 0.13, 0.07]].forEach(([pitch, decay, gain]) => tone(data, 0, pitch, pitch, decay, gain, 0.0008));
});

const lamp = () => build(0.09, 23, (data, random) => {
    burst(data, random, 0, 1900, 1.2, 0.0035, 0.5);
    burst(data, random, 0.013, 3100, 1.4, 0.004, 0.85);
    tone(data, 0.013, 320, 210, 0.012, 0.35);
});

export const createSound = () => {
    let context: AudioContext | null = null;
    let output: AudioNode | null = null;
    let buffers: Record<SoundName, AudioBuffer[]> | null = null;
    let muted = false;
    let previous = -1;

    // Takes about 90 ms, so it is done once after the page loads instead of at the first key. Until the visitor presses
    // something the browser keeps it silent, and Chrome says so with a warning in the console.
    const open = () => {
        if (muted || context || typeof AudioContext === 'undefined') return;
        buffers = {
            strike: Array.from({ length: 8 }, (_, i) => strike(101 + i * 17)),
            dull: [dull(907), dull(911)],
            space: [space(301), space(307), space(311)],
            back: [back()],
            feed: [feed()],
            bell: [bell()],
            lamp: [lamp()],
        };
        context = new AudioContext({ latencyHint: 'interactive' });
        const limiter = new DynamicsCompressorNode(context, { threshold: -9, ratio: 12, attack: 0.002, release: 0.08 });
        limiter.connect(context.destination);
        output = limiter;
    };

    // Browsers only allow sound after a tap or a key press, and phones can suspend it again at any time.
    const wake = () => {
        open();
        if (!muted && context && context.state !== 'running') void context.resume().catch(() => {});
    };

    const play = (name: SoundName, pan = 0) => {
        if (muted || !context || !output || !buffers) return;
        const choices = buffers[name];
        let index = Math.floor(Math.random() * choices.length);
        if (choices.length > 1 && index === previous) index = (index + 1) % choices.length;
        previous = index;
        const steady = name === 'bell';
        const source = new AudioBufferSourceNode(context, { buffer: choices[index], playbackRate: steady ? 1 : 0.965 + Math.random() * 0.07 });
        const level = new GainNode(context, { gain: LEVEL[name] * (steady ? 1 : 0.86 + Math.random() * 0.28) });
        const side = new StereoPannerNode(context, { pan: Math.max(-0.35, Math.min(0.35, pan * 0.35)) });
        source.connect(level).connect(side).connect(output);
        source.start();
    };

    return {
        open,
        wake,
        play,
        setMuted: (value: boolean) => {
            muted = value;
        },
        close: () => void context?.close().catch(() => {}),
    };
};
