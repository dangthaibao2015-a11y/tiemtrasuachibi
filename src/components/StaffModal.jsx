import React, { useState } from 'react';

const DEFAULT_STAFF_ROSTER = [
  {
    id: 'nv_linh',
    name: 'Linh',
    role: 'Pha chế chính',
    hireCost: 150000,
    hourlyWage: 25000,
    bonusText: 'Pha nhanh +12% tốc độ bán',
    avatar: '🧑‍🍳'
  },
  {
    id: 'nv_minh',
    name: 'Minh',
    role: 'Thu ngân & đóng gói',
    hireCost: 140000,
    hourlyWage: 25000,
    bonusText: 'Giảm hao hụt nguyên liệu',
    avatar: '👩‍💼'
  },
  {
    id: 'nv_bao',
    name: 'Bảo',
    role: 'Chuẩn bị topping',
    hireCost: 160000,
    hourlyWage: 25000,
    bonusText: 'Tăng khách giờ cao điểm',
    avatar: '👨‍🍳'
  },
  {
    id: 'nv_thu',
    name: 'Thư',
    role: 'Chăm sóc khách',
    hireCost: 180000,
    hourlyWage: 25000,
    bonusText: 'Tăng tip & đánh giá quán',
    avatar: '💁‍♀️'
  }
];

export function StaffModal({
  isOpen,
  onClose,
  money = 0,
  hiredStaffIds = ['nv_linh', 'nv_minh'],
  onDutyStaffIds = ['nv_linh', 'nv_minh'],
  isShiftActive = false,
  onHireStaff,
  onToggleOnDuty,
  roster = DEFAULT_STAFF_ROSTER
}) {
  const [selectedId, setSelectedId] = useState(roster[0]?.id || 'nv_linh');

  if (!isOpen) return null;

  const current = roster.find((s) => s.id === selectedId) || roster[0];
  const isHired = hiredStaffIds.includes(current.id);
  const isOnDuty = onDutyStaffIds.includes(current.id);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-2xl border-2 border-amber-200 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-xl font-extrabold text-slate-800">
              NHÂN VIÊN TIỆM TRÀ SỮA CHIBI
            </h2>
            <p className="text-xs text-slate-500">
              Lương ca: 25.000đ/giờ game • Đang trực ca: {onDutyStaffIds.length} người
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm font-mono font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-lg">
              {Math.round(money).toLocaleString('vi-VN')}đ
            </span>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
            >
              Đóng
            </button>
          </div>
        </div>

        {/* Danh sách nhân viên */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {roster.map((staff) => {
            const hired = hiredStaffIds.includes(staff.id);
            const active = onDutyStaffIds.includes(staff.id);
            const selected = current.id === staff.id;

            return (
              <button
                key={staff.id}
                type="button"
                onClick={() => setSelectedId(staff.id)}
                className={`p-3.5 rounded-xl border-2 text-left transition flex items-center justify-between gap-3 ${
                  selected
                    ? 'border-amber-500 bg-amber-50'
                    : 'border-slate-200 bg-white hover:border-amber-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="text-3xl">{staff.avatar}</div>
                  <div>
                    <div className="text-sm font-extrabold text-slate-800">
                      {staff.name}
                    </div>
                    <div className="text-xs text-slate-600">{staff.role}</div>
                    <div className="text-[11px] text-amber-800 font-semibold mt-0.5">
                      {staff.bonusText}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  {!hired ? (
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-lg">
                      Thuê {staff.hireCost.toLocaleString('vi-VN')}đ
                    </span>
                  ) : active ? (
                    <span className="text-[11px] font-bold text-white bg-emerald-600 px-2 py-1 rounded-lg">
                      Đang trực ca
                    </span>
                  ) : (
                    <span className="text-[11px] font-semibold text-slate-700 bg-slate-100 px-2 py-1 rounded-lg">
                      Nghỉ ca
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Thanh thao tác cho nhân viên đang chọn */}
        <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="text-4xl">{current.avatar}</div>
            <div>
              <div className="text-sm font-extrabold text-slate-800">
                {current.name} — {current.role}
              </div>
              <div className="text-xs text-slate-600">
                Lương: {current.hourlyWage.toLocaleString('vi-VN')}đ/giờ • Phí nhận việc:{' '}
                {current.hireCost.toLocaleString('vi-VN')}đ
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isHired ? (
              <button
                type="button"
                disabled={money < current.hireCost}
                onClick={() => onHireStaff?.(current)}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-40 text-white text-xs font-bold shadow transition"
              >
                Thuê nhân viên
              </button>
            ) : (
              <button
                type="button"
                disabled={isShiftActive}
                onClick={() => onToggleOnDuty?.(current.id)}
                className={`px-4 py-2 rounded-xl text-white text-xs font-bold shadow transition disabled:opacity-40 ${
                  isOnDuty
                    ? 'bg-slate-600 hover:bg-slate-700'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {isOnDuty ? 'Cho nghỉ ca này' : 'Xếp vào ca trực'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
