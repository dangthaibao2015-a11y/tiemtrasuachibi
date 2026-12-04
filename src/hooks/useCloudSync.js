import { useState, useEffect, useRef, useCallback } from 'react';

const DEFAULT_DEVICE_ID = () => {
  try {
    const existing = window.localStorage.getItem('chibi_device_id');
    if (existing) return existing;
    const created = `dev_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    window.localStorage.setItem('chibi_device_id', created);
    return created;
  } catch {
    return `dev_${Math.random().toString(36).slice(2, 8)}`;
  }
};

/**
 * Hook đồng bộ chống ghi đè lùi giữa PC và Điện thoại:
 * - Luôn ưu tiên tải bản mới nhất khi mở / quay lại tab / focus màn hình.
 * - Chỉ ghi lên server khi đã tải xong lần đầu (isHydrated = true) và version/updatedAt không cũ hơn server.
 * - Nếu server trả về dữ liệu mới hơn -> tự cập nhật state máy hiện tại thay vì đè lùi.
 */
export function useCloudSync({
  endpoint = '/api/game-state',
  playerKey = 'default_player',
  localState,
  onApplyRemoteState,
  pollIntervalMs = 8000
}) {
  const [isHydrated, setIsHydrated] = useState(false);
  const [syncStatus, setSyncStatus] = useState('IDLE'); // IDLE | LOADING | SYNCED | CONFLICT_RELOADED | ERROR
  const [lastUpdatedAt, setLastUpdatedAt] = useState(0);
  const [serverVersion, setServerVersion] = useState(0);

  const deviceIdRef = useRef(DEFAULT_DEVICE_ID());
  const isSavingRef = useRef(false);
  const hydratedRef = useRef(false);
  const versionRef = useRef(0);
  const updatedAtRef = useRef(0);
  const applyRemoteRef = useRef(onApplyRemoteState);
  applyRemoteRef.current = onApplyRemoteState;

  const latestStateRef = useRef(localState);
  latestStateRef.current = localState;

  const pullLatest = useCallback(async () => {
    if (!endpoint) {
      hydratedRef.current = true;
      setIsHydrated(true);
      setSyncStatus('SYNCED');
      return null;
    }

    try {
      setSyncStatus((prev) => (hydratedRef.current ? prev : 'LOADING'));
      const url = `${endpoint}?playerKey=${encodeURIComponent(playerKey)}`;
      const res = await fetch(url, { method: 'GET', cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const data = await res.json();
      const remoteRecord = data?.state ? data : data?.data;
      if (!remoteRecord || !remoteRecord.state) {
        hydratedRef.current = true;
        setIsHydrated(true);
        setSyncStatus('SYNCED');
        return null;
      }

      const remoteUpdatedAt = Number(remoteRecord.updatedAt || 0);
      const remoteVersion = Number(remoteRecord.version || 0);

      const isNewer =
        remoteVersion > versionRef.current ||
        (remoteVersion === versionRef.current && remoteUpdatedAt > updatedAtRef.current);

      if (isNewer || !hydratedRef.current) {
        versionRef.current = Math.max(versionRef.current, remoteVersion);
        updatedAtRef.current = Math.max(updatedAtRef.current, remoteUpdatedAt);
        setServerVersion(versionRef.current);
        setLastUpdatedAt(updatedAtRef.current);

        if (hydratedRef.current && remoteRecord.deviceId !== deviceIdRef.current) {
          applyRemoteRef.current?.(remoteRecord.state);
          setSyncStatus('CONFLICT_RELOADED');
        } else if (!hydratedRef.current) {
          applyRemoteRef.current?.(remoteRecord.state);
          setSyncStatus('SYNCED');
        }
      } else {
        setSyncStatus('SYNCED');
      }

      hydratedRef.current = true;
      setIsHydrated(true);
      return remoteRecord;
    } catch {
      hydratedRef.current = true;
      setIsHydrated(true);
      setSyncStatus('ERROR');
      return null;
    }
  }, [endpoint, playerKey]);

  const pushState = useCallback(
    async (stateToSave) => {
      if (!endpoint || !hydratedRef.current || isSavingRef.current) return;

      isSavingRef.current = true;
      try {
        const now = Date.now();
        const nextVersion = versionRef.current + 1;

        const payload = {
          playerKey,
          deviceId: deviceIdRef.current,
          version: nextVersion,
          updatedAt: now,
          state: stateToSave
        };

        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        const data = await res.json().catch(() => ({}));

        // Nếu server báo bản trên server mới hơn -> không đè lùi, nạp bản server về
        if (res.status === 409 && data?.latest) {
          const serverVer = Number(data.latest.version || nextVersion);
          const serverTime = Number(data.latest.updatedAt || now);
          versionRef.current = serverVer;
          updatedAtRef.current = serverTime;
          setServerVersion(serverVer);
          setLastUpdatedAt(serverTime);
          if (data.latest.state) {
            applyRemoteRef.current?.(data.latest.state);
          }
          setSyncStatus('CONFLICT_RELOADED');
          return;
        }

        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const savedVer = Number(data?.version || nextVersion);
        const savedAt = Number(data?.updatedAt || now);
        versionRef.current = savedVer;
        updatedAtRef.current = savedAt;
        setServerVersion(savedVer);
        setLastUpdatedAt(savedAt);
        setSyncStatus('SYNCED');
      } catch {
        setSyncStatus('ERROR');
      } finally {
        isSavingRef.current = false;
      }
    },
    [endpoint, playerKey]
  );

  // Tải bản mới nhất khi mở game + khi quay lại tab / focus trên điện thoại
  useEffect(() => {
    pullLatest();

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        pullLatest();
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    const timer =
      pollIntervalMs > 0 ? window.setInterval(pullLatest, pollIntervalMs) : null;

    return () => {
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      if (timer) window.clearInterval(timer);
    };
  }, [pullLatest, pollIntervalMs]);

  // Tự lưu khi state thay đổi (chỉ chạy sau khi đã load xong dữ liệu mới nhất)
  const serializedRef = useRef('');
  useEffect(() => {
    if (!hydratedRef.current) return;
    const serialized = JSON.stringify(localState);
    if (serialized === serializedRef.current) return;
    serializedRef.current = serialized;

    const timeout = window.setTimeout(() => {
      pushState(latestStateRef.current);
    }, 350);

    return () => window.clearTimeout(timeout);
  }, [localState, pushState]);

  return {
    isHydrated,
    syncStatus,
    lastUpdatedAt,
    serverVersion,
    pullLatest,
    pushNow: () => pushState(latestStateRef.current)
  };
}
