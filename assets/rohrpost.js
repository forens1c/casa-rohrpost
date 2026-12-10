(() => {
  "use strict";
  const canister = document.getElementById("brand-can");
  const clack = document.getElementById("hatch-clack");
  const dialog = document.getElementById("room-color");
  const status = document.getElementById("audio-status");
  const still = document.getElementById("hatch-still");
  if (!(canister && clack && dialog && status)) return;

  // A tiny original latch sound synthesized locally, with no imported audio.
  const Audio = window.AudioContext || window.webkitAudioContext;
  const english = document.documentElement.lang === "en";
  let audio, buzz, playing = false;
  function tone(at, pitch, floor, strength, type) {
    const source = audio.createOscillator(), amp = audio.createGain();
    source.type = type;
    source.frequency.setValueAtTime(pitch, at);
    source.frequency.exponentialRampToValueAtTime(floor, at + 0.044);
    amp.gain.setValueAtTime(strength, at);
    amp.gain.exponentialRampToValueAtTime(0.0001, at + 0.073);
    source.connect(amp); amp.connect(audio.destination);
    source.start(at); source.stop(at + 0.075);
  }
  function noise(at) {
    if (!buzz) {
      buzz = audio.createBuffer(1, Math.ceil(audio.sampleRate * 0.045), audio.sampleRate);
      const data = buzz.getChannelData(0);
      let seed = 1988, last = 0;
      for (let i = 0; i < data.length; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const n = seed / 2147483648 - 1;
        data[i] = (n - last * 0.57) * Math.exp(-7 * i / data.length);
        last = n;
      }
    }
    const source = audio.createBufferSource(), gain = audio.createGain();
    source.buffer = buzz;
    gain.gain.value = 0.23;
    source.connect(gain); gain.connect(audio.destination); source.start(at);
  }
  if (Audio) {
    clack.hidden = false;
    if (still) still.hidden = true;
    clack.addEventListener("click", async () => {
      if (playing) return;
      playing = true;
      status.textContent = "";
      try {
        if (!audio || audio.state === "closed") { audio = new Audio(); buzz = null; }
        if (audio.state !== "running") await audio.resume();
        if (audio.state !== "running") throw Error("audio paused");
        const at = audio.currentTime + 0.012;
        noise(at);
        tone(at, 1280, 545, 0.115, "triangle");
        tone(at + 0.012, 260, 128, 0.19, "triangle");
        tone(at + 0.037, 810, 450, 0.068, "square");
        clack.classList.add("is-playing");
        status.textContent = english ? "Clack!" : "Klack!";
      } catch {
        status.textContent = english ? "The clack couldn’t play here." : "Der Klack kann hier gerade nicht abgespielt werden.";
      } finally {
        window.setTimeout(() => { clack.classList.remove("is-playing"); playing = false; }, 230);
      }
    });
  }

  if (typeof dialog.showModal !== "function") return;
  canister.hidden = false;
  const code = "*ch4mysocks";
  let typed = "", armedAt = -Infinity, timer, start;
  function openRoomColor() {
    window.clearTimeout(timer);
    timer = undefined; start = undefined;
    typed = ""; armedAt = -Infinity;
    if (!dialog.open) { dialog.returnValue = ""; dialog.showModal(); }
  }
  document.addEventListener("keydown", (event) => {
    if (event.defaultPrevented || event.repeat || dialog.open || event.isComposing ||
        event.ctrlKey || event.metaKey || event.altKey || event.target?.closest?.("input,textarea,select,[contenteditable=true]")) return;
    if (event.key === "F7") {
      if (Date.now() - armedAt <= 15000) { event.preventDefault(); openRoomColor(); }
      return;
    }
    if (event.key.length === 1) {
      typed = (typed + event.key.toLowerCase()).slice(-code.length);
      if (typed === code) armedAt = Date.now();
    }
  });
  const cancel = () => { window.clearTimeout(timer); timer = undefined; start = undefined; };
  canister.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    cancel();
    start = [event.clientX, event.clientY];
    timer = window.setTimeout(openRoomColor, 600);
  });
  canister.addEventListener("pointermove", (event) => {
    if (start && Math.hypot(event.clientX - start[0], event.clientY - start[1]) > 12) cancel();
  });
  for (const name of ["pointerup", "pointercancel", "pointerleave"]) canister.addEventListener(name, cancel);
  canister.addEventListener("contextmenu", (event) => event.preventDefault());
  // Native keyboard or assistive activation of the icon.
  canister.addEventListener("click", (event) => { if (event.detail === 0) openRoomColor(); });
  dialog.addEventListener("close", () => {
    const key = dialog.returnValue;
    if (key === "default") delete document.documentElement.dataset.roomcolor;
    else if (["amber", "indigo", "green"].includes(key)) document.documentElement.dataset.roomcolor = key;
  });
})();
