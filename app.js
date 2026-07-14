"use strict";

const STORAGE_KEY = "atlas-reflections-v1";
const PREFERENCES_KEY = "atlas-preferences-v1";
const DEFAULT_PREFERENCES = Object.freeze({
  name: "",
  tone: "cercano",
  motion: "system",
  configured: false,
});
const VALID_TONES = new Set(["cercano", "sereno", "directo"]);
const VALID_MOTION = new Set(["system", "reduce"]);
const VIEWS = new Set(["inicio", "reflexionar", "patrones", "mi-espacio", "guia"]);

const form = document.querySelector("#reflection-form");
const profileForm = document.querySelector("#personalization-form");
const dateInput = document.querySelector("#entry-date");
const intensityInput = document.querySelector("#entry-intensity");
const intensityValue = document.querySelector("#intensity-value");
const formError = document.querySelector("#form-error");
const toast = document.querySelector("#toast");
const profileNameInput = document.querySelector("#profile-name");
const profileToneInput = document.querySelector("#profile-tone");
const profileMotionInput = document.querySelector("#profile-motion");
const motionQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)");
let toastTimeout;

let entries = loadEntries();
let preferences = loadPreferences();

function readLocal(key, fallback) {
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function normalizeName(value) {
  return String(value || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 32);
}

function normalizePreferences(value) {
  const candidate = value && typeof value === "object" ? value : {};
  return {
    name: normalizeName(candidate.name),
    tone: VALID_TONES.has(candidate.tone) ? candidate.tone : DEFAULT_PREFERENCES.tone,
    motion: VALID_MOTION.has(candidate.motion) ? candidate.motion : DEFAULT_PREFERENCES.motion,
    configured: Boolean(candidate.configured),
  };
}

function loadEntries() {
  const stored = readLocal(STORAGE_KEY, []);
  return Array.isArray(stored) ? stored : [];
}

function loadPreferences() {
  return normalizePreferences(readLocal(PREFERENCES_KEY, DEFAULT_PREFERENCES));
}

function saveEntries() {
  return writeLocal(STORAGE_KEY, entries);
}

function savePreferences() {
  return writeLocal(PREFERENCES_KEY, preferences);
}

function uid() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function escapeHtml(value = "") {
  const div = document.createElement("div");
  div.textContent = value;
  return div.innerHTML;
}

function localDateValue(date = new Date()) {
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}

function formatDate(value) {
  if (!value) return "Sin fecha";
  const date = new Date(`${value}T12:00:00`);
  return new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", year: "numeric" }).format(date);
}

function formatToday() {
  const value = new Intl.DateTimeFormat("es-CO", { weekday: "long", day: "numeric", month: "long" }).format(new Date());
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function truncate(value, length = 122) {
  if (!value) return "";
  return value.length > length ? `${value.slice(0, length).trim()}…` : value;
}

function sortEntries(list) {
  return [...list].sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt));
}

function emotionCounts(list) {
  return list.reduce((counts, entry) => {
    if (entry.emotion) counts[entry.emotion] = (counts[entry.emotion] || 0) + 1;
    return counts;
  }, {});
}

function mostFrequentEmotion(list) {
  const sorted = Object.entries(emotionCounts(list)).sort((a, b) => b[1] - a[1]);
  return sorted[0]?.[0] || "—";
}

function shouldReduceMotion() {
  return preferences.motion === "reduce" || Boolean(motionQuery?.matches);
}

function setText(selector, value) {
  const element = document.querySelector(selector);
  if (element) element.textContent = value;
}

function userInitial(name = preferences.name) {
  return normalizeName(name).charAt(0).toLocaleUpperCase("es-CO") || "A";
}

