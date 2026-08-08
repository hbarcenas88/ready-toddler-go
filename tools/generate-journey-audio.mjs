import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { SOUND } from "../src/config.js";

const sampleRate = 44_100;
const root = resolve(import.meta.dirname, "..");

function envelope(position, duration, attack = 0.03, release = 0.24) {
  if (position < 0 || position > duration) return 0;
  if (position < attack) return position / attack;
  if (position > duration - release) return Math.max(0, (duration - position) / release);
  return 1;
}

function addTone(samples, start, duration, frequency, gain, type = "sine") {
  const first = Math.max(0, Math.floor(start * sampleRate));
  const last = Math.min(samples.length, Math.ceil((start + duration) * sampleRate));
  for (let index = first; index < last; index += 1) {
    const time = index / sampleRate;
    const phase = 2 * Math.PI * frequency * (time - start);
    const wave = type === "triangle"
      ? (2 / Math.PI) * Math.asin(Math.sin(phase))
      : type === "softSquare"
        ? Math.tanh(2.2 * Math.sin(phase))
        : Math.sin(phase);
    samples[index] += wave * gain * envelope(time - start, duration);
  }
}

function addSweep(samples, start, duration, from, to, gain) {
  const first = Math.max(0, Math.floor(start * sampleRate));
  const last = Math.min(samples.length, Math.ceil((start + duration) * sampleRate));
  for (let index = first; index < last; index += 1) {
    const time = index / sampleRate;
    const local = time - start;
    const frequency = from + ((to - from) * (local / duration));
    samples[index] += Math.sin(2 * Math.PI * frequency * local) * gain * envelope(local, duration, 0.05, 0.18);
  }
}

function addFriendlyPhrase(samples, start, key = 0) {
  const melody = key === 0 ? [523.25, 659.25, 783.99] : key === 1 ? [587.33, 698.46, 880] : [659.25, 783.99, 987.77];
  melody.forEach((frequency, index) => {
    const at = start + (index * 0.3);
    addTone(samples, at, 0.34, frequency, 0.23, "triangle");
    addTone(samples, at, 0.28, frequency / 2, 0.09, "sine");
  });
}

function addCompletionSequence(samples, key = 0) {
  for (let index = 0; index < SOUND.audioPlan.completion.calls; index += 1) {
    addFriendlyPhrase(
      samples,
      0.2 + (index * SOUND.audioPlan.completion.phraseSpacingMs / 1000),
      (key + index) % 3
    );
  }
}

function addDinosaurStartCall(samples, start) {
  addSweep(samples, start, 0.48, 170, 240, 0.22);
  addTone(samples, start + 0.12, 0.34, 220, 0.16, "softSquare");
}

function addAirplaneStartCall(samples, start) {
  addTone(samples, start, 0.46, 110, 0.18, "softSquare");
  addSweep(samples, start + 0.06, 0.4, 190, 470, 0.14);
}

function render(durationMs, compose) {
  const samples = new Float32Array(Math.ceil((durationMs / 1000) * sampleRate));
  compose(samples);
  const peak = samples.reduce((value, sample) => Math.max(value, Math.abs(sample)), 0) || 1;
  const pcm = Buffer.alloc(samples.length * 2);
  samples.forEach((sample, index) => pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, sample / peak * 0.72)) * 32767), index * 2));
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVEfmt ", 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

function write(relativePath, durationMs, compose) {
  const destination = resolve(root, relativePath);
  mkdirSync(dirname(destination), { recursive: true });
  writeFileSync(destination, render(durationMs, compose));
}

write("assets/sounds/timers/complete-friendly.wav", SOUND.audioPlan.completion.durationMs, (samples) => {
  addCompletionSequence(samples, 0);
});

write("assets/sounds/journeys/dinosaur/start.wav", 1450, (samples) => {
  for (let index = 0; index < SOUND.audioPlan.dinosaurStart.calls; index += 1) {
    addDinosaurStartCall(samples, 0.05 + (index * 0.68));
  }
});
write("assets/sounds/journeys/dinosaur/progress.wav", 720, (samples) => {
  addTone(samples, 0.05, 0.28, 329.63, 0.2, "triangle");
  addTone(samples, 0.35, 0.25, 392, 0.18, "triangle");
});
write("assets/sounds/journeys/dinosaur/complete.wav", SOUND.audioPlan.completion.durationMs, (samples) => {
  addSweep(samples, 0.15, 0.85, 150, 260, 0.16);
  addCompletionSequence(samples, 0);
});

write("assets/sounds/journeys/airplane/start.wav", 1450, (samples) => {
  for (let index = 0; index < SOUND.audioPlan.airplaneStart.calls; index += 1) {
    addAirplaneStartCall(samples, 0.05 + (index * 0.68));
  }
});
write("assets/sounds/journeys/airplane/progress.wav", 860, (samples) => {
  addSweep(samples, 0.05, 0.7, 390, 620, 0.18);
  addTone(samples, 0.25, 0.45, 196, 0.09, "sine");
});
write("assets/sounds/journeys/airplane/complete.wav", SOUND.audioPlan.completion.durationMs, (samples) => {
  addSweep(samples, 0.15, 0.95, 520, 250, 0.14);
  addCompletionSequence(samples, 1);
});

write("assets/sounds/journeys/lion/start.wav", 1050, (samples) => {
  addTone(samples, 0.08, 0.75, 196, 0.18, "sine");
  addTone(samples, 0.18, 0.65, 293.66, 0.12, "triangle");
});
write("assets/sounds/journeys/lion/stage-regulating.wav", 880, (samples) => {
  addSweep(samples, 0.06, 0.68, 330, 262, 0.15);
});
write("assets/sounds/journeys/lion/stage-calm.wav", 880, (samples) => {
  addTone(samples, 0.08, 0.65, 261.63, 0.18, "sine");
  addTone(samples, 0.18, 0.55, 329.63, 0.1, "triangle");
});
write("assets/sounds/journeys/lion/stage-happy.wav", 880, (samples) => {
  addTone(samples, 0.08, 0.3, 329.63, 0.17, "triangle");
  addTone(samples, 0.4, 0.3, 392, 0.17, "triangle");
});
write("assets/sounds/journeys/lion/complete.wav", 5050, (samples) => {
  addTone(samples, 0.15, 0.8, 196, 0.13, "sine");
  addFriendlyPhrase(samples, 1.25, 0);
  addFriendlyPhrase(samples, 3.05, 1);
});
