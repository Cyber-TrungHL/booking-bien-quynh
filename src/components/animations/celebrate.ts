import confetti from 'canvas-confetti';

function reduced(): boolean {
  return document.documentElement.classList.contains('reduce-motion') || !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/** Confetti nhẹ khi đặt dịch vụ thành công (tắt khi giảm chuyển động). */
export function celebrate() {
  if (reduced()) return;
  const colors = ['#00B4D8', '#0077B6', '#FF9F43', '#90E0EF', '#F5E8D3'];
  confetti({ particleCount: 70, spread: 70, startVelocity: 38, origin: { y: 0.35 }, colors, scalar: 0.9, disableForReducedMotion: true });
  setTimeout(() => confetti({ particleCount: 40, angle: 60, spread: 55, origin: { x: 0, y: 0.6 }, colors, disableForReducedMotion: true }), 220);
  setTimeout(() => confetti({ particleCount: 40, angle: 120, spread: 55, origin: { x: 1, y: 0.6 }, colors, disableForReducedMotion: true }), 380);
}

/** Hiệu ứng "bay vào giỏ hàng": một chấm tròn bay từ nút bấm tới biểu tượng giỏ. */
export function flyToCart(from: HTMLElement | null) {
  const target = document.getElementById('cart-target');
  if (!from || !target || reduced()) return;
  const a = from.getBoundingClientRect();
  const b = target.getBoundingClientRect();
  const dot = document.createElement('div');
  dot.style.cssText = `position:fixed;z-index:95;left:${a.left + a.width / 2 - 12}px;top:${a.top + a.height / 2 - 12}px;width:24px;height:24px;border-radius:9999px;background:linear-gradient(135deg,#00B4D8,#0077B6);box-shadow:0 8px 20px rgba(0,119,182,.45);pointer-events:none`;
  document.body.appendChild(dot);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  dot
    .animate(
      [
        { transform: 'translate(0,0) scale(1)', opacity: 1 },
        { transform: `translate(${dx * 0.5}px, ${dy - 120}px) scale(1.2)`, opacity: 1, offset: 0.5 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.3)`, opacity: 0.4 },
      ],
      { duration: 800, easing: 'cubic-bezier(.5,0,.3,1)' },
    )
    .finished.finally(() => dot.remove());
}
