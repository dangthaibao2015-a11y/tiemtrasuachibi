import React, { useState } from 'react';

export const GARAGE_VEHICLES_V2 = [
  {
    slot: 1,
    id: 'scooter_red',
    name: 'Xe Tay Ga Đỏ Chibi',
    type: 'Tay ga',
    price: 120000,
    speedBonus: 'Di chuyển nhanh +10%',
    icon: '🛵',
  },
  {
    slot: 2,
    id: 'van_tea',
    name: 'Xe Tải Giao Trà Sữa',
    type: 'Xe tải',
    price: 260000,
    speedBonus: 'Tăng sức chứa kho +30',
    icon: '🚐',
  },
  {
    slot: 3,
    id: 'pickup_river',
    name: 'Bán Tải Đi Hồ Câu',
    type: 'Bán tải',
    price: 380000,
    speedBonus: 'Câu cá thêm +15% giá trị',
    icon: '🛻',
  },
  {
    slot: 4,
    id: 'retro_car',
    name: 'Xe Cổ Dạo Phố',
    type: 'Ô tô',
    price: 550000,
    speedBonus: 'Thu hút khách quen +15%',
    icon: '🚗',
  },
  {
    slot: 5,
    id: 'sport_coupe',
    name: 'Xe Thể Thao Vàng',
    type: 'Thể thao',
    price: 850000,
    speedBonus: 'Chuyển khu vực siêu tốc',
    icon: '🏎️',
  },
  {
    slot: 6,
    id: 'electric_suv',
    name: 'SUV Điện Hiện Đại',
    type: 'SUV',
    price: 1200000,
    speedBonus: 'Tiết kiệm chi phí ca +10%',
    icon: '🚙',
  },
  {
    slot: 7,
    id: 'food_truck',
    name: 'Xe Lưu Động Chibi VIP',
    type: 'Lưu động',
    price: 1800000,
    speedBonus: 'Tăng doanh thu tự bán +20%',
    icon: '🚚',
  },
  {
    slot: 8,
    id: 'royal_limo',
    name: 'Siêu Xe Hoàng Gia',
    type: 'Siêu xe',
    price: 2500000,
    speedBonus: 'Danh tiếng quán tối đa',
    icon: '🚘',
  },
];

export function GarageModal({
  isOpen = true,
  onClose,
  money = 0,
  garageState = {},
  onUpdateGame,
  vehicles = GARAGE_VEHICLES_V2,
}) {
  const [selectedSlot, setSelectedSlot] = useState(1);

  if (isOpen === false) return null;

  const ownedIds = Array.isArray(garageState.ownedIds)
    ? garageState.ownedIds
    : garageState.ownedVehicleIds || [];
  const activeId = garageState.activeId ?? garageState.activeVehicleId ?? null;

  const currentVehicle =
    vehicles.find((v) => v.slot === selectedSlot) || vehicles[0];
  const isOwned = ownedIds.includes(currentVehicle.id);
  const isEquipped = activeId === currentVehicle.id;

  const handleBuy = (veh) => {
    if (money < veh.price || ownedIds.includes(veh.id)) return;
    if (typeof onUpdateGame === 'function') {
      onUpdateGame((prev) => {
        const g = prev.garage || {};
        const prevOwned = Array.isArray(g.ownedIds) ? g.ownedIds : [];
        return {
          ...prev,
          money: prev.money - veh.price,
          garage: {
            ...g,
            ownedIds: [...prevOwned, veh.id],
            activeId: g.activeId ?? veh.id,
          },
        };
      });
    }
  };

  const handleSelect = (vehId) => {
    if (typeof onUpdateGame === 'function') {
      onUpdateGame((prev) => ({
        ...prev,
        garage: {
          ...(prev.garage || {}),
          activeId: vehId,
        },
      }));
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-2xl border-2 border-amber-200 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-xl font-extrabold text-slate-800">
              GARAGE 8 Ô XE • TIỆM TRÀ SỮA CHIBI
            </h2>
            <p className="text-xs text-slate-500">
              Chọn 1 trong 8 ô để xem thông tin, mua xe hoặc đổi xe đang lái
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

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {vehicles.map((veh) => {
            const owned = ownedIds.includes(veh.id);
            const equipped = activeId === veh.id;
            const activeTab = selectedSlot === veh.slot;

            return (
              <button
                key={veh.slot}
                type="button"
                onClick={() => setSelectedSlot(veh.slot)}
                className={`p-3 rounded-xl border-2 text-left transition flex flex-col justify-between gap-2 ${
                  activeTab
                    ? 'border-amber-500 bg-amber-50 shadow-sm'
                    : 'border-slate-200 bg-white hover:border-amber-300'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-500">
                  <span>Ô #{veh.slot}</span>
                  {equipped ? (
                    <span className="bg-emerald-600 text-white px-1.5 py-0.5 rounded text-[10px] font-bold">
                      Đang lái
                    </span>
                  ) : owned ? (
                    <span className="bg-sky-100 text-sky-800 px-1.5 py-0.5 rounded text-[10px] font-semibold">
                      Đã mua
                    </span>
                  ) : (
                    <span className="text-slate-400">Trống</span>
                  )}
                </div>

                <div className="text-center py-1">
                  <div className="text-3xl">{veh.icon}</div>
                  <div className="text-xs font-bold text-slate-800 mt-1 line-clamp-1">
                    {veh.name}
                  </div>
                </div>

                <div className="text-[11px] font-semibold text-amber-800 text-center">
                  {veh.price.toLocaleString('vi-VN')}đ
                </div>
              </button>
            );
          })}
        </div>

        <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="text-4xl">{currentVehicle.icon}</div>
            <div>
              <div className="text-sm font-extrabold text-slate-800">
                Ô #{currentVehicle.slot}: {currentVehicle.name}
              </div>
              <div className="text-xs text-slate-600">
                Loại: {currentVehicle.type} • Hiệu ứng: {currentVehicle.speedBonus}
              </div>
              <div className="text-xs font-bold text-emerald-700 mt-0.5">
                Giá: {currentVehicle.price.toLocaleString('vi-VN')}đ
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isOwned ? (
              <button
                type="button"
                disabled={money < currentVehicle.price}
                onClick={() => handleBuy(currentVehicle)}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-40 text-white text-xs font-bold shadow transition"
              >
                Mua xe này
              </button>
            ) : !isEquipped ? (
              <button
                type="button"
                onClick={() => handleSelect(currentVehicle.id)}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow transition"
              >
                Chọn xe này
              </button>
            ) : (
              <span className="px-4 py-2 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-bold">
                Đang sử dụng
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default GarageModal;