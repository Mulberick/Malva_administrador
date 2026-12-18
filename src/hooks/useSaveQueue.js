import { useCallback, useEffect, useRef, useState } from 'react';
import { postToSheet } from '../utils/api.js';
import { readSaveQueue, writeSaveQueue } from '../utils/saveQueue.js';

/**
 * Cola de guardado en segundo plano (0 ms de espera optimista):
 * - Guarda cada operación en localStorage antes de intentar enviarla.
 * - Worker secuencial protegido con useRef (evita ejecuciones simultáneas).
 * - Si hay 1 elemento, lo envía individualmente; si hay varios acumulados, usa `importBatch`.
 * - Preserva cualquier elemento nuevo agregado mientras una petición estaba en vuelo.
 * - Si hay error de red, pausa reintentos automáticos sin borrar localStorage y permite reintentar.
 * - Activa `beforeunload` mientras haya pendientes o se esté sincronizando.
 */
export function useSaveQueue({ scriptUrl, pin, onItemSynced, onAuthError, onToast }) {
  const [queue, setQueue] = useState(() => readSaveQueue());
  const [isSyncing, setIsSyncing] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [lastError, setLastError] = useState('');

  const processingRef = useRef(false);
  const pausedRef = useRef(false);
  const queueRef = useRef(queue);
  const scriptUrlRef = useRef(scriptUrl);
  const pinRef = useRef(pin);
  const onItemSyncedRef = useRef(onItemSynced);
  const onAuthErrorRef = useRef(onAuthError);
  const onToastRef = useRef(onToast);

  useEffect(() => {
    scriptUrlRef.current = scriptUrl;
    pinRef.current = pin;
    onItemSyncedRef.current = onItemSynced;
    onAuthErrorRef.current = onAuthError;
    onToastRef.current = onToast;
  });

  const commitQueue = useCallback((nextQueue) => {
    queueRef.current = nextQueue;
    writeSaveQueue(nextQueue);
    setQueue(nextQueue);
  }, []);

  const flushQueue = useCallback(async (force = false) => {
    if (processingRef.current) return;
    if (pausedRef.current && !force) return;
    if (!scriptUrlRef.current) {
      // En modo local no hay servidor remoto pendiente; limpiamos la cola para evitar alertas falsas
      if (queueRef.current.length > 0) {
        const snapshot = [...queueRef.current];
        commitQueue([]);
        snapshot.forEach((item) => {
          onItemSyncedRef.current?.(item, { ok: true, localOnly: true });
        });
      }
      return;
    }
    if (!queueRef.current.length) return;

    processingRef.current = true;
    pausedRef.current = false;
    setIsPaused(false);
    setIsSyncing(true);
    setLastError('');

    try {
      while (queueRef.current.length > 0) {
        // Tomamos una foto instantánea de lo que está pendiente en este momento
        const batch = [...queueRef.current];
        const sentTxIds = new Set(batch.map((b) => b.clientTxId));

        if (batch.length === 1) {
          const single = batch[0];
          const res = await postToSheet(scriptUrlRef.current, pinRef.current, {
            ...single.payload,
            clientTxId: single.clientTxId,
          });
          // Conserva elementos nuevos agregados mientras la petición estaba en vuelo
          const remaining = queueRef.current.filter((item) => !sentTxIds.has(item.clientTxId));
          commitQueue(remaining);
          onItemSyncedRef.current?.(single, res);
        } else {
          const res = await postToSheet(scriptUrlRef.current, pinRef.current, {
            action: 'importBatch',
            clientTxId: `BATCH-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
            items: batch.map((b) => ({
              clientTxId: b.clientTxId,
              payload: b.payload,
            })),
          });
          const resultsByTx = new Map();
          if (Array.isArray(res.results)) {
            res.results.forEach((r) => resultsByTx.set(r.clientTxId, r));
          }
          const remaining = queueRef.current.filter((item) => !sentTxIds.has(item.clientTxId));
          commitQueue(remaining);
          batch.forEach((item) => {
            onItemSyncedRef.current?.(item, resultsByTx.get(item.clientTxId) || { ok: true });
          });
        }
      }
    } catch (err) {
      pausedRef.current = true;
      setIsPaused(true);
      setLastError(err?.message || 'Error de red. Se pausó la sincronización.');
      if (err?.authError) {
        onAuthErrorRef.current?.(err.message);
      } else {
        onToastRef.current?.('Sin conexión. Tus datos siguen guardados en cola.');
      }
    } finally {
      processingRef.current = false;
      setIsSyncing(false);
    }
  }, [commitQueue]);

  const enqueue = useCallback(
    (item) => {
      const nextQueue = [...queueRef.current, item];
      commitQueue(nextQueue);
      // En modo conectado, inicia el worker en segundo plano sin bloquear la UI
      setTimeout(() => {
        flushQueue(false);
      }, 0);
    },
    [commitQueue, flushQueue]
  );

  const retry = useCallback(() => {
    flushQueue(true);
  }, [flushQueue]);

  // Reanudar automáticamente al recuperar conexión o volver a la pestaña/app
  useEffect(() => {
    const handleResume = () => {
      if (queueRef.current.length > 0 && !processingRef.current && scriptUrlRef.current) {
        flushQueue(true);
      }
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') handleResume();
    };
    window.addEventListener('online', handleResume);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('online', handleResume);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [flushQueue]);

  // Procesar cola persistida al abrir la app
  useEffect(() => {
    if (scriptUrl && queueRef.current.length > 0) {
      flushQueue(true);
    }
  }, [scriptUrl, flushQueue]);

  // Advertir antes de recargar/cerrar si hay elementos en cola o enviándose
  useEffect(() => {
    if (queue.length === 0 && !isSyncing) return;
    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [queue.length, isSyncing]);

  const pendingTxIds = new Set(queue.map((q) => q.clientTxId));
  const pendingEntityIds = new Set(
    queue.flatMap((q) => q.tempIds || []).map((id) => String(id))
  );

  return {
    queue,
    pendingCount: queue.length,
    isSyncing,
    isPaused,
    lastError,
    pendingTxIds,
    pendingEntityIds,
    hasPending: queue.length > 0 || isSyncing,
    enqueue,
    retry,
  };
}
