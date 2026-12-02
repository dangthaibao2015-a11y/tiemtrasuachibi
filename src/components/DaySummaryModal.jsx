import React from 'react';
import { GAME_CONSTANTS, formatVND } from '../data/gameConfig';

export default function DaySummaryModal({
  shopName,
  day,
  money,
  avgRating,
  dayReviews,
  summary,
  eodEvent,
  onOpenShop,
  onOpenGambling,
  onNextDay,
}) {
  const netProfit =
    summary.revenue +
    (summary.toppingRevenue || 0) +
    summary.tips +
    (summary.targetBonus || 0) +
    summary.gamblingNet +
    (eodEvent && eodEvent.moneyDelta > 0 ? eodEvent.moneyDelta : 0) -
    summary.ingredientCost -
    summary.appFee -
    summary.penalties -
    summary.scamLoss;

  const isBankrupt = money <= 0;

  return (
    <div style={overlayStyle}>
      <div style={modalStyle} className="pop-in">
        <div style={{ textAlign: 'center', marginBottom: 10 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#c2410c' }}>{shopName.toUpperCase()}</div>
          <h2 style={{ margin: '3px 0 0', fontSize: 20, color: '#431407' }}>
            Tổng Kết Ngày {day} · ⭐ {avgRating.toFixed(1)}
          </h2>
        </div>

        <div
          style={{
            background: summary.cupsSold >= GAME_CONSTANTS.MIN_DAILY_CUPS ? '#dcfce7' : '#fef3c7',
            border: `1.5px solid ${summary.cupsSold >= GAME_CONSTANTS.MIN_DAILY_CUPS ? '#22c55e' : '#f59e0b'}`,
            borderRadius: 10,
            padding: '7px 10px',
            marginBottom: 10,
            fontSize: 12.5,
            fontWeight: 800,
            textAlign: 'center',
            color: summary.cupsSold >= GAME_CONSTANTS.MIN_DAILY_CUPS ? '#166534' : '#92400e',
          }}
        >
          {summary.cupsSold >= GAME_CONSTANTS.MIN_DAILY_CUPS
            ? `🎯 Đạt chỉ tiêu ngày (${summary.cupsSold}/${GAME_CONSTANTS.MIN_DAILY_CUPS} khách) · Thưởng +${formatVND(GAME_CONSTANTS.DAILY_TARGET_BONUS)}`
            : `⚠️ Chưa đạt chỉ tiêu ngày (${summary.cupsSold}/${GAME_CONSTANTS.MIN_DAILY_CUPS} khách)`}
        </div>

        {eodEvent && (
          <div style={{ background: eodEvent.moneyDelta >= 0 ? '#dcfce7' : '#fee2e2', border: `2px solid ${eodEvent.moneyDelta >= 0 ? '#22c55e' : '#ef4444'}`, borderRadius: 12, padding: '9px 11px', marginBottom: 12 }}>
            <div style={{ fontWeight: 800, fontSize: 13.5, color: eodEvent.moneyDelta >= 0 ? '#166534' : '#991b1b' }}>
              ⚡ {eodEvent.title}
            </div>
            <div style={{ fontSize: 12, color: '#431407', marginTop: 3 }}>
              {eodEvent.desc} <strong>({eodEvent.moneyDelta >= 0 ? `+${formatVND(eodEvent.moneyDelta)}` : formatVND(eodEvent.moneyDelta)})</strong>
            </div>
          </div>
        )}

        <div style={{ background: '#ffffff', borderRadius: 12, border: '1px solid #fed7aa', padding: 11, marginBottom: 12 }}>
          <Row label="Ly giao đúng / Bị chửi trả lại" value={`${summary.cupsSold} đúng · ${summary.cupsRejected} sai (0đ)`} />
          <Row label="Doanh thu bán nước (ly nền)" value={`+${formatVND(summary.revenue)}`} color="#15803d" />
          <Row label="Doanh thu bán topping" value={`+${formatVND(summary.toppingRevenue || 0)}`} color="#15803d" />
          <Row label="Tiền tip khách thưởng" value={`+${formatVND(summary.tips)}`} color="#15803d" />
          {(summary.targetBonus || 0) > 0 && <Row label="Thưởng đạt chỉ tiêu 10 khách" value={`+${formatVND(summary.targetBonus)}`} color="#15803d" />}
          <Row label="Chiết khấu đơn App (20%)" value={`-${formatVND(summary.appFee)}`} color="#b91c1c" />
          <Row label="Vốn ly, ủ trà & nhập topping" value={`-${formatVND(summary.ingredientCost)}`} color="#b91c1c" />
          <Row label="Bị lừa (CK giả / lừa đảo)" value={`-${formatVND(summary.scamLoss)}`} color="#dc2626" />
          <Row label="Tiền phạt đô thị / sự cố" value={`-${formatVND(summary.penalties)}`} color="#dc2626" />
          <Row
            label="Đỏ đen (Bầu Cua / Bài Cào / Xì Dách)"
            value={summary.gamblingNet >= 0 ? `+${formatVND(summary.gamblingNet)}` : formatVND(summary.gamblingNet)}
            color={summary.gamblingNet >= 0 ? '#15803d' : '#dc2626'}
          />
          <div style={{ borderTop: '2px dashed #fdba74', margin: '7px 0' }} />
          <Row label="LỢI NHUẬN RÒNG NGÀY" value={netProfit >= 0 ? `+${formatVND(netProfit)}` : formatVND(netProfit)} color={netProfit >= 0 ? '#15803d' : '#dc2626'} bold />
          <Row label="TIỀN QUỸ HIỆN TẠI" value={formatVND(money)} color={money >= GAME_CONSTANTS.MILESTONE_MONEY ? '#15803d' : '#9a3412'} bold />
        </div>

        {dayReviews.length > 0 && (
          <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 10, padding: '8px 10px', marginBottom: 12, maxHeight: 110, overflowY: 'auto' }}>
            <div style={{ fontSize: 11.5, fontWeight: 800, color: '#92400e', marginBottom: 4 }}>💬 Đánh giá mới hôm nay:</div>
            {dayReviews.slice(0, 5).map((r, i) => (
              <div key={i} style={{ fontSize: 11.5, marginBottom: 4, color: '#431407' }}>
                <strong>{'⭐'.repeat(r.stars)}</strong> ({r.customer}): “{r.text}”
              </div>
            ))}
          </div>
        )}

        {!isBankrupt && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 10 }}>
            <button onClick={onOpenShop} style={{ ...actionBtn, background: '#f97316' }}>🛒 Chợ & Mở Món</button>
            <button onClick={onOpenGambling} style={{ ...actionBtn, background: '#059669' }}>🎲 Sới Đỏ Đen</button>
          </div>
        )}

        <button
          onClick={onNextDay}
          style={{ width: '100%', padding: '12px', borderRadius: 10, border: 'none', background: isBankrupt ? '#dc2626' : '#2563eb', color: '#fff', fontWeight: 800, fontSize: 15, cursor: 'pointer' }}
        >
          {isBankrupt ? 'Xem kết cục Phá Sản' : `Sang Ngày ${day + 1} →`}
        </button>
      </div>
    </div>
  );
}

function Row({ label, value, color = '#431407', bold = false }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: bold ? 14 : 12.5, fontWeight: bold ? 800 : 500, padding: '3px 0' }}>
      <span>{label}</span>
      <span style={{ color }}>{value}</span>
    </div>
  );
}

const overlayStyle = { position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 12, zIndex: 45 };
const modalStyle = { width: '100%', maxWidth: 480, maxHeight: '92vh', overflowY: 'auto', background: '#fff7ed', border: '3px solid #fb923c', borderRadius: 16, padding: 15, boxShadow: '0 20px 45px rgba(0,0,0,0.3)' };
const actionBtn = { padding: '10px', borderRadius: 10, border: 'none', color: '#fff', fontWeight: 700, fontSize: 13.5, cursor: 'pointer' };
