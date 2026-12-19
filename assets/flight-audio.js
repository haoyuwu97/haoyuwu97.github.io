/* Original procedural score and effects. No samples, storage or network access. */
globalThis.ArcadeAudio = (() => {
  'use strict';
  let ac, master, action, cues, noise, timer = null;
  let enabled = false, paused = false, flying = false, unavailable = false;
  let nextBeat = 0, beat = 0, coin = 0, flick = 0;
  const last = new Map();
  const intervals = {
    launch:.28, shot:.088, kill:.075, pickup:.085, dash:.19, hurt:.33,
    boss:1.2, clear:.45, upgrade:.18, death:1.1, ready:.24, select:.065
  };
  const live = new Set(['shot', 'kill', 'pickup', 'dash', 'hurt', 'boss', 'ready']);
  const active = new Set();
  const pitch = n => 440 * 2 ** ((n-69)/12);
  const limit = (n,lo,hi) => Math.max(lo,Math.min(hi,n));

  function bus(output) {
    const b = ac.createGain();
    b.connect(output);
    return b;
  }

  function setup() {
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Audio) { unavailable = true; return; }
    ac = new Audio();
    const limiter = ac.createDynamicsCompressor();
    limiter.threshold.value = -13;
    limiter.knee.value = 9;
    limiter.ratio.value = 5;
    limiter.attack.value = .004;
    limiter.release.value = .12;
    limiter.connect(ac.destination);
    master = bus(limiter);
    master.gain.value = .78;
    action = bus(master);
    action.gain.value = paused ? 0 : 1;
    cues = bus(master);
    noise = ac.createBuffer(1,ac.sampleRate,ac.sampleRate);
    const data = noise.getChannelData(0);
    // Separate generator so audio never changes the game's random stream.
    let seed = 413;
    for (let i=0;i<data.length;i++) {
      seed = seed * 16807 % 2147483647;
      data[i] = seed / 1073741824 - 1;
    }
    ac.onstatechange = safe(sync);
  }

  function stopClock() {
    if (timer !== null) clearInterval(timer);
    timer = null;
  }

  function safe(fn) {
    return (...args) => {
      if (unavailable) return;
      try { fn(...args); }
      catch {
        unavailable = true;
        stopClock();
        try { master?.disconnect(); } catch {}
      }
    };
  }

  // A short fade also kills any arpeggio notes queued beyond the pause.
  function hush(busToMute) {
    const end = ac.currentTime+.045;
    for (const v of active) {
      if (!busToMute || v.output===busToMute) {
        try { v.source.stop(Math.min(v.end,end)); } catch {}
      }
    }
  }

  function voice(source, effect, output, pan, start, duration, level, attack) {
    const gain = ac.createGain(), end = start+duration;
    gain.gain.setValueAtTime(0,start);
    gain.gain.linearRampToValueAtTime(level,start+attack);
    gain.gain.exponentialRampToValueAtTime(.00003,end);
    if (effect) { source.connect(effect); effect.connect(gain); }
    else source.connect(gain);
    if (pan && ac.createStereoPanner) {
      const p = ac.createStereoPanner();
      p.pan.value = pan;
      gain.connect(p);
      p.connect(output);
    } else gain.connect(output);
    const v = {source,output,end};
    active.add(v);
    source.onended = () => {
      active.delete(v);
      source.disconnect();
      effect?.disconnect();
      gain.disconnect();
    };
    source.start(start);
    source.stop(end);
  }

  function note(out,pan,t,from,to,dur,amp,wave='sine',attack=.006) {
    const src = ac.createOscillator();
    src.type = wave;
    src.frequency.setValueAtTime(from,t);
    if (from!==to) src.frequency.exponentialRampToValueAtTime(to,t+dur*.78);
    voice(src,null,out,pan,t,dur,amp,attack);
  }

  function wash(out,pan,t,from,to,dur,amp,attack=.007) {
    const src = ac.createBufferSource(), filter = ac.createBiquadFilter();
    src.buffer = noise;
    filter.type = 'bandpass';
    filter.Q.value = .72;
    filter.frequency.setValueAtTime(from,t);
    filter.frequency.exponentialRampToValueAtTime(to,t+dur*.85);
    voice(src,filter,out,pan,t,dur,amp,attack);
  }

  // Original eight-bar pulse in A minor. Schedule against the audio clock,
  // not the render loop. A stalled tab skips missed beats without a burst.
  const bass = [45,45,41,41,48,48,43,40];
  const notes = [
    [69,76,83,72], [69,76,79,72], [69,72,76,81], [69,72,76,79],
    [67,72,76,83], [67,72,76,81], [67,74,79,71], [64,71,76,79]
  ];
  const tick = 30/108;
  function pulse() {
    const now = ac.currentTime;
    if (nextBeat<now) nextBeat=now+.015;
    while (nextBeat<now+.15) {
      const bar=(beat>>3)%8, step=beat%8, t=nextBeat;
      if (step===0 || step===3 || step===6) {
        const f=pitch(bass[bar]+(step===3?12:0));
        note(action,0,t,f*1.01,f,step===0 ? .79 : .46,step===0 ? .066 : .039,'triangle',.018);
      }
      if (step===0 || step===4) note(action,0,t,107,47,.27,.068);
      if (step%2) {
        const f=pitch(notes[bar][step>>1]), side=(step===3||step===5) ? .35 : -.35;
        note(action,side,t,f,f,.66,step===5 ? .023 : .016,'sine',.022);
        if (step===3) note(action,-side,t+tick*1.5,f,f,.4,.006);
      }
      if (step===2 || step===6) wash(action,.24,t,4400,1800,.105,.019);
      beat=(beat+1)%64;
      nextBeat+=tick;
    }
  }
  function sync() {
    if (!ac || !enabled || paused || !flying || ac.state!=='running') {
      stopClock();
    } else if (timer===null) {
      nextBeat=ac.currentTime+.055;
      pulse();
      timer=setInterval(safe(pulse),80);
    }
  }

  function unlock() {
    if (!enabled) return;
    if (!ac) setup();
    if (!ac) return;
    if (ac.state!=='running' && ac.state!=='closed') {
      const promise=ac.resume();
      if (promise?.then) promise.then(safe(sync),stopClock);
    }
    sync();
  }

  function set(on) {
    enabled=!!on;
    if (ac) {
      master.gain.setTargetAtTime(enabled ? .78 : 0,ac.currentTime,.009);
      if (!enabled) hush();
    }
    if (enabled) unlock(); else stopClock();
  }

  function pause(value) {
    paused=!!value;
    if (ac) {
      action.gain.setTargetAtTime(paused?0:1,ac.currentTime,.009);
      if (paused) hush(action);
    }
    sync();
  }

  function play(event,pan=0) {
    if (!Object.prototype.hasOwnProperty.call(intervals,event)) return;
    if (event==='launch') {
      flying=true; beat=coin=flick=0; last.clear(); stopClock(); sync();
    } else if (event==='death') {
      flying=false; stopClock();
    }
    const inGame = live.has(event);
    if (!enabled || !ac || (inGame && (paused || ac.state!=='running'))) return;
    const t=ac.currentTime, prev=last.get(event)??-10;
    if (t-prev<intervals[event] || active.size>70) return;
    last.set(event,t);
    const out=inGame?action:cues;
    pan=Number.isFinite(pan)?limit(pan,-1,1)*.72:0;
    const slide=(a,b,d,v,w='sine',delay=0,attack=.006) =>
      note(out,pan,t+delay,a,b,d,v,w,attack);
    const air=(a,b,d,v,delay=0,attack=.007) =>
      wash(out,pan,t+delay,a,b,d,v,attack);
    function chime(sequence,spacing,volume,duration) {
      sequence.forEach((n,i)=>{
        const f=pitch(n), pos=limit(pan+(i%2 ? .16 : -.16),-.85,.85);
        note(out,pos,t+i*spacing,f,f,duration,volume);
        note(out,-pos,t+i*spacing+.027,f*2,f*2,duration*.46,volume*.16);
      });
    }
    switch (event) {
      case 'launch':
        air(290,2100,.54,.15,0,.12);
        slide(65,168,.65,.16,'triangle');
        chime([57,64,71,76],.066,.098,.53);
        break;
      case 'shot': {
        const f=[738,698,784,660,738,698][flick++%6];
        slide(f,172,.118,.055);
        slide(210,90,.085,.039,'triangle');
        break;
      }
      case 'kill':
        air(1740,145,.29,.18);
        slide(148,38,.31,.132,'triangle');
        break;
      case 'pickup': {
        if (t-prev>.68) coin=0;
        const f=pitch([76,79,81,84,88,84,81,79][coin++%8]);
        slide(f*.985,f,.205,.061);
        slide(f*1.5,f*1.5,.16,.026,'sine',.036);
        break;
      }
      case 'dash':
        air(420,4900,.39,.24,0,.072);
        air(3200,310,.44,.13,.08);
        slide(172,872,.33,.092,'sine',0,.03);
        slide(124,41,.32,.13,'triangle',.07);
        break;
      case 'hurt':
        air(2200,240,.38,.23);
        slide(192,54,.38,.142,'triangle');
        slide(152,72,.31,.076,'triangle',.065);
        break;
      case 'boss':
        for (const delay of [0,.39]) {
          slide(111,82,.61,.126,'triangle',delay,.046);
          slide(155,116,.58,.082,'triangle',delay,.05);
          air(170,550,.48,.09,delay,.048);
        }
        break;
      case 'clear': chime([69,72,76,79,84],.089,.105,.74); break;
      case 'upgrade':
        slide(83,166,.47,.09);
        chime([69,76,81,88],.056,.084,.57);
        break;
      case 'death':
        slide(182,39,1.12,.15,'triangle');
        air(1350,105,.94,.18);
        chime([72,69,64,57,45],.14,.094,.77);
        break;
      case 'ready': chime([76,81],.06,.055,.35); break;
      case 'select': slide(659,783,.117,.052); break;
    }
  }
  return Object.freeze({unlock:safe(unlock),set:safe(set),play:safe(play),pause:safe(pause)});
})();
