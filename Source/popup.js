const noteBox = document.getElementById("note");
const notePreview = document.getElementById("notePreview");
const counter = document.getElementById("counter");
const selector = document.getElementById("noteSelector");
const renameInput = document.getElementById("renameInput");
const renameNoteBtn = document.getElementById("renameNote");
const newNoteBtn = document.getElementById("newNote");
const deleteBtn = document.getElementById("deleteBtn");
const confirmBox = document.getElementById("confirmBox");
const confirmDelete = document.getElementById("confirmDelete");
const cancelDelete = document.getElementById("cancelDelete");
const settingsBtn = document.getElementById("settingsBtn");
const settingsPanel = document.getElementById("settingsPanel");
const closeSettings = document.getElementById("closeSettings");
const versionInfo = document.getElementById("versionInfo");
const stickyNote = document.querySelector(".sticky");
const confirmDeleteToggle = document.getElementById("confirmDeleteToggle");
const richTextToggle = document.getElementById("richTextToggle");
const themeSelect = document.getElementById("themeSelect");
const exportBtn = document.getElementById("exportBtn");
const importBtn = document.getElementById("importBtn");
const importFile = document.getElementById("importFile");
const importStatus = document.getElementById("importStatus");

// Ordered list of note objects: { id, name, content, createdAt }
let notes = [];
let currentNote = "";
let settings = {
  confirmDelete: true,
  richText: true,
  theme: "classic"
};

/* ---------- Helpers ---------- */

