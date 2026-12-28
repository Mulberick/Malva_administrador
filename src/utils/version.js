export const APP_VERSION = '1.1';

export const VERSION_HISTORY = [
  {
    version: '1.1',
    date: '2026-12-27',
    notes: 'Botón de descarga/instalación movido a Configuración, control de versión visible y registro de cambios.',
  },
];

/**
 * Regla de versionado de MALVA:
 * 1.1 → 1.2 → ... → 1.99 → 1.1.1 → 1.1.2 → ... → 1.99.99
 */
export function getNextVersion(current = APP_VERSION) {
  const parts = String(current)
    .trim()
    .split('.')
    .map((n) => parseInt(n, 10) || 0);

  if (parts.length === 2) {
    const [major, minor] = parts;
    if (minor < 99) return `${major}.${minor + 1}`;
    return `${major}.1.1`;
  }
  if (parts.length >= 3) {
    const [major, minor, patch] = parts;
    if (patch < 99) return `${major}.${minor}.${patch + 1}`;
    if (minor < 99) return `${major}.${minor + 1}.1`;
    return `${major + 1}.1.1`;
  }
  return '1.1';
}