function currentGreeting(profile = preferences) {
  const name = normalizeName(profile.name);
  if (!name) {
    return {
      homeKicker: "TU ESPACIO DE REFLEXIÓN",
      homeTitle: "Un espacio para volver a ti.",
      homeSubtitle: entries.length ? `Ya dejaste ${entries.length} ${entries.length === 1 ? "pista" : "pistas"}. Puedes volver a ellas a tu ritmo.` : "Las pequeñas observaciones también construyen un mapa.",
      homeCardTitle: "Observa la experiencia, no te reduzcas a ella.",
      homeCardCopy: "Atlas convierte tus momentos cotidianos en un registro de situación, pensamiento, acción, resultado y aprendizaje. No puntúa tu valor ni te da un diagnóstico.",
      reflectKicker: "REGISTRO GUIADO",
      reflectTitle: "Dale forma a lo que viviste.",
      reflectSubtitle: "No necesitas escribir perfecto. Solo intenta ser honesto y específico.",
      patternsTitle: "Patrones que vale la pena mirar.",
      patternsSubtitle: "Los datos son tuyos. Atlas muestra frecuencias; tú decides qué significan.",
    };
  }

  const time = new Date().getHours();
  const salutation = time < 12 ? "Buenos días" : time < 19 ? "Hola" : "Buenas noches";
  const options = {
    cercano: {
      homeKicker: `TU ATLAS · ${salutation.toUpperCase()}, ${name.toUpperCase()}`,
      homeTitle: `${salutation}, ${name}. ¿Qué quieres observar hoy?`,
      homeSubtitle: entries.length ? `Tu mapa tiene ${entries.length} ${entries.length === 1 ? "momento guardado" : "momentos guardados"}. No hay prisa para entenderlo todo.` : "No tienes que resolverlo todo: basta con empezar por un momento concreto.",
      homeCardTitle: `Empieza por algo concreto, ${name}.`,
      homeCardCopy: "Cuéntale a Atlas lo que pasó, lo que sentiste y lo que aprendiste. Tu registro no necesita ser perfecto para ser útil.",
      reflectKicker: `REGISTRO GUIADO · ${name.toUpperCase()}`,
      reflectTitle: `Demos un poco de forma a lo que viviste, ${name}.`,
      reflectSubtitle: "Solo necesitas dejar una observación honesta a la que puedas volver después.",
      patternsTitle: `Lo que has ido observando, ${name}.`,
      patternsSubtitle: "Estas son pistas de tu registro, no conclusiones sobre quién eres.",
    },
    sereno: {
      homeKicker: `TU ATLAS · UN MOMENTO A LA VEZ`,
      homeTitle: `${name}, toma este momento a tu ritmo.`,
      homeSubtitle: entries.length ? `Hay ${entries.length} ${entries.length === 1 ? "momento" : "momentos"} en tu mapa. Puedes mirarlos sin exigirles una respuesta.` : "No hace falta llegar a una conclusión ahora. Basta con notar lo que está ahí.",
      homeCardTitle: "Mira primero. Interpreta después.",
      homeCardCopy: "Atlas te deja separar lo que ocurrió de lo que sentiste, pensaste e hiciste. Esa pausa también es parte del aprendizaje.",
      reflectKicker: `REGISTRO GUIADO · A TU RITMO`,
      reflectTitle: `${name}, deja una huella suave de este momento.`,
      reflectSubtitle: "Escribe solo lo que hoy puedas nombrar con calma y precisión.",
      patternsTitle: `${name}, observa antes de concluir.`,
      patternsSubtitle: "Tu registro puede mostrar recurrencias; el significado siempre lo construyes tú.",
    },
    directo: {
      homeKicker: `TU ATLAS · MOMENTO PRESENTE`,
      homeTitle: `${name}, elige un momento para explorar.`,
      homeSubtitle: entries.length ? `Tienes ${entries.length} ${entries.length === 1 ? "registro" : "registros"} para revisar. Elige uno y mira qué pasó.` : "Empieza por un hecho concreto. Después podrás revisar qué pensaste, sentiste e hiciste.",
      homeCardTitle: "Una experiencia. Una observación. Una pista.",
      homeCardCopy: "Atlas organiza tu reflexión en partes claras para que puedas volver a ella sin convertirla en una etiqueta.",
      reflectKicker: `REGISTRO GUIADO · PASO A PASO`,
      reflectTitle: `${name}, registra lo esencial de este momento.`,
      reflectSubtitle: "Describe, diferencia y deja una pista útil. No necesitas resolverlo todo aquí.",
      patternsTitle: `${name}, revisa lo que se repite.`,
      patternsSubtitle: "Las frecuencias describen tu registro; no son un diagnóstico ni una calificación.",
    },
  };

  return options[profile.tone] || options.cercano;
}