function createNoteId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `note-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function compareNatural(a, b) {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
}

function getCurrentNote() {
  return notes.find(n => n.id === currentNote) || notes[0] || null;
}

function getNextNoteName() {
  const existingNames = new Set(notes.map(n => n.name));
  let maxNum = 0;

  notes.forEach(n => {
    const match = /^Note\s+(\d+)$/i.exec(n.name.trim());
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > maxNum) maxNum = num;
    }
  });

  let nextNum = Math.max(notes.length + 1, maxNum + 1);
  let candidate = `Note ${nextNum}`;
  while (existingNames.has(candidate)) {
    nextNum++;
    candidate = `Note ${nextNum}`;
  }
  return candidate;
}

function normalizeNotes(rawNotes, rawCurrentNote) {
  let list = [];
  let resolvedCurrentId = null;

  if (Array.isArray(rawNotes)) {
    list = rawNotes
      .filter(item => item && typeof item === "object" && !Array.isArray(item))
      .map((item, index) => ({
        id: (typeof item.id === "string" && item.id) ? item.id : createNoteId(),
        name: (typeof item.name === "string" && item.name.trim()) ? item.name.trim() : `Note ${index + 1}`,
        content: typeof item.content === "string" ? item.content : "",
        createdAt: typeof item.createdAt === "number" ? item.createdAt : index + 1
      }));

    if (typeof rawCurrentNote === "string") {
      const byId = list.find(n => n.id === rawCurrentNote);
      const byName = list.find(n => n.name === rawCurrentNote);
      resolvedCurrentId = (byId || byName)?.id || null;
    }
  } else if (rawNotes && typeof rawNotes === "object") {
    // Migrate legacy { [name]: content } map, sorting naturally so Note 10 follows Note 9
    const keys = Object.keys(rawNotes).sort(compareNatural);
    const baseTime = Date.now();

    list = keys.map((name, index) => ({
      id: createNoteId(),
      name,
      content: typeof rawNotes[name] === "string" ? rawNotes[name] : "",
      createdAt: baseTime + index
    }));

    if (typeof rawCurrentNote === "string") {
      const matched = list.find(n => n.name === rawCurrentNote);
      resolvedCurrentId = matched?.id || null;
    }
  }

  if (list.length === 0) {
    list.push({
      id: createNoteId(),
      name: "Note 1",
      content: "",
      createdAt: Date.now()
    });
  }

  if (!resolvedCurrentId) {
    resolvedCurrentId = list[0].id;
  }

  return { notes: list, currentNote: resolvedCurrentId };
}

function updateFontSize() {
  const len = noteBox.value.length;

  let size = 16;
  if (len > 400) size = 14;
  if (len > 800) size = 12;
  if (len > 1400) size = 10;

  noteBox.style.fontSize = size + "px";
  notePreview.style.fontSize = size + "px";
}

function updateCounter() {
  counter.textContent = `${noteBox.value.length} / 2048`;
}

function saveNotes() {
  chrome.storage.local.set({ notes, currentNote });
}

function saveSettings() {
  chrome.storage.local.set({ settings });
}

function refreshSelector() {
  selector.innerHTML = "";
  notes.forEach(note => {
    const option = document.createElement("option");
    option.value = note.id;
    option.textContent = note.name;
    selector.appendChild(option);
  });
  selector.value = currentNote;
}

function startRename() {
  const note = getCurrentNote();
  if (!note) return;

  selector.hidden = true;
  renameInput.hidden = false;
  renameInput.value = note.name;
  renameInput.focus();
  renameInput.select();
}

function finishRename(commit) {
  if (renameInput.hidden) return;

  const note = getCurrentNote();
  if (commit && note) {
    const trimmed = renameInput.value.trim();
    if (trimmed && trimmed !== note.name) {
      note.name = trimmed;
      refreshSelector();
      saveNotes();
    }
  }

  renameInput.hidden = true;
  selector.hidden = false;
}

/* ---------- Rich text (safe <b>/<i> only) ---------- */

function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function renderRichText(raw) {
  let safe = escapeHtml(raw);
  // Only these two whitelisted tag pairs get turned back into real markup.
  safe = safe.replace(/&lt;b&gt;([\s\S]*?)&lt;\/b&gt;/g, "<b>$1</b>");
  safe = safe.replace(/&lt;i&gt;([\s\S]*?)&lt;\/i&gt;/g, "<i>$1</i>");
  return safe.replace(/\n/g, "<br>");
}

function showEditMode() {
  notePreview.hidden = true;
  noteBox.hidden = false;
}

function showPreviewMode() {
  if (!settings.richText) return;
  if (noteBox.value.trim() === "") return;

  notePreview.innerHTML = renderRichText(noteBox.value);
  noteBox.hidden = true;
  notePreview.hidden = false;
}

function refreshNoteView() {
  // Always reset to a known state first so stale preview/edit
  // state from a previous note can't stick around.
  showEditMode();
  showPreviewMode();
}

/* ---------- Settings ---------- */

function applyTheme(theme) {
  document.body.dataset.theme = theme;
}

function applySettingsToUI() {
  confirmDeleteToggle.checked = settings.confirmDelete;
  richTextToggle.checked = settings.richText;
  themeSelect.value = settings.theme;
  applyTheme(settings.theme);
}

function showImportStatus(message) {
  importStatus.textContent = message;
  importStatus.hidden = false;
  setTimeout(() => {
    importStatus.hidden = true;
  }, 3000);
}

function normalizeSettings(raw) {
  const merged = Object.assign(
    { confirmDelete: true, richText: true, theme: "classic" },
    raw || {}
  );
  // Migrate the old "neo" theme value (now renamed "Modern")
  if (merged.theme === "neo") {
    merged.theme = "modern";
  }
  return merged;
}

function applyVersionToUI() {
  const manifest = (typeof chrome !== "undefined" && chrome.runtime && typeof chrome.runtime.getManifest === "function")
    ? chrome.runtime.getManifest()
    : null;

  if (manifest && manifest.version) {
    versionInfo.textContent = `Version ${manifest.version}`;
    versionInfo.hidden = false;
  } else {
    versionInfo.hidden = true;
  }
}

/* ---------- Load ---------- */

applyVersionToUI();

chrome.storage.local.get(["notes", "currentNote", "settings"], (data) => {
  const wasLegacy = !Array.isArray(data.notes);
  const normalized = normalizeNotes(data.notes, data.currentNote);
  notes = normalized.notes;
  currentNote = normalized.currentNote;
  settings = normalizeSettings(data.settings);

  if (wasLegacy) {
    saveNotes();
  }

  refreshSelector();
  const active = getCurrentNote();
  noteBox.value = active ? active.content : "";
  applySettingsToUI();

  updateCounter();
  updateFontSize();
  refreshNoteView();
});

/* ---------- Events ---------- */

noteBox.addEventListener("input", () => {
  const active = getCurrentNote();
  if (!active) return;

  active.content = noteBox.value;
  updateCounter();
  updateFontSize();
  saveNotes();
});

noteBox.addEventListener("blur", () => {
  showPreviewMode();
});

notePreview.addEventListener("click", () => {
  showEditMode();
  noteBox.focus();
});

selector.addEventListener("change", () => {
  currentNote = selector.value;
  const active = getCurrentNote();
  noteBox.value = active ? active.content : "";
  confirmBox.hidden = true;
  showEditMode();
  updateCounter();
  updateFontSize();
  saveNotes();
});

renameNoteBtn.addEventListener("mousedown", (e) => {
  if (!renameInput.hidden) {
    e.preventDefault();
  }
});

renameNoteBtn.addEventListener("click", () => {
  if (renameInput.hidden) {
    startRename();
  } else {
    finishRename(true);
  }
});

renameInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    finishRename(true);
  } else if (e.key === "Escape") {
    e.preventDefault();
    finishRename(false);
  }
});

renameInput.addEventListener("blur", () => {
  finishRename(true);
});

newNoteBtn.addEventListener("click", () => {
  finishRename(true);

  const newNote = {
    id: createNoteId(),
    name: getNextNoteName(),
    content: "",
    createdAt: Date.now()
  };

  notes.push(newNote);
  currentNote = newNote.id;
  confirmBox.hidden = true;

  refreshSelector();
  noteBox.value = "";
  showEditMode();
  updateCounter();
  updateFontSize();
  saveNotes();
});

/* ---------- Delete Logic ---------- */

deleteBtn.addEventListener("click", () => {
  if (settings.confirmDelete) {
    confirmBox.hidden = false;
  } else {
    performDelete();
  }
});

cancelDelete.addEventListener("click", () => {
  confirmBox.hidden = true;
});

function performDelete() {
  if (notes.length <= 1) {
    // Clear contents only when only one note remains
    const active = getCurrentNote();
    if (active) {
      active.content = "";
    }
    noteBox.value = "";
  } else {
    // Fully delete note and fall back to the first note in creation order
    notes = notes.filter(n => n.id !== currentNote);
    currentNote = notes[0].id;
  }

  refreshSelector();
  const active = getCurrentNote();
  noteBox.value = active ? active.content : "";
  showEditMode();

  updateCounter();
  updateFontSize();
  saveNotes();

  confirmBox.hidden = true;
}

confirmDelete.addEventListener("click", performDelete);

/* ---------- Settings Panel ---------- */

function openSettingsPanel() {
  finishRename(true);
  stickyNote.hidden = true;
  settingsPanel.hidden = false;
}

function closeSettingsPanel() {
  settingsPanel.hidden = true;
  stickyNote.hidden = false;
  refreshNoteView();
}

settingsBtn.addEventListener("click", () => {
  if (settingsPanel.hidden) {
    openSettingsPanel();
  } else {
    closeSettingsPanel();
  }
});

closeSettings.addEventListener("click", closeSettingsPanel);

confirmDeleteToggle.addEventListener("change", () => {
  settings.confirmDelete = confirmDeleteToggle.checked;
  saveSettings();
});

richTextToggle.addEventListener("change", () => {
  settings.richText = richTextToggle.checked;
  saveSettings();
  refreshNoteView();
});

themeSelect.addEventListener("change", () => {
  settings.theme = themeSelect.value;
  applyTheme(settings.theme);
  saveSettings();
});

/* ---------- Export / Import ---------- */

exportBtn.addEventListener("click", () => {
  const payload = { notes, currentNote, settings };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = "sticky-notes-backup.json";
  a.click();

  URL.revokeObjectURL(url);
});

importBtn.addEventListener("click", () => {
  importFile.click();
});

importFile.addEventListener("change", () => {
  const file = importFile.files[0];
  if (!file) return;

  const reader = new FileReader();

  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);

      if (!data || !data.notes || typeof data.notes !== "object") {
        throw new Error("Missing notes in file");
      }

      const isArrayNotes = Array.isArray(data.notes) && data.notes.every(
        item => item && typeof item === "object" && !Array.isArray(item) &&
          (typeof item.content === "string" || typeof item.name === "string")
      );
      const isObjectNotes = !Array.isArray(data.notes) &&
        Object.values(data.notes).every(val => typeof val === "string");

      if (!isArrayNotes && !isObjectNotes) {
        throw new Error("Invalid notes format in file");
      }

      finishRename(false);
      const normalized = normalizeNotes(data.notes, data.currentNote);
      notes = normalized.notes;
      currentNote = normalized.currentNote;

      if (data.settings && typeof data.settings === "object") {
        settings = normalizeSettings(data.settings);
        applySettingsToUI();
      }

      refreshSelector();
      const active = getCurrentNote();
      noteBox.value = active ? active.content : "";
      updateCounter();
      updateFontSize();
      refreshNoteView();
      saveNotes();
      saveSettings();

      showImportStatus("Notes imported successfully.");
    } catch (err) {
      showImportStatus("Couldn't read that file — is it a valid backup?");
    }
  };

  reader.readAsText(file);
  importFile.value = "";
});
