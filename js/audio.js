// 灵音引擎 - 零依赖 Web Audio API 修仙古风背景音乐（古琴/幽笛/战鼓）+ 动作打击音效
(function (global) {
  'use strict';

  // D 羽调五声音阶频率（幽玄古风修仙氛围：D / F / G / A / C）
  const MELODY_IDLE = [
    293.66, 349.23, 440.0, 392.0, 349.23, 293.66, 261.63, 293.66,
    440.0, 523.25, 587.33, 523.25, 440.0, 392.0, 349.23, 329.63
  ];
  const MELODY_BOSS = [
    293.66, 440.0, 349.23, 523.25, 440.0, 587.33, 523.25, 440.0,
    392.0, 440.0, 349.23, 293.66, 261.63, 349.23, 392.0, 293.66
  ];

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.enabled = true;
      this.lastPlay = {};
      this.bgmStarted = false;
      this.bossMode = false;
      this.masterGain = null;
      this.bgmGain = null;
      this.sfxGain = null;
      this.bgmTimer = null;
      this.stepIdx = 0;
      this.droneOsc1 = null;
      this.droneOsc2 = null;
    }

    init() {
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
          this.masterGain = this.ctx.createGain();
          this.masterGain.gain.value = this.enabled ? 1 : 0;
          this.masterGain.connect(this.ctx.destination);

          this.bgmGain = this.ctx.createGain();
          this.bgmGain.gain.value = 0.42;
          this.bgmGain.connect(this.masterGain);

          this.sfxGain = this.ctx.createGain();
          this.sfxGain.gain.value = 1.0;
          this.sfxGain.connect(this.masterGain);
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (this.ctx && !this.bgmStarted) {
        this.startBgm();
      }
    }

    setEnabled(flag) {
      this.enabled = !!flag;
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.enabled ? 1 : 0, this.ctx.currentTime, 0.04);
      }
      if (this.enabled) this.init();
    }

    setBossMode(isBoss) {
      this.bossMode = !!isBoss;
    }

    startBgm() {
      if (!this.ctx || this.bgmStarted) return;
      this.bgmStarted = true;

      // 1. 幽玄古潭低频氛围长音（D2 + A2 柔和雾气铺底）
      const droneFilter = this.ctx.createBiquadFilter();
      droneFilter.type = 'lowpass';
      droneFilter.frequency.value = 260;
      const droneGain = this.ctx.createGain();
      droneGain.gain.value = 0.14;
      droneFilter.connect(droneGain);
      droneGain.connect(this.bgmGain);

      const d1 = this.ctx.createOscillator();
      d1.type = 'sine';
      d1.frequency.value = 73.42; // D2
      const d2 = this.ctx.createOscillator();
      d2.type = 'triangle';
      d2.frequency.value = 110.0; // A2
      d1.connect(droneFilter);
      d2.connect(droneFilter);
      d1.start();
      d2.start();
      this.droneOsc1 = d1;
      this.droneOsc2 = d2;

      // 2. 五声古琴拨弦 + 幽笛长音 + Boss 战鼓循环调度
      const tick = () => {
        if (this.ctx && this.ctx.state === 'running' && this.enabled) {
          this.playBgmStep();
        }
        const interval = this.bossMode ? 330 : 480;
        this.bgmTimer = setTimeout(tick, interval);
      };
      this.bgmTimer = setTimeout(tick, 180);
    }

    playBgmStep() {
      const t = this.ctx.currentTime;
      const seq = this.bossMode ? MELODY_BOSS : MELODY_IDLE;
      const idx = this.stepIdx % seq.length;
      const freq = seq[idx];

      // 古琴/古筝拨弦主音（偶发空拍留白更有仙侠意境）
      if (this.bossMode || idx % 4 !== 3 || Math.random() > 0.35) {
        this.playGuqinNote(freq, t, this.bossMode ? 0.13 : 0.1);
      }

      // 低音根音古琴伴奏（每 4 拍）
      if (idx % 4 === 0) {
        this.playGuqinNote(idx % 8 === 0 ? 146.83 : 110.0, t, 0.14);
      }

      // 悠远幽笛/箫长音（每 8 拍飘起一声）
      if (idx % 8 === 2) {
        this.playXiaoBreath(freq * 2, t + 0.05, this.bossMode ? 0.065 : 0.055);
      }

      // Boss 战专属低沉战鼓与铜磬
      if (this.bossMode) {
        if (idx % 2 === 0) {
          this.playWarDrum(t, idx % 4 === 0 ? 0.24 : 0.13);
        }
        if (idx % 8 === 0) {
          this.playTempleBell(t, 0.08);
        }
      } else if (idx === 0 && this.stepIdx > 0 && this.stepIdx % 32 === 0) {
        this.playTempleBell(t, 0.06);
      }

      this.stepIdx += 1;
    }

    playGuqinNote(freq, t, vol) {
      const osc = this.ctx.createOscillator();
      const harm = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      harm.type = 'sine';
      harm.frequency.setValueAtTime(freq * 2, t);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(Math.min(2600, freq * 5), t);
      filter.frequency.exponentialRampToValueAtTime(Math.max(320, freq * 1.3), t + 0.85);

      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 1.15);

      osc.connect(filter);
      harm.connect(filter);
      filter.connect(g);
      g.connect(this.bgmGain);
      osc.start(t);
      harm.start(t);
      osc.stop(t + 1.2);
      harm.stop(t + 1.2);
    }

    playXiaoBreath(freq, t, vol) {
      const osc = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      const g = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      lfo.frequency.value = 4.6;
      lfoGain.gain.value = freq * 0.008;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.35);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 1.8);

      osc.connect(g);
      g.connect(this.bgmGain);
      osc.start(t);
      lfo.start(t);
      osc.stop(t + 1.85);
      lfo.stop(t + 1.85);
    }

    playWarDrum(t, vol) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(118, t);
      osc.frequency.exponentialRampToValueAtTime(44, t + 0.16);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(g);
      g.connect(this.bgmGain);
      osc.start(t);
      osc.stop(t + 0.24);
    }

    playTempleBell(t, vol) {
      [587.33, 880.0, 1410.0].forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(vol / (idx + 1), t);
        g.gain.exponentialRampToValueAtTime(0.0005, t + 1.9);
        osc.connect(g);
        g.connect(this.bgmGain);
        osc.start(t);
        osc.stop(t + 2.0);
      });
    }

    canPlay(key, minGapMs) {
      if (!this.enabled) return false;
      this.init();
      if (!this.ctx || !this.sfxGain) return false;
      const now = performance.now();
      if (this.lastPlay[key] && now - this.lastPlay[key] < minGapMs) return false;
      this.lastPlay[key] = now;
      return true;
    }

    noiseBuffer(duration) {
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.4);
      }
      return buf;
    }

    moveTap() {
      if (!this.canPlay('move', 90)) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, t);
      osc.frequency.exponentialRampToValueAtTime(760, t + 0.06);
      g.gain.setValueAtTime(0.035, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
      osc.connect(g); g.connect(this.sfxGain);
      osc.start(t); osc.stop(t + 0.08);
    }

    basicSlash() {
      if (!this.canPlay('basic', 70)) return;
      const t = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer(0.09);
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2200, t);
      bp.frequency.exponentialRampToValueAtTime(900, t + 0.08);
      bp.Q.value = 2.2;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      src.connect(bp); bp.connect(g); g.connect(this.sfxGain);
      src.start(t);

      const osc = this.ctx.createOscillator();
      const og = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(920, t);
      osc.frequency.exponentialRampToValueAtTime(420, t + 0.07);
      og.gain.setValueAtTime(0.045, t);
      og.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
      osc.connect(og); og.connect(this.sfxGain);
      osc.start(t); osc.stop(t + 0.08);
    }

    swordWave() {
      if (!this.canPlay('q', 100)) return;
      const t = this.ctx.currentTime;
      [0, 0.04, 0.08].forEach((delay, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(1050 + idx * 180, t + delay);
        osc.frequency.exponentialRampToValueAtTime(340, t + delay + 0.16);
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass'; lp.frequency.setValueAtTime(3200, t + delay);
        g.gain.setValueAtTime(0.06, t + delay);
        g.gain.exponentialRampToValueAtTime(0.001, t + delay + 0.17);
        osc.connect(lp); lp.connect(g); g.connect(this.sfxGain);
        osc.start(t + delay); osc.stop(t + delay + 0.18);
      });
    }

    dashBlink() {
      if (!this.canPlay('w', 90)) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(320, t);
      osc.frequency.exponentialRampToValueAtTime(1180, t + 0.09);
      osc.frequency.exponentialRampToValueAtTime(540, t + 0.19);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.connect(g); g.connect(this.sfxGain);
      osc.start(t); osc.stop(t + 0.21);

      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer(0.14);
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass'; hp.frequency.setValueAtTime(1800, t);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.07, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      src.connect(hp); hp.connect(ng); ng.connect(this.sfxGain);
      src.start(t);
    }

    talismanBlast() {
      if (!this.canPlay('blast', 80)) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(210, t);
      osc.frequency.exponentialRampToValueAtTime(48, t + 0.22);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.23);
      osc.connect(g); g.connect(this.sfxGain);
      osc.start(t); osc.stop(t + 0.24);
    }

    thunderCharge() {
      if (!this.canPlay('echarge', 120)) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(260, t);
      osc.frequency.exponentialRampToValueAtTime(880, t + 0.34);
      g.gain.setValueAtTime(0.055, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      osc.connect(g); g.connect(this.sfxGain);
      osc.start(t); osc.stop(t + 0.37);
    }

    thunderStrike() {
      if (!this.canPlay('estrike', 100)) return;
      const t = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer(0.38);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(4800, t);
      lp.frequency.exponentialRampToValueAtTime(260, t + 0.36);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.18, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
      src.connect(lp); lp.connect(ng); ng.connect(this.sfxGain);
      src.start(t);

      const osc = this.ctx.createOscillator();
      const og = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(190, t);
      osc.frequency.exponentialRampToValueAtTime(38, t + 0.32);
      og.gain.setValueAtTime(0.16, t);
      og.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(og); og.connect(this.sfxGain);
      osc.start(t); osc.stop(t + 0.35);
    }

    swordDomainCast() {
      if (!this.canPlay('rcast', 200)) return;
      const t = this.ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t + i * 0.045);
        g.gain.setValueAtTime(0.08, t + i * 0.045);
        g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.045 + 0.35);
        osc.connect(g); g.connect(this.sfxGain);
        osc.start(t + i * 0.045); osc.stop(t + i * 0.045 + 0.36);
      });
    }

    hitEnemy(isCrit) {
      if (!this.canPlay(isCrit ? 'crit' : 'hit', 45)) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = isCrit ? 'square' : 'triangle';
      osc.frequency.setValueAtTime(isCrit ? 620 : 280, t);
      osc.frequency.exponentialRampToValueAtTime(isCrit ? 190 : 85, t + 0.07);
      g.gain.setValueAtTime(isCrit ? 0.08 : 0.065, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
      osc.connect(g); g.connect(this.sfxGain);
      osc.start(t); osc.stop(t + 0.08);
    }

    playerHurt() {
      if (!this.canPlay('hurt', 140)) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, t);
      osc.frequency.exponentialRampToValueAtTime(52, t + 0.16);
      g.gain.setValueAtTime(0.13, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(g); g.connect(this.sfxGain);
      osc.start(t); osc.stop(t + 0.19);
    }

    enemyDie() {
      if (!this.canPlay('die', 75)) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, t);
      osc.frequency.exponentialRampToValueAtTime(880, t + 0.11);
      g.gain.setValueAtTime(0.06, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      osc.connect(g); g.connect(this.sfxGain);
      osc.start(t); osc.stop(t + 0.14);
    }

    perfectDodge() {
      if (!this.canPlay('pdodge', 120)) return;
      const t = this.ctx.currentTime;
      [880, 1318.5, 1760].forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t + idx * 0.035);
        g.gain.setValueAtTime(0.095, t + idx * 0.035);
        g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.035 + 0.24);
        osc.connect(g); g.connect(this.sfxGain);
        osc.start(t + idx * 0.035); osc.stop(t + idx * 0.035 + 0.25);
      });
    }

    wheelTick() {
      if (!this.canPlay('wtick', 35)) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(640 + Math.random() * 140, t);
      osc.frequency.exponentialRampToValueAtTime(280, t + 0.035);
      g.gain.setValueAtTime(0.055, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
      osc.connect(g); g.connect(this.sfxGain);
      osc.start(t); osc.stop(t + 0.045);
    }

    wheelResult() {
      if (!this.canPlay('wres', 100)) return;
      const t = this.ctx.currentTime;
      [587.3, 880, 1174.6].forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t + i * 0.05);
        g.gain.setValueAtTime(0.085, t + i * 0.05);
        g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.05 + 0.3);
        osc.connect(g); g.connect(this.sfxGain);
        osc.start(t + i * 0.05); osc.stop(t + i * 0.05 + 0.32);
      });
    }

    talismanUse() {
      if (!this.canPlay('tuse', 100)) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(420, t);
      osc.frequency.exponentialRampToValueAtTime(1260, t + 0.14);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.setValueAtTime(2600, t);
      g.gain.setValueAtTime(0.095, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(lp); lp.connect(g); g.connect(this.sfxGain);
      osc.start(t); osc.stop(t + 0.24);
    }

    weaponReveal() {
      if (!this.canPlay('wrev', 150)) return;
      const t = this.ctx.currentTime;
      [392, 587.3, 784, 1174.6].forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t + idx * 0.055);
        g.gain.setValueAtTime(0.095, t + idx * 0.055);
        g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.055 + 0.45);
        osc.connect(g); g.connect(this.sfxGain);
        osc.start(t + idx * 0.055); osc.stop(t + idx * 0.055 + 0.48);
      });
    }

    weaponEquip() {
      if (!this.canPlay('weq', 150)) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(480, t);
      osc.frequency.exponentialRampToValueAtTime(1480, t + 0.12);
      osc.frequency.exponentialRampToValueAtTime(920, t + 0.28);
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.setValueAtTime(1800, t); bp.Q.value = 1.6;
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      osc.connect(bp); bp.connect(g); g.connect(this.sfxGain);
      osc.start(t); osc.stop(t + 0.32);
    }

    bossRoar() {
      if (!this.canPlay('broar', 300)) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, t);
      osc.frequency.exponentialRampToValueAtTime(52, t + 0.55);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.setValueAtTime(620, t);
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.58);
      osc.connect(lp); lp.connect(g); g.connect(this.sfxGain);
      osc.start(t); osc.stop(t + 0.6);
    }

    bossBlast() {
      if (!this.canPlay('bblast', 120)) return;
      const t = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer(0.45);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(2200, t);
      lp.frequency.exponentialRampToValueAtTime(180, t + 0.42);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.18, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      src.connect(lp); lp.connect(ng); ng.connect(this.sfxGain);
      src.start(t);

      const osc = this.ctx.createOscillator();
      const og = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(155, t);
      osc.frequency.exponentialRampToValueAtTime(34, t + 0.4);
      og.gain.setValueAtTime(0.18, t);
      og.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(og); og.connect(this.sfxGain);
      osc.start(t); osc.stop(t + 0.44);
    }
  }

  global.SFX = new SoundEngine();
})(window);
