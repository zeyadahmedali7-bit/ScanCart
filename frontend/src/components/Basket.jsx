import React, { useCallback } from 'react';

/**
 * Basket
 * ------
 * Shopping basket sidebar.
 * - Displays all scanned items with quantities and prices.
 * - Remove (–) per item or clear all.
 * - Running total.
 * - "Download Receipt" generates a text receipt and triggers download.
 */
export default function Basket({ items, onRemove, onDecrement, onClear, displayNames }) {
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

  // ── Receipt generation ──
  const downloadReceipt = useCallback(() => {
    const now      = new Date();
    const dateStr  = now.toLocaleDateString('en-US', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    });
    const timeStr  = now.toLocaleTimeString('en-US');
    const line     = '─'.repeat(38);

    const itemLines = items.map(item => {
      const name    = (displayNames[item.name] || item.name).padEnd(16);
      const qty     = `x${item.quantity}`.padStart(4);
      const price   = `$${(item.price * item.quantity).toFixed(2)}`.padStart(8);
      return `${name}${qty}${price}`;
    }).join('\n');

    const receipt = [
      '         🛒 SmartCheckout AI         ',
      '      AI-Powered Grocery Receipt      ',
      line,
      `Date: ${dateStr}`,
      `Time: ${timeStr}`,
      line,
      'ITEM              QTY    PRICE',
      line,
      itemLines,
      line,
      `${'SUBTOTAL'.padEnd(22)}${`$${total.toFixed(2)}`.padStart(8)}`,
      `${'TAX (0%)'.padEnd(22)}${'$0.00'.padStart(8)}`,
      `${'TOTAL'.padEnd(22)}${`$${total.toFixed(2)}`.padStart(8)}`,
      line,
      `Total items: ${totalItems}`,
      line,
      '      Thank you for shopping with      ',
      '          SmartCheckout AI!            ',
      '   Powered by EfficientNet + ResNet50  ',
      line,
    ].join('\n');

    const blob = new Blob([receipt], { type: 'text/plain;charset=utf-8' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `receipt_${now.toISOString().replace(/[:.]/g, '-').slice(0, 19)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }, [items, total, totalItems, displayNames]);

  // ── Empty state ──
  if (items.length === 0) {
    return (
      <div className="basket">
        <div className="basket-header">
          <span className="basket-header-icon">🛒</span>
          <span className="basket-header-title">Your Basket</span>
          <span className="basket-count-badge">0</span>
        </div>
        <div className="basket-empty">
          <div className="basket-empty-icon">🧺</div>
          <div className="basket-empty-text">Your basket is empty</div>
          <div className="basket-empty-sub">Scan a grocery item to get started</div>
        </div>
      </div>
    );
  }

  // ── Populated basket ──
  return (
    <div className="basket">
      {/* Header */}
      <div className="basket-header">
        <span className="basket-header-icon">🛒</span>
        <span className="basket-header-title">Your Basket</span>
        <span className="basket-count-badge">{totalItems}</span>
      </div>

      {/* Items list */}
      <div className="basket-items">
        {items.map(item => (
          <div key={item.id} className="basket-item">
            <div className="basket-item-icon">{item.icon}</div>
            <div className="basket-item-info">
              <div className="basket-item-name">
                {displayNames[item.name] || item.name}
              </div>
              <div className="basket-item-unit">
                ${item.price.toFixed(2)} each
              </div>
            </div>

            <div className="basket-item-qty-controls">
              <button
                className="qty-btn"
                onClick={() => onDecrement(item.id)}
                title="Remove one"
              >
                −
              </button>
              <span className="qty-value">{item.quantity}</span>
              <button
                className="qty-btn qty-btn--remove"
                onClick={() => onRemove(item.id)}
                title="Remove all"
              >
                🗑
              </button>
            </div>

            <div className="basket-item-subtotal">
              ${(item.price * item.quantity).toFixed(2)}
            </div>
          </div>
        ))}
      </div>

      {/* Totals */}
      <div className="basket-totals">
        <div className="basket-totals-row basket-totals-row--sub">
          <span>Items ({totalItems})</span>
          <span>${total.toFixed(2)}</span>
        </div>
        <div className="basket-totals-row basket-totals-row--sub">
          <span>Tax (0%)</span>
          <span>$0.00</span>
        </div>
        <div className="basket-totals-row basket-totals-row--total">
          <span>Total</span>
          <span>${total.toFixed(2)}</span>
        </div>
      </div>

      {/* Actions */}
      <div className="basket-actions">
        <button className="btn-receipt" onClick={downloadReceipt}>
          🧾 Download Receipt
        </button>
        <button className="btn-clear" onClick={onClear}>
          🗑 Clear Basket
        </button>
      </div>
    </div>
  );
}
