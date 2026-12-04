import React, { useState } from 'react';

export function ShopMiniCam({
  gameClock = '08:00',
  progressPercent = 0,
  shiftStats = { cupsSold: 0, revenue: 0, status: 'WORKING' },
  recentEvents = [],
  onDutyStaff = [],
  activeVehicle = null,
  onReturnToShop
}) {
  const [minimized, setMinimized] = useState(false);

  if (minimized) {
    return (
      <button
        type="button"
        onClick={() => setMinimized(false)}
        className="fixed top-4 right-4 z-50 flex items-center gap-2 bg-slate-900/95 text-white px-3 py-2 rounded-lg border border-slate-700 shadow-lg hover:bg-slate-800 text-xs font-mono transition"
      >
        <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
        <span>
          CAM QUÁN ({gameClock}) • {shiftStats.cupsSold} ly
        </span>
      </button>
    );
  }

  const staffList =
    onDutyStaff.length > 0
      ? onDutyStaff
      : [
          { id: 'nv1', name: 'NV #1', avatar: '🧑‍🍳' },
          { id: 'nv2', name: 'NV #2', avatar: '👩‍💼' }
        ];

  return (
    <div className="fixed top-4 right-4 z-50 w-64 bg-slate-950 rounded-xl border-2 border-slate-700 shadow-2xl overflow-hidden select-none">
      <div className="flex items-center justify-between px-2.5 py-1.5 bg-slate-900 border-b border-slate-800 text-[11px] font-mono text-slate-200">
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
          <span className="font-bold text-red-400">REC</span>
          <span className="text-slate-400">| CAM-01</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-emerald-400 font-semibold">{gameClock}</span>
          <button
            type="button"
            onClick={() => setMinimized(true)}
            className="text-slate-400 hover:text-white px-1 leading-none"
            title="Thu gọn camera"
          >
            —
          </button>
        </div>
      </div>

      <div className="w-full h-1 bg-slate-800">
        <div
          className="h-full bg-emerald-500 transition-all duration-500"
          style={{ width: `${Math.min(progressPercent, 100)}%` }}
        />
      </div>

      <div className="relative h-32 bg-gradient-to-b from-amber-100 to-orange-100 p-2 overflow-hidden">
        <div className="absolute bottom-0 inset-x-0 h-9 bg-amber-800 border-t-4 border-amber-600 flex items-center justify-between px-3">
          <span className="text-[10px] font-bold text-amber-200 tracking-wider">
            CHIBI MILK TEA
          </span>
          {activeVehicle && (
            <span className="text-[10px] bg-amber-950/70 text-amber-100 px-1.5 py-0.5 rounded">
              {activeVehicle.icon} {activeVehicle.name}
            </span>
          )}
        </div>

        <div className="relative z-10 flex items-end justify-center gap-3 h-20 pt-2">
          {staffList.map((st, idx) => (
            <div
              key={st.id || idx}
              className="flex flex-col items-center animate-bounce"
              style={{ animationDuration: `${1.1 + idx * 0.25}s` }}
            >
              <div className="text-2xl drop-shadow">{st.avatar || '🧑‍🍳'}</div>
              <span className="text-[9px] bg-slate-900/75 text-white px-1.5 rounded-full">
                {st.name}
              </span>
            </div>
          ))}
        </div>

        {shiftStats.status === 'OUT_OF_STOCK' && (
          <div className="absolute inset-0 bg-red-950/85 flex items-center justify-center text-center p-2 z-20">
            <span className="text-xs font-bold text-red-200 animate-pulse">
              HẾT NGUYÊN LIỆU! Nhân viên đang tạm nghỉ
            </span>
          </div>
        )}

        <div className="absolute top-2 left-2 flex flex-col gap-1 pointer-events-none z-20">
          {recentEvents.map((ev) => (
            <div
              key={ev.id}
              className="bg-emerald-600/95 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow"
            >
              {ev.text} • {ev.item} {ev.isRushHour ? '🔥' : ''}
            </div>
          ))}
        </div>

        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.12)_50%)] bg-[length:100%_4px]" />
      </div>

      <div className="px-2.5 py-1.5 bg-slate-900 flex items-center justify-between text-[11px]">
        <div className="text-slate-300">
          Đã bán: <strong className="text-amber-400">{shiftStats.cupsSold} ly</strong>
          <span className="text-slate-500 mx-1">|</span>
          <span className="text-emerald-400 font-semibold">
            +{Math.round((shiftStats.revenue || 0) / 1000)}k
          </span>
        </div>
        {onReturnToShop && (
          <button
            type="button"
            onClick={onReturnToShop}
            className="text-sky-400 hover:text-sky-300 font-medium underline"
          >
            Về quán →
          </button>
        )}
      </div>
    </div>
  );
}
