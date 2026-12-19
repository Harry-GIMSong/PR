// 효과음·배경음악(WebAudio로 직접 합성)과 동물 이름 읽어주기(음성 합성)
let ac = null, master = null, muted = localStorage.getItem('kkoma-mute') === '1';

export function unlockAudio() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain();
    master.gain.value = muted ? 0 : 0.7;
    master.connect(ac.destination);
  }
  if (ac.state === 'suspended') ac.resume();
}
export function isMuted() { return muted; }
export function setMuted(m) {
  muted = m;
  localStorage.setItem('kkoma-mute', m ? '1' : '0');
  if (master) master.gain.value = m ? 0 : 0.7;
  if (m) speechSynthesis?.cancel();
}

function tone(freq, start, dur, type = 'sine', vol = 0.25, slideTo) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, start);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(vol, start + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g); g.connect(master);
  o.start(start); o.stop(start + dur + 0.05);
}
let noiseBuf = null;
function noise(start, dur, vol, filterType, freq, freqTo) {
  if (!noiseBuf) {
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = ac.createBufferSource(); s.buffer = noiseBuf;
  const f = ac.createBiquadFilter(); f.type = filterType; f.frequency.setValueAtTime(freq, start);
  if (freqTo) f.frequency.exponentialRampToValueAtTime(freqTo, start + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(vol, start); g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  s.connect(f); f.connect(g); g.connect(master);
  s.start(start); s.stop(start + dur + 0.05);
}

export function sfx(name, arg = 0) {
  if (!ac || muted) return;
  const t = ac.currentTime;
  switch (name) {
    case 'coin': { const up = Math.min(arg, 10) * 40; tone(988 + up, t, 0.08, 'square', 0.08); tone(1319 + up, t + 0.07, 0.18, 'square', 0.08); break; }
    case 'treasure': [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, t + i * 0.07, 0.25, 'triangle', 0.18)); break;
    case 'cannon': noise(t, 0.45, 0.6, 'lowpass', 900, 120); tone(110, t, 0.3, 'sine', 0.5, 40); break;
    case 'boom': noise(t, 0.5, 0.5, 'lowpass', 1600, 200); tone(180, t, 0.25, 'triangle', 0.3, 60); break;
    case 'bump': tone(140, t, 0.25, 'sine', 0.5, 60); noise(t, 0.2, 0.25, 'lowpass', 500); break;
    case 'splash': noise(t, 0.6, 0.25, 'bandpass', 1800, 500); break;
    case 'boost': tone(300, t, 0.5, 'sawtooth', 0.12, 1200); noise(t, 0.5, 0.15, 'highpass', 1500); break;
    case 'roar': { const low = arg > 0.8; tone(low ? 90 : 160, t, 1.1, 'sawtooth', 0.25, low ? 55 : 90); tone(low ? 93 : 166, t, 1.1, 'sawtooth', 0.2, low ? 50 : 85); noise(t, 1.0, 0.35, 'lowpass', 700, 200); break; }
    case 'friend': [784, 988, 1175, 1568].forEach((f, i) => tone(f, t + i * 0.09, 0.22, 'triangle', 0.16)); break;
    case 'tick': tone(660, t, 0.15, 'square', 0.12); break;
    case 'go': tone(1320, t, 0.4, 'square', 0.14); tone(990, t, 0.4, 'square', 0.1); break;
    case 'ding': tone(1175, t, 0.15, 'sine', 0.2); tone(1568, t + 0.12, 0.3, 'sine', 0.2); break;
    case 'fanfare': [523, 523, 659, 784, 0, 659, 784, 1047].forEach((f, i) => f && tone(f, t + i * 0.13, 0.3, 'square', 0.1)); break;
  }
}

// 신나는 뱃노래 (단순 반복 멜로디)
const N = n => 440 * Math.pow(2, (n - 69) / 12);
const MEL = [72, 0, 76, 79, 77, 76, 74, 0, 71, 0, 74, 77, 76, 74, 72, 0, 72, 0, 76, 79, 81, 79, 77, 76, 74, 76, 77, 74, 72, 0, 0, 0];
const BASS = [48, 55, 52, 55, 43, 50, 47, 50, 48, 55, 52, 55, 41, 48, 43, 50];
export const music = (() => {
  let timer = null, step = 0, next = 0;
  const spb = 60 / 138 / 2;
  function tick() {
    if (!ac) return;
    while (next < ac.currentTime + 0.25) {
      if (!muted) {
        const m = MEL[step % MEL.length];
        if (m) tone(N(m), next, spb * 0.9, 'triangle', 0.06);
        if (step % 2 === 0) tone(N(BASS[(step / 2) % BASS.length]), next, spb * 1.6, 'sine', 0.09);
        if (step % 4 === 2) noise(next, 0.05, 0.05, 'highpass', 6000);
      }
      next += spb; step++;
    }
  }
  return {
    start() { if (!ac || timer) return; step = 0; next = ac.currentTime + 0.1; timer = setInterval(tick, 60); },
    stop() { clearInterval(timer); timer = null; },
  };
})();

// 동물 이름 읽어주기
let koVoice = null;
function pickVoice() { koVoice = speechSynthesis.getVoices().find(v => v.lang && v.lang.startsWith('ko')) || null; }
if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
export function speak(text) {
  if (muted || !('speechSynthesis' in window)) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ko-KR'; u.rate = 1.0; u.pitch = 1.3;
    if (koVoice) u.voice = koVoice;
    speechSynthesis.speak(u);
  } catch {}
}
