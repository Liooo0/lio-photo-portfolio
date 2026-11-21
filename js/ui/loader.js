// loader.js — 开场加载：逐字入场 + 进度线 + 上下开合（§Pages 2）。
// '挂装作品' 按实际加载数计（上限 = 作品数 13）。reduced-motion：无逐字动画，0.4s 淡出。

const zeroPad = (n) => String(n).padStart(3, '0');

export function createLoader({ total, reduced, onShutterDone }) {
  const root = document.getElementById('loader');
  const halves = root.querySelectorAll('.loader-half');
  const topHalf = root.querySelector('.loader-half.top');
  const bottomHalf = root.querySelector('.loader-half.bottom');

  // 下半片复制同一份内容（两片各自裁半，开合时内容随半屏滑走）
  bottomHalf.innerHTML = topHalf.innerHTML;

  // 标题逐字包裹（两份内容同步动画）
  const titleLines = root.querySelectorAll('[data-loader-title]');
  const text = titleLines[0].textContent;
  titleLines.forEach((el) => {
    el.textContent = '';
    [...text].forEach((ch, i) => {
      const outer = document.createElement('span');
      outer.className = 'l-ch';
      const inner = document.createElement('span');
      inner.className = 'l-in';
      inner.style.animationDelay = `${i * 40}ms`;
      inner.innerHTML = ch === ' ' ? '&nbsp;' : ch;
      outer.appendChild(inner);
      el.appendChild(outer);
    });
  });

  const counts = root.querySelectorAll('[data-loader-count]');
  const fills = root.querySelectorAll('[data-loader-fill]');

  let settled = 0;
  let completed = false;

  const paint = () => {
    counts.forEach((el) => { el.textContent = `挂装作品 ${zeroPad(settled)} / ${zeroPad(total)}`; });
    fills.forEach((el) => { el.style.width = `${(settled / total) * 100}%`; });
  };
  paint();

  return {
    // 每张纹理 settled（成功或失败）都计一次，避免失败卡死加载
    tick() {
      if (completed) return;
      settled = Math.min(settled + 1, total);
      paint();
      if (settled >= total) this.complete();
    },
    complete() {
      if (completed) return;
      completed = true;
      const finish = () => {
        root.classList.add('shut');
        const cleanup = () => {
          if (root.parentNode) root.parentNode.removeChild(root);
          if (onShutterDone) onShutterDone();
        };
        if (reduced) setTimeout(cleanup, 400);
        else setTimeout(cleanup, 900);
      };
      // 进度到 100% 后保持 300ms 再开合
      setTimeout(finish, 300);
    },
    isComplete: () => completed,
  };
}
