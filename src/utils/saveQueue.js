import { STORAGE_KEYS } from './constants.js';

export function readSaveQueue() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SAVE_QUEUE);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeSaveQueue(queue) {
  try {
    localStorage.setItem(STORAGE_KEYS.SAVE_QUEUE, JSON.stringify(queue || []));
  } catch {
    // storage lleno o bloqueado
  }
}

export function readBatchEdits() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.BATCH_EDITS);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function writeBatchEdits(edits) {
  try {
    localStorage.setItem(STORAGE_KEYS.BATCH_EDITS, JSON.stringify(edits || {}));
  } catch {
    // ignore
  }
}

export function readRegistrarDraft() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.REGISTRAR_DRAFT);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function writeRegistrarDraft(draft) {
  try {
    if (!draft) {
      localStorage.removeItem(STORAGE_KEYS.REGISTRAR_DRAFT);
    } else {
      localStorage.setItem(STORAGE_KEYS.REGISTRAR_DRAFT, JSON.stringify(draft));
    }
  } catch {
    // ignore
  }
}
