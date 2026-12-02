import React from 'react';
import { GAME_CONSTANTS, formatVND } from '../data/gameConfig';

export default function DaySummaryModal({
  day,
  money,
  summary,
  eodEvent,
  onOpenShop,
  onOpenGambling,
  onNextDay,
}) {
  const netProfit =
    summary.revenue +
    summary.tips +
    summary.gamblingNet +
    (eodEvent && eodEvent.moneyDelta > 0 ? eodEvent.moneyDelta : 0) -
    summary.ingredientCost -
    summary.penalties -
    summary.scamLoss;

  const isFinalDay = day >= GAME_CONSTANTS.MAX_DAYS;
  const isBankrupt = money <= 0;

  return (
    <div style={overlayStyle}>
      <div style={modalStyle} className="pop-in">
        <div style={{ textAlign: 'center', marginBottom: 12 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#c2410c', letterSpacing: 0.5 }}>
            SAO KÊ ĐÓNG QUÁN CUỐI NGÀY
          </div>
          <h2 style={{ margin: '4px 0 0', fontSize: 22, color: '#431407' }}>
            Tổng Kết Ngày {day}/{GAME_CONSTANTS.MAX_DAYS}
          </h2>
        </div>

        {/* Biến cố bất ngờ cuối ngày */}
        {eodEvent && (
          <div
            style={{
              background: eodEvent.moneyDelta >= 0 ? '#dcfce7' : '#fee2e2',
              border: `2px solid ${eodEvent.moneyDelta >= 0 ? '#22c55e' : '#ef4444'}`,
              borderRadius: 12,
              padding: '10px 12px',
              marginBottom: 14,
            }}
          >
            <div style={{ fontWeight: 800, fontSize: 14, color: eodEvent.moneyDelta >= 0 ? '#166534' : '#991b1b' }}>
              ⚡ Biến cố bất ngờ: {eodEvent.title}
            </div>
            <div style={{ fontSize: 12.5, color: '#431407', marginTop: 4, lineHeight: 1.45 }}>
              {eodEvent.desc}{' '}
              <strong>({eodEvent.moneyDelta >= 0 ? `+${formatVND(eodEvent.moneyDelta)}` : formatVND(eodEvent.moneyDelta)})</strong>
            </div>
          </div>
        )}

        {/* Bảng sao kê thu chi */}
        <div style={{ background: '#ffffff', borderRadius: 12, border: '1px solid #fed7aa', padding: 12, marginBottom: 14 }}>
          <Row label="Số ly đã bán thành công" value={`${summary.cupsSold} ly`} />
          <Row label="Doanh thu bán trà sữa" value={`+${formatVND(summary.revenue)}`} color="#15803d" />
          <Row label="Tiền tip từ khách hài lòng" value={`+${formatVND(summary.tips)}`} color="#15803d" />
          <Row label="Vốn ly nền & nhập topping" value={`-${formatVND(summary.ingredientCost)}`} color="#b91c1c" />
          <Row label="Tiền bị lừa (CK giả / lừa đảo)" value={`-${formatVND(summary.scamLoss)}`} color="#dc2626" />
          <Row label="Tiền phạt đô thị / sự cố" value={`-${formatVND(summary.penalties)}`} color="#dc2626" />
          <Row
            label="Đỏ đen (Bài Cào / Xì Dách)"
            value={summary.gamblingNet >= 0 ? `+${formatVND(summary.gamblingNet)}` : formatVND(summary.gamblingNet)}
            color={summary.gamblingNet >= 0 ? '#15803d' : '#dc2626'}
          />
          <div style={{ borderTop: '2px dashed #fdba74', margin: '8px 0' }} />
          <Row
            label="LỢI NHUẬN RÒNG NGÀY"
            value={netProfit >= 0 ? `+${formatVND(netProfit)}` : formatVND(netProfit)}
            color={netProfit >= 0 ? '#15803d' : '#dc2626'}
            bold
          />
          <Row
            label="TIỀN QUỸ HIỆN TẠI"
            value={formatVND(money)}
            color={money >= GAME_CONSTANTS.GOAL_MONEY ? '#15803d' : '#9a3412'}
            bold
          />
        </div>

        {/* Hành động cuối ngày */}
        {!isBankrupt && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 10 }}>
            <button onClick={onOpenShop} style={{ ...actionBtn, background: '#f97316' }}>
              🛒 Chợ Topping & Shop
            </button>
            <button onClick={onOpenGambling} style={{ ...actionBtn, background: '#059669' }}>
              🃏 Ghé Sới Bài (Đỏ đen)
            </button>
          </div>
        )}

        <button
          onClick={onNextDay}
          style={{
            width: '100%',
            padding: '12px',
            borderRadius: 10,
            border: 'none',
            background: isBankrupt ? '#dc2626' : '#2563eb',
            color: '#fff',
            fontWeight: 800,
            fontSize: 15,
            cursor: 'pointer',
          }}
        >
          {isBankrupt
            ? 'Xem kết cục Phá Sản'
            : isFinalDay
            ? 'Chốt sổ 7 ngày — Xem kết quả!'
            : `Sang Ngày ${day + 1} →`}
        </button>
      </div>
    </div>
  );
}

function Row({ label, value, color = '#431407', bold = false }) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        fontSize: bold ? 14.5 : 13,
        fontWeight: bold ? 800 : 500,
        padding: '4px 0',
      }}
    >
      <span>{label}</span>
      <span style={{ color }}>{value}</span>
    </div>
  );
}

const overlayStyle = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(15, 23, 42, 0.65)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 14,
  zIndex: 45,
};

const modalStyle = {
  width: '100%',
  maxWidth: 480,
  maxHeight: '90vh',
  overflowY: 'auto',
  background: '#fff7ed',
  border: '3px solid #fb923c',
  borderRadius: 16,
  padding: 18,
  boxShadow: '0 20px 45px rgba(0,0,0,0.3)',
};

const actionBtn = {
  padding: '10px',
  borderRadius: 10,
  border: 'none',
  color: '#fff',
  fontWeight: 700,
  fontSize: 13.5,
  cursor: 'pointer',
};
