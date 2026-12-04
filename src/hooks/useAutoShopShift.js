import { useState, useEffect, useRef, useCallback } from 'react';

const REAL_SHIFT_SECONDS = 300; // 5 phút thực tế = 1 ca làm việc
const GAME_SHIFT_HOURS = 8;     // 8 tiếng trong game (08:00 -> 16:00)
const HOURLY_WAGE = 25000;      // 25.000đ / giờ game / nhân viên

export function useAutoShopShift({
  isShiftActive,
  staffCount = 2,
  menuItems = [],
  inventory = {},
  onUpdateMoney,
  onConsumeStock,
  onShiftComplete
}) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [recentEvents, setRecentEvents] = useState([]);
  const [shiftStats, setShiftStats] = useState({
    revenue: 0,
    ingredientCost: 0,
    cupsSold: 0,
    itemBreakdown: {},
    status: 'IDLE'
  });

  const statsRef = useRef(shiftStats);
  statsRef.current = shiftStats;

  const inventoryRef = useRef(inventory);
  inventoryRef.current = inventory;

  const menuRef = useRef(menuItems);
  menuRef.current = menuItems;

  const callbacksRef = useRef({ onUpdateMoney, onConsumeStock, onShiftComplete });
  callbacksRef.current = { onUpdateMoney, onConsumeStock, onShiftComplete };

  const elapsedRef = useRef(0);
  const finalizedRef = useRef(false);

  useEffect(() => {
    if (isShiftActive) {
      finalizedRef.current = false;
      elapsedRef.current = 0;
      setElapsedSeconds(0);
      setRecentEvents([]);
      setShiftStats({
        revenue: 0,
        ingredientCost: 0,
        cupsSold: 0,
        itemBreakdown: {},
        status: 'WORKING'
      });
    } else {
      setShiftStats((prev) => ({ ...prev, status: 'IDLE' }));
    }
  }, [isShiftActive]);

  const simulateOneSale = useCallback((currentGameHour) => {
    const currentMenu = menuRef.current;
    const currentInv = inventoryRef.current;

    const availableItems = currentMenu.filter((item) =>
      checkStock(item.ingredients, currentInv)
    );

    if (availableItems.length === 0) {
      setShiftStats((s) => ({ ...s, status: 'OUT_OF_STOCK' }));
      return;
    }

    const picked = availableItems[Math.floor(Math.random() * availableItems.length)];
    const cost = picked.cost || 0;

    callbacksRef.current.onConsumeStock?.(picked.ingredients);
    callbacksRef.current.onUpdateMoney?.(picked.price);

    setShiftStats((prev) => ({
      ...prev,
      status: 'WORKING',
      revenue: prev.revenue + picked.price,
      ingredientCost: prev.ingredientCost + cost,
      cupsSold: prev.cupsSold + 1,
      itemBreakdown: {
        ...prev.itemBreakdown,
        [picked.name]: (prev.itemBreakdown[picked.name] || 0) + 1
      }
    }));

    const isRushHour = currentGameHour >= 11 && currentGameHour <= 13;
    const eventId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    setRecentEvents((prev) => [
      ...prev.slice(-3),
      {
        id: eventId,
        text: `+${Math.round(picked.price / 1000)}k`,
        item: picked.name,
        isRushHour
      }
    ]);
  }, []);

  const finalizeShift = useCallback(
    (finalSeconds) => {
      if (finalizedRef.current) return;
      finalizedRef.current = true;

      const safeSeconds = Math.min(Math.max(finalSeconds, 0), REAL_SHIFT_SECONDS);
      const gameHoursWorked = Number(
        ((safeSeconds / REAL_SHIFT_SECONDS) * GAME_SHIFT_HOURS).toFixed(1)
      );
      const totalSalary = Math.round(staffCount * gameHoursWorked * HOURLY_WAGE);

      callbacksRef.current.onUpdateMoney?.(-totalSalary);

      const snapshot = statsRef.current;
      const summary = {
        ...snapshot,
        gameHoursWorked,
        staffCount,
        hourlyWage: HOURLY_WAGE,
        totalSalary,
        netProfit: snapshot.revenue - snapshot.ingredientCost - totalSalary,
        completedAt: new Date().toISOString()
      };

      callbacksRef.current.onShiftComplete?.(summary);
    },
    [staffCount]
  );

  useEffect(() => {
    if (!isShiftActive) return;

    const timer = setInterval(() => {
      const next = elapsedRef.current + 1;
      elapsedRef.current = next;
      setElapsedSeconds(next);

      const gameMins = Math.floor(
        (next / REAL_SHIFT_SECONDS) * (GAME_SHIFT_HOURS * 60)
      );
      const currentHour = 8 + Math.floor(gameMins / 60);
      const rushMultiplier = currentHour >= 11 && currentHour <= 13 ? 1.5 : 1;
      const sellChance = Math.min(0.16 * staffCount * rushMultiplier, 0.78);

      if (Math.random() < sellChance && menuRef.current.length > 0) {
        simulateOneSale(currentHour);
      }

      if (next >= REAL_SHIFT_SECONDS) {
        clearInterval(timer);
        finalizeShift(REAL_SHIFT_SECONDS);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [isShiftActive, staffCount, simulateOneSale, finalizeShift]);

  const gameMinutesTotal = Math.floor(
    (elapsedSeconds / REAL_SHIFT_SECONDS) * (GAME_SHIFT_HOURS * 60)
  );
  const currentHour = String(8 + Math.floor(gameMinutesTotal / 60)).padStart(2, '0');
  const currentMin = String(gameMinutesTotal % 60).padStart(2, '0');

  const endShiftEarly = useCallback(() => {
    finalizeShift(elapsedRef.current);
  }, [finalizeShift]);

  return {
    gameClock: `${currentHour}:${currentMin}`,
    progressPercent: Math.min((elapsedSeconds / REAL_SHIFT_SECONDS) * 100, 100),
    elapsedSeconds,
    shiftStats,
    recentEvents,
    endShiftEarly
  };
}

function checkStock(required = {}, inventory = {}) {
  return Object.entries(required).every(
    ([key, qty]) => (inventory[key] || 0) >= qty
  );
}
