const nodes = {
  bolsa: {
    title: "Bolsa ziploc", mark: "La marca del doblez", point: ["53%", "60%"], next: "papel"
  },
  paquete: {
    title: "Paquete de cigarrillos", mark: "La esquina mojada", point: ["49%", "63%"], next: "botella"
  },
  botella: {
    title: "Botella", mark: "El borde de la etiqueta", point: ["58%", "63%"], next: "bolsa"
  },
  papel: {
    title: "Papel", mark: "El pliegue hundido", point: ["45%", "48%"], next: "paquete"
  }
};

const street = document.querySelector("#street");
const fragment = document.querySelector("#fragment");
const sound = document.querySelector("#sound");
const media = name => "media/" + name;
const objects = [...document.querySelectorAll(".object")];
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const memoryEntry = document.querySelector("#memory-entry");
const memoryStill = document.querySelector("#memory-still");
const memoryMotion = document.querySelector("#memory-motion");
const ambience = new Audio(media("calle.mp3"));
ambience.loop = true;
ambience.volume = .65;
let enabled = false;
let current = "";
let cue;
let attention;
let timer;
let pointer;
let lastPosition;
let memoryTimer;
let entering = false;

function clearMemoryEntry() {
  clearTimeout(memoryTimer);
  entering = false;
  memoryEntry.hidden = true;
  memoryEntry.classList.remove("moving");
  memoryMotion.pause();
  memoryMotion.removeAttribute("src");
  memoryMotion.load();
  memoryStill.removeAttribute("src");
}

function openMemory(id) {
  const depth = (history.state?.veredaDepth ?? 0) + 1;
  history.pushState({veredaDepth: depth}, "", "#" + id);
  render();
}

document.querySelector("#back").addEventListener("click", () => {
  if (history.state?.veredaDepth > 0) {
    history.back();
    return;
  }
  history.replaceState(null, "", location.pathname + location.search);
  render();
});

function enterMemory(id, trigger) {
  if (reducedMotion.matches) {
    openMemory(id);
    return;
  }

  entering = true;
  const bounds = trigger.getBoundingClientRect();
  memoryEntry.style.setProperty("--origin-x", (bounds.left + bounds.width / 2) + "px");
  memoryEntry.style.setProperty("--origin-y", (bounds.top + bounds.height / 2) + "px");
  const selectedVideo = trigger.querySelector("video");
  memoryStill.src = selectedVideo?.poster || media(id + ".jpg");
  memoryEntry.hidden = false;
  memoryMotion.src = selectedVideo?.currentSrc || selectedVideo?.src || media(id + ".mp4");
  play(memoryMotion);
  memoryTimer = setTimeout(() => {
    openMemory(id);
  }, 2350);
}

memoryMotion.addEventListener("playing", () => {
  if (entering) memoryEntry.classList.add("moving");
});

function play(track) {
  track.play().catch(() => {});
}

function cancelAttention() {
  clearTimeout(timer);
  attention?.classList.remove("attend");
  attention = null;
  ambience.volume = current ? .15 : entering ? .2 : .65;
}

function hold(button) {
  if (entering || attention === button) return;
  cancelAttention();
  attention = button;
  button.classList.add("attend");
  ambience.volume = .2;
  timer = setTimeout(() => {
    enterMemory(button.dataset.id, button);
  }, 1800);
}

for (const button of objects) {
  button.addEventListener("pointerenter", event => {
    if (event.pointerType === "mouse") {
      lastPosition = [event.clientX, event.clientY];
      hold(button);
    }
  });
  button.addEventListener("pointermove", event => {
    if (event.pointerType !== "mouse" || pointer !== undefined) return;
    if (attention === button && Math.hypot(event.clientX - lastPosition[0], event.clientY - lastPosition[1]) < 8) return;
    lastPosition = [event.clientX, event.clientY];
    cancelAttention();
    hold(button);
  });
  button.addEventListener("pointerleave", () => {
    if (attention === button) cancelAttention();
  });
  button.addEventListener("pointerdown", event => {
    if (event.button !== 0) return;
    event.preventDefault();
    pointer = event.pointerId;
    button.setPointerCapture(pointer);
    hold(button);
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    button.addEventListener(type, event => {
      if (event.pointerId !== pointer) return;
      pointer = undefined;
      cancelAttention();
    });
  }
  button.addEventListener("contextmenu", event => event.preventDefault());
  button.addEventListener("click", event => {
    if (event.detail === 0) hold(button);
  });
  button.addEventListener("focus", () => {
    if (button.matches(":focus-visible")) hold(button);
  });
  button.addEventListener("blur", () => {
    if (attention === button) cancelAttention();
  });
}
document.addEventListener("keydown", event => {
  if (event.key === "Tab") document.body.classList.add("keyboard-mode");
});

function playCue() {
  if (cue) cue.pause();
  if (!enabled || !current) return;
  cue = new Audio(media(current + ".mp3"));
  play(cue);
}

sound.addEventListener("click", () => {
  enabled = !enabled;
  sound.textContent = enabled ? "Silenciar" : "Activar sonido";
  sound.setAttribute("aria-pressed", String(enabled));
  if (enabled) play(ambience);
  else ambience.pause();
  playCue();
});

function render() {
  if (entering) clearMemoryEntry();
  const wasInMemory = Boolean(current);
  const id = location.hash.slice(1);
  const node = Object.hasOwn(nodes, id) ? nodes[id] : null;
  current = node ? id : "";
  pointer = undefined;
  cancelAttention();
  street.hidden = Boolean(node);
  fragment.hidden = !node;
  for (const video of street.querySelectorAll("video")) {
    if (node || reducedMotion.matches) video.pause();
    else play(video);
  }
  playCue();
  if (!node) {
    if (wasInMemory) {
      window.scrollTo(0, 0);
      document.querySelector("#title").focus({preventScroll:true});
    }
    return;
  }

  const heading = document.querySelector("#fragment-title");
  heading.textContent = node.title;
  const image = document.querySelector("#detail");
  image.src = media(id + ".jpg");
  image.alt = node.title + " en la vereda";
  const mark = document.querySelector("#mark");
  mark.href = "#" + node.next;
  mark.setAttribute("aria-label", node.mark + " · " + nodes[node.next].title);
  mark.title = node.mark;
  mark.textContent = "·";
  mark.style.setProperty("--x", node.point[0]);
  mark.style.setProperty("--y", node.point[1]);
  window.scrollTo(0, 0);
  heading.focus({preventScroll:true});
}

fragment.addEventListener("click", event => {
  const link = event.target.closest("a[href^='#']");
  if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (!entering) enterMemory(link.hash.slice(1), link);
});

window.addEventListener("hashchange", render);
reducedMotion.addEventListener("change", render);
render();