function renderProfilePreview() {
  const temporaryProfile = normalizePreferences({
    ...preferences,
    name: profileNameInput.value,
    tone: profileToneInput.value,
  });
  const greeting = currentGreeting(temporaryProfile);
  setText("#profile-preview-greeting", greeting.homeTitle);
  document.querySelector("[data-profile-preview-avatar]").textContent = userInitial(temporaryProfile.name);
}

function renderPersonalization({ syncForm = false } = {}) {
  const greeting = currentGreeting();
  const hasName = Boolean(preferences.name);
  const nameLabel = hasName ? preferences.name : "Personalizar mi espacio";

  document.documentElement.dataset.motion = preferences.motion;
  document.body.classList.toggle("is-personalized", hasName);
  document.title = hasName ? `Atlas · ${preferences.name}` : "Atlas · Tu espacio de reflexión";
  setText("#today-label", formatToday());
  setText("#home-kicker", greeting.homeKicker);
  setText("#welcome-title", greeting.homeTitle);
  setText("#home-subtitle", greeting.homeSubtitle);
  setText("#home-card-title", greeting.homeCardTitle);
  setText("#home-card-copy", greeting.homeCardCopy);
  setText("#reflect-kicker", greeting.reflectKicker);
  setText("#reflect-title", greeting.reflectTitle);
  setText("#reflect-subtitle", greeting.reflectSubtitle);
  setText("#patterns-title", greeting.patternsTitle);
  setText("#patterns-subtitle", greeting.patternsSubtitle);

  document.querySelectorAll("[data-profile-avatar], [data-profile-initial]").forEach((element) => {
    element.textContent = userInitial();
  });
  document.querySelectorAll("[data-profile-name]").forEach((element) => {
    element.textContent = nameLabel;
  });
  document.querySelectorAll("[data-profile-label]").forEach((element) => {
    element.textContent = hasName ? `Tu espacio, ${preferences.name}` : "Haz que Atlas sea tuyo";
  });

  const nudge = document.querySelector("#personalize-nudge");
  nudge.hidden = preferences.configured;

  if (syncForm) {
    profileNameInput.value = preferences.name;
    profileToneInput.value = preferences.tone;
    profileMotionInput.value = preferences.motion;
  }
  renderProfilePreview();
}

