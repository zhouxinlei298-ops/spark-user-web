import { nextTick, onBeforeUnmount, onMounted, watch, type Ref } from 'vue';

interface MasterDetailFlowOptions {
  containerRef: Ref<HTMLElement | undefined>;
  canvasRef: Ref<HTMLCanvasElement | undefined>;
  activeKey: Ref<string | undefined>;
  listSource?: Ref<unknown>;
}

interface FlowAnchors {
  startX: number;
  startY: number;
  railX: number;
  endX: number;
  endY: number;
  width: number;
  height: number;
  dpr: number;
  brand: string;
  ring: string;
}

/**
 * 左类别 → 右类别 Hero 的 Canvas 流向轨道。
 *
 * <p>约定：容器使用 `.master-detail--split`（32px gutter），激活项使用 `.master-detail__node.is-current`，
 * 右侧 Hero 使用 `.station-category-mark`。切换类别后播放一次流动彗星，空闲仅保留端口呼吸。</p>
 */
export function useMasterDetailFlow(options: MasterDetailFlowOptions) {
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let anchors: FlowAnchors | null = null;
  let raf = 0;
  let resizeObserver: ResizeObserver | undefined;
  let themeObserver: MutationObserver | undefined;
  let lastChange = 0;

  const clearCanvas = () => {
    const canvas = options.canvasRef.value;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const buildPath = (a: FlowAnchors) => {
    const path = new Path2D();
    path.moveTo(a.startX, a.startY);
    path.bezierCurveTo(a.startX + 26, a.startY, a.railX - 18, a.startY, a.railX, a.startY - 20);
    path.lineTo(a.railX, a.endY + 8);
    return path;
  };

  const drawPort = (ctx: CanvasRenderingContext2D, x: number, y: number) => {
    const half = 7;
    const radius = 5;
    ctx.beginPath();
    ctx.moveTo(x - half + radius, y - half);
    ctx.arcTo(x + half, y - half, x + half, y + half, radius);
    ctx.arcTo(x + half, y + half, x - half, y + half, radius);
    ctx.arcTo(x - half, y + half, x - half, y - half, radius);
    ctx.arcTo(x - half, y - half, x + half, y - half, radius);
    ctx.closePath();
  };

  function draw(time: number, animated: boolean) {
    const canvas = options.canvasRef.value;
    const a = anchors;
    if (!canvas || !a) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(a.dpr, 0, 0, a.dpr, 0, 0);
    ctx.clearRect(0, 0, a.width, a.height);
    const path = buildPath(a);
    const pulse = lastChange > 0 && time >= lastChange ? Math.max(0, 1 - (time - lastChange) / 900) : 0;
    ctx.save();
    ctx.globalAlpha = 0.45;
    ctx.strokeStyle = a.brand;
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    ctx.shadowColor = a.brand;
    ctx.shadowBlur = 2;
    ctx.stroke(path);
    ctx.restore();

    const elapsed = lastChange > 0 ? Math.max(0, time - lastChange) : 900;
    const progress = Math.min(1, elapsed / 900);
    if (animated && progress < 1) {
      ctx.save();
      ctx.globalAlpha = 0.85 * (1 - progress);
      ctx.strokeStyle = a.brand;
      ctx.lineWidth = 1.7;
      ctx.lineCap = 'round';
      ctx.setLineDash([18, 1000]);
      ctx.lineDashOffset = -progress * 900;
      ctx.shadowColor = a.brand;
      ctx.shadowBlur = 6 + 6 * (1 - progress);
      ctx.stroke(path);
      ctx.restore();
    }

    ctx.save();
    ctx.globalAlpha = 0.18 + 0.06 * pulse;
    ctx.fillStyle = a.brand;
    drawPort(ctx, a.endX, a.endY);
    ctx.fill();
    ctx.globalAlpha = 0.7;
    ctx.strokeStyle = a.brand;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = a.brand;
    ctx.shadowColor = a.brand;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(a.endX, a.endY, 2.2 + pulse * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 0.7;
    ctx.strokeStyle = a.brand;
    ctx.lineWidth = 1.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(a.endX + 7, a.endY);
    ctx.lineTo(a.endX + 11, a.endY);
    ctx.stroke();
    ctx.globalAlpha = 0.85 + 0.1 * pulse;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(a.endX + 13, a.endY - 3);
    ctx.lineTo(a.endX + 15, a.endY);
    ctx.lineTo(a.endX + 13, a.endY + 3);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = a.brand;
    ctx.beginPath();
    ctx.arc(a.startX, a.startY, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.95;
    ctx.beginPath();
    ctx.arc(a.startX, a.startY, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = a.ring;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(a.startX, a.startY, 4.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const measure = () => {
    const container = options.containerRef.value;
    const canvas = options.canvasRef.value;
    if (!container || !canvas) return;
    const active = container.querySelector<HTMLElement>('.master-detail__node.is-current');
    const content = container.querySelector<HTMLElement>('.master-detail__content');
    const aside = container.querySelector<HTMLElement>('.master-detail__aside');
    if (!active || !content || !aside) {
      anchors = null;
      clearCanvas();
      return;
    }
    const categoryMark = content.querySelector<HTMLElement>('.station-category-mark');
    const cr = container.getBoundingClientRect();
    const ar = active.getBoundingClientRect();
    const tr = content.getBoundingClientRect();
    const sr = aside.getBoundingClientRect();
    const mr = categoryMark?.getBoundingClientRect();
    if (tr.left < sr.right - 1 || ar.bottom < sr.top || ar.top > sr.bottom) {
      anchors = null;
      clearCanvas();
      return;
    }
    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== Math.round(cr.width * dpr) || canvas.height !== Math.round(cr.height * dpr)) {
      canvas.width = Math.round(cr.width * dpr);
      canvas.height = Math.round(cr.height * dpr);
    }
    canvas.style.width = `${cr.width}px`;
    canvas.style.height = `${cr.height}px`;
    const styles = getComputedStyle(container);
    anchors = {
      startX: ar.right - cr.left - 2,
      startY: ar.top - cr.top + ar.height / 2,
      railX: sr.right - cr.left + 16,
      endX: sr.right - cr.left + 16,
      endY: mr ? mr.top - cr.top + mr.height / 2 : tr.top - cr.top + 44,
      width: cr.width,
      height: cr.height,
      dpr,
      brand: styles.getPropertyValue('--sp-color-text-brand').trim() || styles.color,
      ring: styles.getPropertyValue('--sp-color-surface-container').trim() || 'rgba(255, 255, 255, 0.9)',
    };
    if (reducedMotionQuery.matches) draw(0, false);
  };

  const start = () => {
    cancelAnimationFrame(raf);
    if (reducedMotionQuery.matches) {
      measure();
      return;
    }
    const loop = (time: number) => {
      draw(time, true);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  };

  const handleResize = () => measure();
  const handleScroll = () => measure();
  const handleReducedMotion = () => start();

  onMounted(() => {
    nextTick(() => {
      measure();
      lastChange = performance.now();
      start();
    });
    const container = options.containerRef.value;
    if (container && typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => measure());
      resizeObserver.observe(container);
    }
    container?.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', handleResize);
    themeObserver = new MutationObserver(() => measure());
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    reducedMotionQuery.addEventListener('change', handleReducedMotion);
  });

  onBeforeUnmount(() => {
    cancelAnimationFrame(raf);
    resizeObserver?.disconnect();
    themeObserver?.disconnect();
    options.containerRef.value?.removeEventListener('scroll', handleScroll, true);
    window.removeEventListener('resize', handleResize);
    reducedMotionQuery.removeEventListener('change', handleReducedMotion);
  });

  watch(options.activeKey, () => {
    lastChange = performance.now();
    nextTick(() => measure());
  });
  if (options.listSource) {
    watch(options.listSource, () => nextTick(() => measure()));
  }
}
