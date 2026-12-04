import React from 'react';

export function SyncStatusBadge({ syncStatus, onRefresh }) {
  const map = {
    LOADING: { label: 'Đang tải bản mới...', cls: 'bg-sky-100 text-sky-800' },
    SYNCED: { label: 'Đã đồng bộ', cls: 'bg-emerald-100 text-emerald-800' },
    CONFLICT_RELOADED: {
      label: 'Đã cập nhật bản mới từ máy khác',
      cls: 'bg-amber-100 text-amber-900'
    },
    ERROR: { label: 'Lỗi kết nối đồng bộ', cls: 'bg-rose-100 text-rose-800' },
    IDLE: { label: 'Chờ đồng bộ', cls: 'bg-slate-100 text-slate-700' }
  };

  const info = map[syncStatus] || map.IDLE;

  return (
    <div className="inline-flex items-center gap-2 text-xs">
      <span className={`px-2.5 py-1 rounded-full font-semibold ${info.cls}`}>
        {info.label}
      </span>
      {onRefresh && (
        <button
          type="button"
          onClick={onRefresh}
          className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium"
          title="Tải lại dữ liệu mới nhất từ server"
        >
          Tải lại
        </button>
      )}
    </div>
  );
}
