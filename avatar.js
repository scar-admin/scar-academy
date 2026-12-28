// 共用取景坐标：中心相对宽、高，正方形边长相对原图宽度。
window.ScarAvatar = (() => {
  // 在缩略图上搜索头部。积分图让每个候选框的密度计算只需四次查表。
  function locateHead(ctx, w, h) {
    const pixels = ctx.getImageData(0, 0, w, h).data;
    const stride = w + 1;
    const solid = new Uint32Array(stride * (h + 1));
    const warm = new Uint32Array(solid.length);
    let top = h, bottom = -1;
    for (let y = 0; y < h; y++) {
      let count = 0, tones = 0;
      for (let x = 0; x < w; x++) {
        const p = (y * w + x) * 4;
        if (pixels[p + 3] > 100) {
          count++;
          // 暖色仅作辅助，不要求角色具有特定肤色。
          const r = pixels[p], g = pixels[p + 1], b = pixels[p + 2];
          if (r > 65 && r > g + 4 && r > b + 8 && r - g < 85 && Math.abs(g - b) < 48) tones++;
        }
        const i = (y + 1) * stride + x + 1;
        solid[i] = solid[i - stride] + count;
        warm[i] = warm[i - stride] + tones;
      }
      if (count >= Math.max(2, w * 0.012)) {
        top = Math.min(top, y);
        bottom = y;
      }
    }
    const height = bottom - top + 1;
    if (height < 8) return null;
    function density(table, x, y, width, depth) {
      const left = Math.max(0, x), right = Math.min(w, x + width);
      const start = Math.max(0, y) * stride, end = Math.min(h, y + depth) * stride;
      if (right <= left || end <= start) return 0;
      return (table[end + right] - table[end + left] - table[start + right] + table[start + left]) / (width * depth);
    }

    // 头部应有紧实的核心、较空的上方和两侧，以及下方相连的颈肩。
    let best = null;
    const step = Math.max(1, Math.round(height / 120));
    for (const ratio of [0.105, 0.145, 0.2, 0.29, 0.42]) {
      const d = Math.max(4, Math.round(height * ratio / 2) * 2);
      if (d > w) break;
      const r = d / 2;
      for (let y = top + r; y <= top + height * 0.43; y += step) {
        for (let x = r; x <= w - r; x += step) {
          const core = density(solid, x - r, y - r, d, d);
          if (core < 0.56) continue;
          const above = density(solid, x - r, y - d, d, r);
          const sides = density(solid, x - d, y - r, r, d) + density(solid, x + r, y - r, r, d);
          const body = density(solid, x - r, y + r, d, d);
          const face = density(warm, x - Math.floor(r / 2), y, r, r);
          const score = 3 * core + body - above - 0.54 * sides + 0.85 * face
            - 2.6 * (y - top) / height - 0.28 * Math.abs(x / w - 0.5);
          if (!best || score > best.score) best = { x, y: y + d * 0.1, size: Math.max(height * 0.235, d * 1.88), score };
        }
      }
    }
    return best || { x: w / 2, y: top + height * 0.16, size: height * 0.34 };
  }

  const cache = new Map();
  function load(url) {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    return new Promise((resolve,reject) => {
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('无法读取立绘，请检查网络或图片权限'));
      image.src = url;
    });
  }

  async function detect(image) {
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 384 / Math.max(image.naturalWidth, image.naturalHeight));
    const w = canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    const h = canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0, w, h);
    let head;
    if (window.FaceDetector) {
      try {
        const faces = await new FaceDetector().detect(canvas);
        const box = faces.map(f => f.boundingBox).filter(b => b.y < h * 0.5)
          .sort((a, b) => b.width - a.width)[0];
        if (box) head = { x: box.x + box.width / 2, y: box.y + box.height * 0.42, size: 2 * Math.max(box.width, box.height) };
      } catch { /* 系统未提供人脸检测服务，改用轮廓搜索。 */ }
    }
    head ||= locateHead(ctx, w, h);
    if (!head) return { x:0.5, y:0.5, size:1 };
    return { x:head.x / w, y:head.y / h, size:head.size / w };
  }

  function stored(value, url) {
    if (!value || value.source !== url || !url) return null;
    const { x,y,size } = value;
    return [x,y,size].every(Number.isFinite) && x>=0 && x<=1 && y>=0 && y<=1 && size>0 && size<=4
      ? {x,y,size} : null;
  }

  function paint(canvas, image, crop) {
    const ctx = canvas.getContext('2d');
    const side = crop.size * image.naturalWidth;
    const scale = canvas.width / side;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, canvas.width/2-crop.x*image.naturalWidth*scale,
      canvas.height/2-crop.y*image.naturalHeight*scale,
      image.naturalWidth*scale,image.naturalHeight*scale);
  }

  function thumbnail(url, crop) {
    const key = JSON.stringify([url,crop || null]);
    if (!cache.has(key)) {
      const task = load(url).then(async image => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 192;
        paint(canvas,image,crop || await detect(image));
        return canvas.toDataURL('image/webp',0.91);
      }).catch(() => { cache.delete(key); return null; });
      if (cache.size >= 200) cache.delete(cache.keys().next().value);
      cache.set(key,task);
    }
    return cache.get(key);
  }
  return { load, detect, stored, paint, thumbnail };
})();