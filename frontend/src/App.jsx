import React, { useState, useEffect, useCallback } from 'react';
import WebcamView from './components/WebcamView.jsx';
import Basket from './components/Basket.jsx';
import ScanStatus from './components/ScanStatus.jsx';

// ── Grocery metadata ──────────────────────────────────────────────────────

const PRICES = {
  CEREAL:    4.99,
  CHIPS:     3.49,
  DRINKS:    2.49,
  FISH:      7.99,
  HONEY_JAM: 5.99,
  PASTA:     2.99,
  WATER:     1.49,
};

const ICONS = {
  CEREAL:    '🥣',
  CHIPS:     '🍿',
  DRINKS:    '🥤',
  FISH:      '🐟',
  HONEY_JAM: '🍯',
  PASTA:     '🍝',
  WATER:     '💧',
};

const DISPLAY_NAMES = {
  CEREAL:    'Cereal',
  CHIPS:     'Chips',
  DRINKS:    'Drinks',
  FISH:      'Fish',
  HONEY_JAM: 'Honey / Jam',
  PASTA:     'Pasta',
  WATER:     'Water',
};

// ── Sound helpers ─────────────────────────────────────────────────────────

function playSuccessBeep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [800, 1000].forEach((freq, i) => {
      const osc  = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t = ctx.currentTime + i * 0.12;
      gain.gain.setValueAtTime(0.25, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  } catch (_) {}
}

function playErrorBeep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc  = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = 'sawtooth';
    osc.frequency.value = 200;
    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.4);
  } catch (_) {}
}

// ── App ───────────────────────────────────────────────────────────────────

export default function App() {
  // Basket persisted to localStorage for session survival
  const [basket, setBasket] = useState(() => {
    try {
      const saved = localStorage.getItem('smartcheckout_basket');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Scan state machine: idle | scanning | success | unknown | error
  const [scanStatus, setScanStatus]   = useState('idle');
  const [lastResult, setLastResult]   = useState(null);
  const [scanLocked, setScanLocked]   = useState(false); // debounce

  // Persist basket
  useEffect(() => {
    localStorage.setItem('smartcheckout_basket', JSON.stringify(basket));
  }, [basket]);

  // ── Add item to basket ──
  const addToBasket = useCallback((className) => {
    setBasket(prev => {
      const existing = prev.find(item => item.name === className);
      if (existing) {
        return prev.map(item =>
          item.name === className
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [
        ...prev,
        {
          id:        `${className}_${Date.now()}`,
          name:      className,
          display:   DISPLAY_NAMES[className] || className,
          icon:      ICONS[className] || '🛒',
          price:     PRICES[className] ?? 0,
          quantity:  1,
          addedAt:   new Date().toISOString(),
        },
      ];
    });
  }, []);

  // ── Handle scan result from webcam ──
  const handleScan = useCallback(async (imageBase64) => {
    if (scanLocked) return;
    setScanLocked(true);
    setScanStatus('scanning');
    setLastResult(null);

    try {
      const response = await fetch('/api/predict', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ image: imageBase64 }),
      });

      if (!response.ok) {
        throw new Error(`Server error: ${response.status}`);
      }

      const data = await response.json();
      setLastResult(data);

      if (data.predicted_class === 'Unknown Item') {
        setScanStatus('unknown');
        playErrorBeep();
      } else {
        setScanStatus('success');
        addToBasket(data.predicted_class);
        playSuccessBeep();
      }
    } catch (err) {
      setScanStatus('error');
      setLastResult({ error: err.message });
      playErrorBeep();
    } finally {
      // Unlock after a short cooldown so user can scan again
      setTimeout(() => {
        setScanStatus('idle');
        setScanLocked(false);
      }, 2200);
    }
  }, [scanLocked, addToBasket]);

  // ── Basket operations ──
  const removeItem = useCallback((id) => {
    setBasket(prev => prev.filter(item => item.id !== id));
  }, []);

  const decrementItem = useCallback((id) => {
    setBasket(prev =>
      prev
        .map(item => item.id === id ? { ...item, quantity: item.quantity - 1 } : item)
        .filter(item => item.quantity > 0)
    );
  }, []);

  const clearBasket = useCallback(() => {
    setBasket([]);
    localStorage.removeItem('smartcheckout_basket');
  }, []);

  // ── Render ──
  return (
    <div className="app">
      {/* ── Header ── */}
      <header className="app-header">
        <div className="header-left">
          <span className="header-logo-icon">🛒</span>
          <div>
            <div className="header-title">SmartCheckout AI</div>
            <div className="header-subtitle">AI-Powered Grocery Recognition</div>
          </div>
        </div>
        <div className="header-badge">
          <span className="badge-dot" />
          <span>Ensemble Model Active</span>
        </div>
      </header>

      {/* ── Main Layout ── */}
      <main className="app-main">
        {/* Left: Webcam + Status */}
        <section className="panel-left">
          <WebcamView
            onScan={handleScan}
            scanStatus={scanStatus}
            scanLocked={scanLocked}
          />
          <ScanStatus
            status={scanStatus}
            result={lastResult}
            icons={ICONS}
            displayNames={DISPLAY_NAMES}
          />
        </section>

        {/* Right: Basket */}
        <section className="panel-right">
          <Basket
            items={basket}
            prices={PRICES}
            onRemove={removeItem}
            onDecrement={decrementItem}
            onClear={clearBasket}
            displayNames={DISPLAY_NAMES}
          />
        </section>
      </main>
    </div>
  );
}
