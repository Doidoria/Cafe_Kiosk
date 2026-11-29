/**
 * 음원 파일 없이 Web Audio API로 알림음을 만든다.
 * 브라우저는 사용자가 한 번이라도 클릭해야 소리를 낼 수 있어서, 클릭 시 unlockAudio를 호출해 둔다.
 */
let ctx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  return ctx;
}

export function unlockAudio(): void {
  const audio = getContext();
  if (audio?.state === "suspended") void audio.resume();
}

/** 딩동 두 음 */
export function playNewOrderChime(): void {
  const audio = getContext();
  if (!audio || audio.state !== "running") return;

  const now = audio.currentTime;
  [
    { freq: 880, start: 0 },
    { freq: 660, start: 0.18 },
  ].forEach(({ freq, start }) => {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, now + start);
    gain.gain.exponentialRampToValueAtTime(0.3, now + start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + start + 0.35);
    osc.connect(gain).connect(audio.destination);
    osc.start(now + start);
    osc.stop(now + start + 0.4);
  });
}