function animateMetric(element, value) {
  const target = Number(value) || 0;
  const previous = Number(element.dataset.metricValue ?? element.textContent) || 0;
  element.dataset.metricValue = String(target);

  if (shouldReduceMotion() || previous === target) {
    element.textContent = String(target);
    return;
  }

  const duration = 400;
  const startedAt = performance.now();
  const update = (now) => {
    const progress = Math.min((now - startedAt) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    element.textContent = String(Math.round(previous + (target - previous) * eased));
    if (progress < 1) requestAnimationFrame(update);
  };
  requestAnimationFrame(update);
}

function entryCard(entry, index = 0) {
  const situation = escapeHtml(truncate(entry.situation));
  const learning = escapeHtml(truncate(entry.learning, 152));
  const emotion = escapeHtml(entry.emotion || "Sin emoción");
  return `
    <article class="entry-card motion-enter" style="--delay: ${Math.min(index * 45, 180)}ms" data-entry-id="${escapeHtml(entry.id)}">
      <div class="entry-date">${formatDate(entry.date)}</div>
      <div class="entry-content">
        <h3>${situation || "Reflexión sin situación"}</h3>
        <p><strong>Aprendizaje:</strong> ${learning || "No registrado"}</p>
      </div>
      <div class="entry-actions">
        <span class="emotion-badge"><i aria-hidden="true"></i>${emotion} · ${entry.intensity || 5}/10</span>
        <button class="entry-delete" type="button" data-action="delete-entry" aria-label="Eliminar esta reflexión" title="Eliminar esta reflexión">×</button>
      </div>
    </article>`;
}

function emptyState(message, actionLabel = "Crear la primera reflexión") {
  return `
    <div class="empty-state">
      <span class="empty-orbit" aria-hidden="true">◌</span>
      <p>${escapeHtml(message)}</p>
      <button class="text-button icon-text" type="button" data-action="new-reflection">${escapeHtml(actionLabel)} <span aria-hidden="true">→</span></button>
    </div>`;
}

function renderDashboard() {
  const ordered = sortEntries(entries);
  animateMetric(document.querySelector("#metric-total"), entries.length);
  setText("#metric-emotion", mostFrequentEmotion(entries));
  setText("#metric-learning", ordered[0]?.learning || "—");

  const recent = document.querySelector("#recent-list");
  recent.innerHTML = ordered.length
    ? ordered.slice(0, 3).map(entryCard).join("")
    : emptyState("Todavía no hay reflexiones. El primer registro puede ser un momento pequeño de hoy.");
}

function populatePatternFilter() {
  const select = document.querySelector("#pattern-filter");
  const selected = select.value || "Todas";
  const emotions = Object.keys(emotionCounts(entries)).sort((a, b) => a.localeCompare(b, "es"));
  select.innerHTML = `<option value="Todas">Todas</option>${emotions.map((emotion) => `<option value="${escapeHtml(emotion)}">${escapeHtml(emotion)}</option>`).join("")}`;
  select.value = emotions.includes(selected) || selected === "Todas" ? selected : "Todas";
}

function renderPatterns() {
  populatePatternFilter();
  const filter = document.querySelector("#pattern-filter").value;
  const visibleEntries = filter === "Todas" ? entries : entries.filter((entry) => entry.emotion === filter);
  const counts = emotionCounts(visibleEntries);
  const data = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const bars = document.querySelector("#emotion-bars");

  if (!data.length) {
    bars.innerHTML = emptyState(filter === "Todas" ? "Aún no hay emociones registradas." : `No hay reflexiones con ${filter}.`, "Registrar una emoción");
  } else {
    const max = data[0][1];
    bars.innerHTML = data.map(([emotion, count], index) => `
      <div class="bar-row" style="--delay: ${index * 55}ms">
        <span class="bar-label">${escapeHtml(emotion)}</span>
        <div class="bar-track" aria-label="${escapeHtml(emotion)}: ${count}"><div class="bar-fill" style="width: ${(count / max) * 100}%"></div></div>
        <span class="bar-value">${count}</span>
      </div>`).join("");
  }

  const discoveries = sortEntries(visibleEntries)
    .map((entry) => entry.discovery?.trim())
    .filter(Boolean);
  const discoveryList = document.querySelector("#discovery-list");
  discoveryList.innerHTML = discoveries.length
    ? discoveries.slice(0, 5).map((item, index) => `<li style="--delay: ${index * 45}ms">${escapeHtml(item)}</li>`).join("")
    : "<li>Cuando nombres una capacidad, valor, límite o necesidad, aparecerá aquí como una pista.</li>";

  const prompt = document.querySelector("#pattern-prompt");
  if (visibleEntries.length >= 3) {
    const emotion = mostFrequentEmotion(visibleEntries);
    prompt.textContent = `Has registrado ${visibleEntries.length} experiencias${filter === "Todas" ? `; observa qué ocurre antes, durante y después de sentir ${emotion}.` : ". ¿Qué cambia entre una experiencia y otra?"}`;
  } else if (visibleEntries.length) {
    prompt.textContent = "Vuelve a esta reflexión mañana: ¿tu aprendizaje sigue sonando justo y específico?";
  } else {
    prompt.textContent = "Cuando registres algunas reflexiones, aquí aparecerá una pregunta para seguir observando.";
  }

  const allRecords = document.querySelector("#all-records");
  const orderedRecords = sortEntries(visibleEntries);
  allRecords.innerHTML = orderedRecords.length
    ? orderedRecords.map(entryCard).join("")
    : emptyState("No hay reflexiones para mostrar con este filtro.");
}

function renderAll({ syncProfileForm = false } = {}) {
  renderDashboard();
  renderPatterns();
  renderPersonalization({ syncForm: syncProfileForm });
}

function runViewTransition(update) {
  if (shouldReduceMotion() || typeof document.startViewTransition !== "function") {
    update();
    return;
  }
  try {
    document.startViewTransition(update);
  } catch {
    update();
  }
}

function focusForView(viewName) {
  const focusTarget = {
    reflexionar: "#entry-situation",
    "mi-espacio": "#profile-name",
  }[viewName];
  if (focusTarget) window.setTimeout(() => document.querySelector(focusTarget)?.focus(), 80);
}

function syncHash(viewName) {
  if (window.location.hash === `#${viewName}`) return;
  try {
    history.replaceState(null, "", `#${viewName}`);
  } catch {
    // La navegación sigue funcionando si el entorno no permite actualizar el historial.
  }
}

function showView(viewName, { syncLocation = true, focus = true } = {}) {
  if (!VIEWS.has(viewName)) return;
  runViewTransition(() => {
    document.querySelectorAll("[data-panel]").forEach((panel) => {
      const visible = panel.dataset.panel === viewName;
      panel.hidden = !visible;
      panel.classList.toggle("is-visible", visible);
    });

    document.querySelectorAll(".nav-link").forEach((link) => {
      const active = link.dataset.view === viewName;
      link.classList.toggle("is-active", active);
      if (active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  });

  if (viewName === "patrones") renderPatterns();
  if (syncLocation) syncHash(viewName);
  if (focus) {
    window.scrollTo({ top: 0, behavior: shouldReduceMotion() ? "auto" : "smooth" });
    focusForView(viewName);
  }
}

function showToast(message) {
  window.clearTimeout(toastTimeout);
  toast.textContent = message;
  toast.hidden = false;
  toastTimeout = window.setTimeout(() => { toast.hidden = true; }, 3800);
}

function clearFormError() {
  formError.hidden = true;
  formError.textContent = "";
}

document.querySelectorAll(".nav-link").forEach((link) => {
  link.addEventListener("click", () => showView(link.dataset.view));
});

document.querySelectorAll("[data-view-target]").forEach((trigger) => {
  trigger.addEventListener("click", (event) => {
    event.preventDefault();
    showView(trigger.dataset.viewTarget);
  });
});

document.addEventListener("click", (event) => {
  const target = event.target.closest("button");
  if (!target) return;

  if (target.dataset.action === "new-reflection") showView("reflexionar");

  if (target.dataset.action === "delete-entry") {
    const card = target.closest("[data-entry-id]");
    const entry = entries.find((item) => item.id === card?.dataset.entryId);
    if (!entry) return;
    if (window.confirm("¿Eliminar esta reflexión? Esta acción no se puede deshacer.")) {
      entries = entries.filter((item) => item.id !== entry.id);
      const saved = saveEntries();
      renderAll();
      showToast(saved ? "La reflexión fue eliminada de este navegador." : "La reflexión se quitó de esta vista, pero el navegador no permitió guardar el cambio.");
    }
  }
});

intensityInput.addEventListener("input", () => {
  intensityValue.textContent = `${intensityInput.value} / 10`;
});

form.addEventListener("reset", () => {
  window.setTimeout(() => {
    intensityValue.textContent = "5 / 10";
    clearFormError();
    dateInput.value = localDateValue();
  }, 0);
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  clearFormError();

  const data = new FormData(form);
  const required = ["date", "emotion", "situation", "learning"];
  const missing = required.some((field) => !String(data.get(field) || "").trim());
  if (missing) {
    formError.textContent = "Completa la fecha, una emoción, lo que ocurrió y tu aprendizaje antes de guardar.";
    formError.hidden = false;
    return;
  }

  const entry = {
    id: uid(),
    createdAt: new Date().toISOString(),
    date: String(data.get("date")),
    emotion: String(data.get("emotion")).trim(),
    intensity: Number(data.get("intensity")),
    situation: String(data.get("situation")).trim(),
    thought: String(data.get("thought")).trim(),
    action: String(data.get("action")).trim(),
    result: String(data.get("result")).trim(),
    learning: String(data.get("learning")).trim(),
    discovery: String(data.get("discovery")).trim(),
  };

  entries.unshift(entry);
  const saved = saveEntries();
  form.reset();
  renderAll({ syncProfileForm: true });
  showView("inicio");
  showToast(saved ? "Tu reflexión quedó guardada en este navegador." : "La reflexión está visible ahora, pero el navegador no permitió guardarla al cerrar.");
});

profileNameInput.addEventListener("input", renderProfilePreview);
profileToneInput.addEventListener("change", renderProfilePreview);

profileForm.addEventListener("reset", () => {
  window.setTimeout(() => {
    profileNameInput.value = preferences.name;
    profileToneInput.value = preferences.tone;
    profileMotionInput.value = preferences.motion;
    renderProfilePreview();
  }, 0);
});

profileForm.addEventListener("submit", (event) => {
  event.preventDefault();
  preferences = normalizePreferences({
    name: profileNameInput.value,
    tone: profileToneInput.value,
    motion: profileMotionInput.value,
    configured: true,
  });
  const saved = savePreferences();
  renderAll({ syncProfileForm: true });
  showView("inicio");
  showToast(saved ? (preferences.name ? `Listo: Atlas te llamará ${preferences.name}.` : "Listo: Atlas respetará la forma de acompañamiento que elegiste.") : "La personalización está visible ahora, pero el navegador no permitió guardarla al cerrar.");
});

document.querySelector("#clear-personalization").addEventListener("click", () => {
  if (!preferences.configured && !preferences.name) {
    showToast("Aún no hay personalización que quitar.");
    return;
  }
  if (window.confirm("¿Quitar tu nombre y tus preferencias de Atlas? Tus reflexiones no se borrarán.")) {
    preferences = { ...DEFAULT_PREFERENCES };
    const saved = savePreferences();
    renderAll({ syncProfileForm: true });
    showToast(saved ? "Tu personalización fue eliminada. Tus reflexiones siguen intactas." : "La vista se restableció, pero el navegador no permitió guardar el cambio.");
  }
});

document.querySelector("#pattern-filter").addEventListener("change", renderPatterns);

document.querySelector("#export-data").addEventListener("click", () => {
  const backup = {
    schemaVersion: 2,
    exportedAt: new Date().toISOString(),
    preferences,
    entries,
  };
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `atlas-respaldo-${localDateValue()}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  showToast("Se preparó una copia JSON de tus datos y preferencias.");
});

document.querySelector("#clear-data").addEventListener("click", () => {
  if (!entries.length) {
    showToast("No hay datos que borrar.");
    return;
  }
  if (window.confirm("¿Borrar todas tus reflexiones de este navegador? No podrás recuperarlas desde Atlas.")) {
    entries = [];
    const saved = saveEntries();
    renderAll();
    showToast(saved ? "Se borraron todas las reflexiones locales." : "Las reflexiones se quitaron de esta vista, pero el navegador no permitió guardar el cambio.");
  }
});

window.addEventListener("hashchange", () => {
  const requestedView = window.location.hash.slice(1);
  if (VIEWS.has(requestedView)) showView(requestedView, { syncLocation: false, focus: false });
});

dateInput.value = localDateValue();
renderAll({ syncProfileForm: true });
const initialView = window.location.hash.slice(1);
showView(VIEWS.has(initialView) ? initialView : "inicio", { syncLocation: !VIEWS.has(initialView), focus: false });
