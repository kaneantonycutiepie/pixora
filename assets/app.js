'use strict';

(() => {
  const SAMPLE_SIZE = 100;
  const TILE_COUNT = SAMPLE_SIZE * SAMPLE_SIZE;
  const TOTAL_SPACES = 1000000;
  const SUPABASE_URL = 'https://yjyxsvaaegachmiddtqx.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_gI7_mxOvB2CBzz9XCkORFw_qTQyXaMa';
  const ONE_WALL_SITE_URL = 'https://kaneantonycutiepie.github.io/pixora/';

  const canvas = document.getElementById('wallCanvas');
  const wallViewport = document.getElementById('wallViewport');
  const wallZoomIn = document.getElementById('wallZoomIn');
  const wallZoomOut = document.getElementById('wallZoomOut');
  const wallZoomReset = document.getElementById('wallZoomReset');
  const wallZoomLabel = document.getElementById('wallZoomLabel');
  const wallMinimap = document.getElementById('wallMinimap');
  const minimapContext = wallMinimap.getContext('2d', { alpha: false });
  let wallZoom = 1;
  let wallPanX = 0;
  let wallPanY = 0;
  let wallPointers = new Map();
  let wallPointerStart = null;
  let wallGestureMoved = false;
  let suppressWallClick = false;
  const status = document.getElementById('statusMessage');
  const selectedLabel = document.getElementById('spaceId');
  const numberInput = document.getElementById('spaceNumber');
  const lookupForm = document.getElementById('spaceLookup');
  const requestButton = document.getElementById('requestSpace');
  const requestModal = document.getElementById('requestModal');
  const requestDialog = requestModal.querySelector('.dialog');
  const requestClose = document.getElementById('closeDialog');
  const requestForm = document.getElementById('requestForm');
  const dialogSpace = document.getElementById('dialogSpace');
  const brandInput = document.getElementById('brandName');
  const emailInput = document.getElementById('contactEmail');
  const destinationInput = document.getElementById('destinationUrl');

  const authButton = document.getElementById('authButton');
  const authStatus = document.getElementById('authStatus');
  const authIdentity = document.getElementById('authIdentity');
  const infoMenu = document.getElementById('infoMenu');
  const authModal = document.getElementById('authModal');
  const authDialog = authModal.querySelector('.dialog');
  const authClose = document.getElementById('authClose');
  const authForm = document.getElementById('authForm');
  const authEmail = document.getElementById('authEmail');
  const authPassword = document.getElementById('authPassword');
  const authTitle = document.getElementById('authTitle');
  const authDescription = document.getElementById('authDescription');
  const authSubmit = document.getElementById('authSubmit');
  const authModeToggle = document.getElementById('authModeToggle');
  const authMessage = document.getElementById('authMessage');
  const authResend = document.getElementById('authResend');
  let pendingConfirmationEmail = '';
  let authResendCooldownUntil = 0;
  let authResendCooldownTimer = null;
  const authCallbackParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const authCallbackError = authCallbackParams.get('error_description') || authCallbackParams.get('error');
  const authCallbackType = authCallbackParams.get('type');
  const checkoutNotice = document.getElementById('checkoutNotice');
  const foundingModal = document.getElementById('foundingModal');
  const foundingDialog = foundingModal.querySelector('.dialog');
  const foundingClose = document.getElementById('foundingClose');

  const toast = document.createElement('p');
  toast.id = 'toast';
  toast.className = 'toast';
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  toast.hidden = true;
  document.body.appendChild(toast);

  let canvasDpr = 1;
  let wallBaseWidth = 0;
  let wallBaseHeight = 0;
  let wallFrameId = 0;
  let wallCanvasDirty = false;
  let wallMinimapDirty = false;
  let cameraAnimationId = 0;
  let minimapBaseImage = null;

  const context = canvas.getContext('2d', { alpha: false });

  function resizeWallCanvas() {
    const rect = wallViewport.getBoundingClientRect();
    const width = Math.max(1, rect.width);
    const height = Math.max(1, rect.height);
    const dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
    const pixelWidth = Math.max(1, Math.round(width * dpr));
    const pixelHeight = Math.max(1, Math.round(height * dpr));
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
    canvasDpr = dpr;
    wallBaseWidth = width;
    wallBaseHeight = height;
  }

  resizeWallCanvas();
  const claimed = new Set();
  for (let i = 0; i < 360; i += 1) {
    claimed.add((i * 7919 + 173) % TILE_COUNT);
  }

  let selectedIndex = -1;
  let focusedIndex = 0;
  let requestPreviousFocus = null;
  let authPreviousFocus = null;
  let foundingPreviousFocus = null;
  let toastTimer = null;
  let supabaseClient = null;
  let liveMode = false;
  let currentUser = null;
  let authMode = 'signin';
  let liveStatuses = new Map();
  let liveAds = new Map();
  const tileImages = new Map();
  const adProfileModal = document.getElementById('adProfileModal');
  const adProfileClose = document.getElementById('adProfileClose');
  const adProfileImage = document.getElementById('adProfileImage');
  const adProfileTitle = document.getElementById('adProfileTitle');
  const adProfileSpace = document.getElementById('adProfileSpace');
  const adProfileLink = document.getElementById('adProfileLink');
  let checkoutEnabled = false;
  const foundingTileLogo = new Image();
  foundingTileLogo.onload = () => {
    canvas.dataset.foundingLogoLoaded = 'true';
    drawWall();
  };
  foundingTileLogo.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 260"><path fill="#ffffff" d="M239.184 106.203a64.716 64.716 0 0 0-5.576-53.103C219.452 28.459 191 15.784 163.213 21.74A65.586 65.586 0 0 0 52.096 45.22a64.716 64.716 0 0 0-43.23 31.36c-14.31 24.602-11.061 55.634 8.033 76.74a64.665 64.665 0 0 0 5.525 53.102c14.174 24.65 42.644 37.324 70.446 31.36a64.72 64.72 0 0 0 48.754 21.744c28.481.025 53.714-18.361 62.414-45.481a64.767 64.767 0 0 0 43.229-31.36c14.137-24.558 10.875-55.423-8.083-76.483Zm-97.56 136.338a48.397 48.397 0 0 1-31.105-11.255l1.535-.87 51.67-29.825a8.595 8.595 0 0 0 4.247-7.367v-72.85l21.845 12.636c.218.111.37.32.409.563v60.367c-.056 26.818-21.783 48.545-48.601 48.601Zm-104.466-44.61a48.345 48.345 0 0 1-5.781-32.589l1.534.921 51.722 29.826a8.339 8.339 0 0 0 8.441 0l63.181-36.425v25.221a.87.87 0 0 1-.358.665l-52.335 30.184c-23.257 13.398-52.97 5.431-66.404-17.803ZM23.549 85.38a48.499 48.499 0 0 1 25.58-21.333v61.39a8.288 8.288 0 0 0 4.195 7.316l62.874 36.272-21.845 12.636a.819.819 0 0 1-.767 0L41.353 151.53c-23.211-13.454-31.171-43.144-17.804-66.405v.256Zm179.466 41.695-63.08-36.63L161.73 77.86a.819.819 0 0 1 .768 0l52.233 30.184a48.6 48.6 0 0 1-7.316 87.635v-61.391a8.544 8.544 0 0 0-4.4-7.213Zm21.742-32.69-1.535-.922-51.619-30.081a8.39 8.39 0 0 0-8.492 0L99.98 99.808V74.587a.716.716 0 0 1 .307-.665l52.233-30.133a48.652 48.652 0 0 1 72.236 50.391v.205ZM88.061 139.097l-21.845-12.585a.87.87 0 0 1-.41-.614V65.685a48.652 48.652 0 0 1 79.757-37.346l-1.535.87-51.67 29.825a8.595 8.595 0 0 0-4.246 7.367l-.051 72.697Zm11.868-25.58 28.138-16.217 28.188 16.218v32.434l-28.086 16.218-28.188-16.218-.052-32.434Z"/></svg>');

  function formatSpaceId(index) {
    return 'PX-' + String(index + 1).padStart(6, '0');
  }

  function announce(message) {
    status.textContent = message;
  }

  function showToast(message) {
    toast.textContent = message;
    toast.hidden = false;
    if (toastTimer !== null) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.hidden = true;
      toastTimer = null;
    }, 3200);
  }

  function openFoundingProfile() {
    foundingPreviousFocus = document.activeElement;
    foundingModal.hidden = false;
    foundingClose.focus();
  }

  function closeFoundingProfile() {
    foundingModal.hidden = true;
    if (foundingPreviousFocus && typeof foundingPreviousFocus.focus === 'function') {
      foundingPreviousFocus.focus();
    }
  }

  function getSafeAdImageUrl(value) {
    if (typeof value !== 'string' || !value.trim()) return null;
    try {
      const url = new URL(value, SUPABASE_URL);
      return url.protocol === 'https:' && url.origin === new URL(SUPABASE_URL).origin ? url.href : null;
    } catch {
      return null;
    }
  }

  function drawContainedImage(image, x, y, size) {
    const scale = Math.min(size / image.naturalWidth, size / image.naturalHeight);
    const width = image.naturalWidth * scale;
    const height = image.naturalHeight * scale;
    context.drawImage(image, x + (size - width) / 2, y + (size - height) / 2, width, height);
  }

  function loadTileImage(number, url) {
    const safeUrl = getSafeAdImageUrl(url);
    if (!safeUrl || tileImages.has(number)) return;
    const image = new Image();
    image.crossOrigin = 'anonymous';
    tileImages.set(number, { state: 'loading', image });
    image.onload = () => {
      tileImages.set(number, { state: 'ready', image });
      drawWall();
    };
    image.onerror = () => {
      tileImages.set(number, { state: 'failed', image: null });
      canvas.dataset.logoLoadError = String(number);
    };
    image.src = safeUrl;
  }

  function openAdProfile(number) {
    const ad = liveAds.get(number) || {};
    adProfileTitle.textContent = ad.ad_title || 'ONE WALL advertiser';
    adProfileSpace.textContent = formatSpaceId(number - 1);
    const safeImage = getSafeAdImageUrl(ad.ad_image_url);
    if (safeImage) {
      adProfileImage.src = safeImage;
      adProfileImage.hidden = false;
    } else {
      adProfileImage.removeAttribute('src');
      adProfileImage.hidden = true;
    }
    const destination = typeof ad.destination_url === 'string' && (ad.destination_url.startsWith('https://') || ad.destination_url.startsWith('http://'))
      ? ad.destination_url : '';
    if (destination) {
      adProfileLink.href = destination;
      adProfileLink.hidden = false;
    } else {
      adProfileLink.removeAttribute('href');
      adProfileLink.hidden = true;
    }
    adProfileModal.hidden = false;
    adProfileClose.focus();
  }

  function closeAdProfile() {
    adProfileModal.hidden = true;
  }

  function applyWallCamera() {
    resizeWallCanvas();
    const maxX = Math.min(0, wallBaseWidth - wallBaseWidth * wallZoom);
    const maxY = Math.min(0, wallBaseHeight - wallBaseHeight * wallZoom);
    wallPanX = Math.max(maxX, Math.min(0, wallPanX));
    wallPanY = Math.max(maxY, Math.min(0, wallPanY));
    wallZoomLabel.textContent = Math.round(wallZoom * 100) + '%';
    canvas.dataset.zoom = String(wallZoom);
    drawWall();
    drawWallMinimap();
  }

  function setWallZoom(nextZoom, centerX, centerY) {
    if (cameraAnimationId) {
      window.cancelAnimationFrame(cameraAnimationId);
      cameraAnimationId = 0;
    }
    const next = Math.max(1, Math.min(100, nextZoom));
    if (Math.abs(next - wallZoom) < 0.0001) return;
    const rect = wallViewport.getBoundingClientRect();
    const cx = centerX === undefined ? rect.left + rect.width / 2 : centerX;
    const cy = centerY === undefined ? rect.top + rect.height / 2 : centerY;
    const worldX = (cx - rect.left - wallPanX) / wallZoom;
    const worldY = (cy - rect.top - wallPanY) / wallZoom;
    wallZoom = next;
    wallPanX = cx - rect.left - worldX * wallZoom;
    wallPanY = cy - rect.top - worldY * wallZoom;
    applyWallCamera();
  }

  function animateWallZoom(nextZoom) {
    if (cameraAnimationId) window.cancelAnimationFrame(cameraAnimationId);
    const targetZoom = Math.max(1, Math.min(100, nextZoom));
    if (Math.abs(targetZoom - wallZoom) < 0.0001) return;

    const startZoom = wallZoom;
    const startPanX = wallPanX;
    const startPanY = wallPanY;
    const anchorX = wallBaseWidth / 2;
    const anchorY = wallBaseHeight / 2;
    const worldX = (anchorX - startPanX) / startZoom;
    const worldY = (anchorY - startPanY) / startZoom;
    const maxPanX = Math.min(0, wallBaseWidth - wallBaseWidth * targetZoom);
    const maxPanY = Math.min(0, wallBaseHeight - wallBaseHeight * targetZoom);
    const endPanX = Math.max(maxPanX, Math.min(0, anchorX - worldX * targetZoom));
    const endPanY = Math.max(maxPanY, Math.min(0, anchorY - worldY * targetZoom));
    let startTime = 0;

    function tick(now) {
      if (!startTime) startTime = now;
      const progress = Math.min(1, (now - startTime) / 200);
      const eased = 1 - Math.pow(1 - progress, 3);
      wallZoom = startZoom + (targetZoom - startZoom) * eased;
      wallPanX = startPanX + (endPanX - startPanX) * eased;
      wallPanY = startPanY + (endPanY - startPanY) * eased;
      applyWallCamera();
      if (progress < 1) {
        cameraAnimationId = window.requestAnimationFrame(tick);
      } else {
        wallZoom = targetZoom;
        wallPanX = endPanX;
        wallPanY = endPanY;
        cameraAnimationId = 0;
        applyWallCamera();
      }
    }
    cameraAnimationId = window.requestAnimationFrame(tick);
  }

  function resetWallCamera() {
    wallZoom = 1;
    wallPanX = 0;
    wallPanY = 0;
    applyWallCamera();
  }

  function renderWallMinimap() {
    const size = wallMinimap.width;
    const cell = size / SAMPLE_SIZE;

    if (!minimapBaseImage) {
      minimapBaseImage = minimapContext.createImageData(size, size);
      const colors = {
        founding: [25, 211, 162],
        sold: [118, 86, 184],
        reserved: [183, 121, 50],
        available: [41, 54, 77]
      };
      for (let index = 0; index < TILE_COUNT; index += 1) {
        const number = index + 1;
        const tileStatus = liveMode
          ? (liveStatuses.get(number) || 'available')
          : (claimed.has(index) ? 'sold' : 'available');
        const color = colors[number === 1 ? 'founding' : tileStatus] || colors.available;
        const col = index % SAMPLE_SIZE;
        const row = Math.floor(index / SAMPLE_SIZE);
        for (let dy = 0; dy < 2; dy += 1) {
          for (let dx = 0; dx < 2; dx += 1) {
            const offset = (((row * 2 + dy) * size) + (col * 2 + dx)) * 4;
            minimapBaseImage.data[offset] = color[0];
            minimapBaseImage.data[offset + 1] = color[1];
            minimapBaseImage.data[offset + 2] = color[2];
            minimapBaseImage.data[offset + 3] = 255;
          }
        }
      }
    }

    minimapContext.setTransform(1, 0, 0, 1, 0, 0);
    minimapContext.putImageData(minimapBaseImage, 0, 0);

    const left = Math.max(0, -wallPanX / wallZoom);
    const top = Math.max(0, -wallPanY / wallZoom);
    const visibleWidth = Math.min(wallBaseWidth / wallZoom, wallBaseWidth - left);
    const visibleHeight = Math.min(wallBaseHeight / wallZoom, wallBaseHeight - top);
    minimapContext.strokeStyle = '#ffffff';
    minimapContext.lineWidth = 2;
    minimapContext.strokeRect(
      left / wallBaseWidth * size + 1,
      top / wallBaseHeight * size + 1,
      Math.max(2, visibleWidth / wallBaseWidth * size - 2),
      Math.max(2, visibleHeight / wallBaseHeight * size - 2)
    );
  }

  function jumpToMinimapPoint(event) {
    const rect = wallMinimap.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const pointX = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const pointY = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
    wallPanX = wallBaseWidth / 2 - pointX * wallBaseWidth * wallZoom;
    wallPanY = wallBaseHeight / 2 - pointY * wallBaseHeight * wallZoom;
    applyWallCamera();
  }

  function renderWall() {
    if (!context) {
      canvas.hidden = true;
      announce('The visual grid is unavailable in this browser. Use the space-number field instead.');
      return;
    }

    resizeWallCanvas();
    const cellWidth = wallBaseWidth / SAMPLE_SIZE;
    const cellHeight = wallBaseHeight / SAMPLE_SIZE;
    const dpr = canvasDpr;

    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = '#080d19';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';

    const worldLeft = Math.max(0, -wallPanX / wallZoom);
    const worldTop = Math.max(0, -wallPanY / wallZoom);
    const worldRight = Math.min(wallBaseWidth, (wallBaseWidth - wallPanX) / wallZoom);
    const worldBottom = Math.min(wallBaseHeight, (wallBaseHeight - wallPanY) / wallZoom);
    const firstColumn = Math.max(0, Math.floor(worldLeft / cellWidth) - 1);
    const lastColumn = Math.min(SAMPLE_SIZE - 1, Math.ceil(worldRight / cellWidth));
    const firstRow = Math.max(0, Math.floor(worldTop / cellHeight) - 1);
    const lastRow = Math.min(SAMPLE_SIZE - 1, Math.ceil(worldBottom / cellHeight));
    const visualCellSize = Math.min(cellWidth, cellHeight) * wallZoom;
    const gutterPx = Math.max(1, Math.round(dpr));
    const halfGutter = gutterPx / 2;
    const canBatch = typeof Path2D === 'function';
    const paths = canBatch ? {
      founding: new Path2D(),
      sold: new Path2D(),
      reserved: new Path2D(),
      available: new Path2D()
    } : null;
    const logoDraws = [];
    const colors = {
      founding: '#19d3a2',
      sold: '#7656b8',
      reserved: '#b77932',
      available: '#29354d'
    };

    for (let row = firstRow; row <= lastRow; row += 1) {
      for (let column = firstColumn; column <= lastColumn; column += 1) {
        const index = row * SAMPLE_SIZE + column;
        const number = index + 1;
        let tileStatus = 'available';
        if (liveMode) {
          tileStatus = liveStatuses.get(number) || 'available';
        } else if (claimed.has(index)) {
          tileStatus = 'sold';
        }

        const screenLeft = (column * cellWidth * wallZoom + wallPanX) * dpr;
        const screenRight = ((column + 1) * cellWidth * wallZoom + wallPanX) * dpr;
        const screenTop = (row * cellHeight * wallZoom + wallPanY) * dpr;
        const screenBottom = ((row + 1) * cellHeight * wallZoom + wallPanY) * dpr;

        const rawLeft = Math.round(screenLeft);
        const rawRight = Math.round(screenRight);
        const rawTop = Math.round(screenTop);
        const rawBottom = Math.round(screenBottom);

        const leftInset = column === 0 ? 0 : halfGutter;
        const rightInset = column === SAMPLE_SIZE - 1 ? 0 : halfGutter;
        const topInset = row === 0 ? 0 : halfGutter;
        const bottomInset = row === SAMPLE_SIZE - 1 ? 0 : halfGutter;

        const tileX = rawLeft + leftInset;
        const tileY = rawTop + topInset;
        const tileWidth = Math.max(0, rawRight - rawLeft - leftInset - rightInset);
        const tileHeight = Math.max(0, rawBottom - rawTop - topInset - bottomInset);
        const state = number === 1 ? 'founding' : tileStatus;

        if (canBatch) {
          paths[state].rect(tileX, tileY, tileWidth, tileHeight);
        } else {
          context.fillStyle = colors[state] || colors.available;
          context.fillRect(tileX, tileY, tileWidth, tileHeight);
        }

        const ad = liveAds.get(number);
        const cachedImage = tileImages.get(number);
        const imageInset = Math.min(gutterPx, Math.max(0, Math.floor(Math.min(tileWidth, tileHeight) / 4)));
        const imageSize = Math.max(0, Math.min(tileWidth, tileHeight) - imageInset * 2);

        if (number === 1 && visualCellSize >= 14 && foundingTileLogo.complete && foundingTileLogo.naturalWidth > 0) {
          logoDraws.push({ image: foundingTileLogo, x: tileX + imageInset, y: tileY + imageInset, size: imageSize });
        } else if (number !== 1 && tileStatus === 'sold' && ad && ad.ad_image_url && visualCellSize >= 14) {
          if (cachedImage && cachedImage.state === 'ready') {
            logoDraws.push({ image: cachedImage.image, x: tileX + imageInset, y: tileY + imageInset, size: imageSize });
          } else if (!cachedImage) {
            loadTileImage(number, ad.ad_image_url);
          }
        }
      }
    }

    if (canBatch) {
      for (const state of ['available', 'sold', 'reserved', 'founding']) {
        context.fillStyle = colors[state];
        context.fill(paths[state]);
      }
    }
    for (const item of logoDraws) {
      drawContainedImage(item.image, item.x, item.y, item.size);
    }

    function drawMarker(index, color) {
      const column = index % SAMPLE_SIZE;
      const row = Math.floor(index / SAMPLE_SIZE);
      const left = Math.round((column * cellWidth * wallZoom + wallPanX) * dpr);
      const right = Math.round(((column + 1) * cellWidth * wallZoom + wallPanX) * dpr);
      const top = Math.round((row * cellHeight * wallZoom + wallPanY) * dpr);
      const bottom = Math.round(((row + 1) * cellHeight * wallZoom + wallPanY) * dpr);
      if (right <= 0 || bottom <= 0 || left >= canvas.width || top >= canvas.height) return;
      context.strokeStyle = color;
      context.lineWidth = Math.max(2, Math.round(2 * dpr));
      context.strokeRect(left + context.lineWidth / 2, top + context.lineWidth / 2,
        Math.max(0, right - left - context.lineWidth),
        Math.max(0, bottom - top - context.lineWidth));
    }

    if (selectedIndex >= 0 && selectedIndex < TILE_COUNT) drawMarker(selectedIndex, '#67e8f9');
    if (document.activeElement === canvas) drawMarker(focusedIndex, '#fbbf24');
  }

  function scheduleWallFrame(drawCanvas = false, drawMini = false) {
    wallCanvasDirty = wallCanvasDirty || drawCanvas;
    wallMinimapDirty = wallMinimapDirty || drawMini;
    if (wallFrameId) return;
    wallFrameId = window.requestAnimationFrame(() => {
      wallFrameId = 0;
      const renderCanvas = wallCanvasDirty;
      const renderMini = wallMinimapDirty;
      wallCanvasDirty = false;
      wallMinimapDirty = false;
      if (renderCanvas) renderWall();
      if (renderMini) renderWallMinimap();
      if (wallCanvasDirty || wallMinimapDirty) scheduleWallFrame();
    });
  }

  function drawWall() {
    scheduleWallFrame(true, false);
  }

  function drawWallMinimap() {
    scheduleWallFrame(false, true);
  }

  async function selectSpace(number) {
    const maximum = liveMode ? TOTAL_SPACES : TILE_COUNT;
    if (!Number.isInteger(number) || number < 1 || number > maximum) {
      showToast('Enter a whole number from 1 to ' + maximum.toLocaleString('en-US') + '.');
      numberInput.setAttribute('aria-invalid', 'true');
      return false;
    }

    numberInput.removeAttribute('aria-invalid');
    const index = number - 1;
    focusedIndex = Math.min(index, TILE_COUNT - 1);

    if (number === 1) {
      announce('PX-000001 is ONE WALL’s honorary ChatGPT founding dedication.');
      openFoundingProfile();
      return false;
    }

    if (liveMode) {
      let tileStatus = liveStatuses.get(number);
      if (!tileStatus && supabaseClient) {
        const { data, error } = await supabaseClient
          .from('spaces')
          .select('status,ad_title,ad_image_url,destination_url')
          .eq('space_number', number)
          .maybeSingle();
        if (error) {
          showToast('Could not check live availability. Please try again.');
          return false;
        }
        tileStatus = data ? data.status : null;
        if (data) liveAds.set(number, data);
      }

      if (!tileStatus) {
        showToast('That space number was not found.');
        return false;
      }
      if (tileStatus === 'sold') {
        openAdProfile(number);
        return false;
      }
      if (tileStatus !== 'available') {
        const detail = 'temporarily reserved';
        announce(formatSpaceId(index) + ' is ' + detail + '. Choose another space.');
        showToast('That space is ' + tileStatus + '. Choose another.');
        drawWall();
        return false;
      }
    } else if (claimed.has(index)) {
      announce(formatSpaceId(index) + ' is marked as claimed in the illustrative offline preview.');
      showToast('That preview tile is marked claimed. Choose another.');
      drawWall();
      return false;
    }

    selectedIndex = index;
    selectedLabel.textContent = formatSpaceId(index);
    const position = liveMode ? 'Space ' + number.toLocaleString('en-US') : 'Preview space';
    announce(formatSpaceId(index) + ' selected. ' + position + '. No reservation has been made.');
    drawWall();
    return true;
  }

  function selectFromCanvas(event) {
    const bounds = wallViewport.getBoundingClientRect();
    if (bounds.width <= 0 || bounds.height <= 0) return;
    if (suppressWallClick) { suppressWallClick = false; return; }

    const localX = (event.clientX - bounds.left - wallPanX) / wallZoom;
    const localY = (event.clientY - bounds.top - wallPanY) / wallZoom;
    if (localX < 0 || localY < 0 || localX >= wallBaseWidth || localY >= wallBaseHeight) return;

    const column = Math.min(SAMPLE_SIZE - 1, Math.floor(localX / (wallBaseWidth / SAMPLE_SIZE)));
    const row = Math.min(SAMPLE_SIZE - 1, Math.floor(localY / (wallBaseHeight / SAMPLE_SIZE)));
    const index = row * SAMPLE_SIZE + column;
    if (index === 0) {
      openFoundingProfile();
      return;
    }
    if (liveMode && liveStatuses.get(index + 1) === 'sold') {
      openAdProfile(index + 1);
      return;
    }
    void selectSpace(index + 1);
  }

  function moveFocus(key) {
    const row = Math.floor(focusedIndex / SAMPLE_SIZE);
    const column = focusedIndex % SAMPLE_SIZE;
    if (key === 'ArrowUp') focusedIndex = Math.max(0, row - 1) * SAMPLE_SIZE + column;
    if (key === 'ArrowDown') focusedIndex = Math.min(SAMPLE_SIZE - 1, row + 1) * SAMPLE_SIZE + column;
    if (key === 'ArrowLeft') focusedIndex = row * SAMPLE_SIZE + Math.max(0, column - 1);
    if (key === 'ArrowRight') focusedIndex = row * SAMPLE_SIZE + Math.min(SAMPLE_SIZE - 1, column + 1);
    if (key === 'Home') focusedIndex = row * SAMPLE_SIZE;
    if (key === 'End') focusedIndex = row * SAMPLE_SIZE + SAMPLE_SIZE - 1;
    if (key === 'PageUp') focusedIndex = Math.max(0, focusedIndex - SAMPLE_SIZE * 5);
    if (key === 'PageDown') focusedIndex = Math.min(TILE_COUNT - 1, focusedIndex + SAMPLE_SIZE * 5);
  }

  function focusableElements(dialog) {
    return Array.from(dialog.querySelectorAll('button, input, a[href], [tabindex]:not([tabindex="-1"])'))
      .filter((element) => !element.disabled && element.getAttribute('aria-hidden') !== 'true');
  }

  function trapFocus(event, modal, dialog) {
    if (event.key !== 'Tab' || modal.hidden) return;
    const focusable = focusableElements(dialog);
    if (!focusable.length) {
      event.preventDefault();
      dialog.focus();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  async function startCheckout() {
    if (!checkoutEnabled) {
      showToast('This space is available, but checkout is not open yet. No reservation or payment has been made.');
      announce(formatSpaceId(selectedIndex) + ' is available. ONE WALL checkout is currently disabled.');
      return;
    }
    if (!currentUser) {
      showToast('Sign in to continue with this space.');
      setAuthMode('signin');
      openAuthDialog();
      return;
    }
    if (typeof window.Razorpay !== 'function') {
      showToast('Secure checkout could not load. Refresh the page and try again.');
      return;
    }

    const spaceNumber = selectedIndex + 1;
    requestButton.disabled = true;
    try {
      const { data, error } = await supabaseClient.functions.invoke('create-payment-order', {
        body: { space_number: spaceNumber }
      });
      if (error || !data || !data.order || !data.key_id) {
        const message = error && error.message ? error.message : (data && data.error) || 'Could not start checkout.';
        throw new Error(message);
      }

      const checkout = new window.Razorpay({
        key: data.key_id,
        amount: data.order.amount,
        currency: data.order.currency,
        name: 'ONE WALL',
        description: 'One-time allocation for space ' + spaceNumber,
        order_id: data.order.id,
        prefill: currentUser.email ? { email: currentUser.email } : {},
        theme: { color: '#8b5cf6' },
        modal: {
          ondismiss: () => showToast('Checkout closed. Any temporary hold will expire automatically.')
        },
        handler: async (response) => {
          showToast('Verifying payment securely…');
          const { data: verification, error: verificationError } = await supabaseClient.functions.invoke('verify-payment', {
            body: response
          });
          if (verificationError || !verification || verification.status !== 'paid') {
            showToast('Payment needs verification. Do not pay again; contact ONE WALL support with your payment reference.');
            announce('Payment submitted. Ownership is not shown until server verification completes.');
            return;
          }
          liveStatuses.set(spaceNumber, 'sold');
          minimapBaseImage = null;
          selectedLabel.textContent = formatSpaceId(spaceNumber - 1);
          announce('Payment verified. Space ' + spaceNumber + ' is now sold and allocated to your account.');
          drawWall();
          drawWallMinimap();
          showToast('Payment verified. ONE WALL space ' + spaceNumber + ' is allocated to your account.');
        }
      });

      checkout.on('payment.failed', (event) => {
        const description = event && event.error && event.error.description;
        showToast(description || 'Payment was not completed. Your space hold will expire automatically.');
      });
      checkout.open();
    } catch (error) {
      showToast(error && error.message ? error.message : 'Checkout could not be started. Please try again.');
    } finally {
      requestButton.disabled = false;
    }
  }

  function openRequestDialog() {
    if (selectedIndex < 0) {
      showToast('Select an available space first.');
      return;
    }
    if (liveMode) {
      void startCheckout();
      return;
    }
    requestPreviousFocus = document.activeElement;
    dialogSpace.textContent = formatSpaceId(selectedIndex) + ' · proposed one-time price $1 · offline demo only';
    requestModal.hidden = false;
    brandInput.focus();
  }

  function closeRequestDialog() {
    requestModal.hidden = true;
    requestForm.reset();
    if (requestPreviousFocus && typeof requestPreviousFocus.focus === 'function') requestPreviousFocus.focus();
  }

  function updateAuthButton(user) {
    currentUser = user || null;
    authButton.textContent = currentUser ? 'Sign out' : 'Sign in';
    authButton.setAttribute('aria-label', currentUser ? 'Sign out of ONE WALL' : 'Sign in to ONE WALL');
    authStatus.hidden = !currentUser;
    authIdentity.textContent = currentUser
      ? 'Signed in · ' + (currentUser.email || 'ONE WALL account')
      : '';
  }

  function openAuthDialog() {
    if (!supabaseClient) {
      showToast('Account service is not available. Please refresh and try again.');
      return;
    }
    authPreviousFocus = document.activeElement;
    authMessage.textContent = '';
    authModal.hidden = false;
    authEmail.focus();
  }

  function closeAuthDialog() {
    authModal.hidden = true;
    authForm.reset();
    authMessage.textContent = '';
    if (authPreviousFocus && typeof authPreviousFocus.focus === 'function') authPreviousFocus.focus();
  }

  function setAuthMode(mode) {
    authMode = mode;
    const signingUp = mode === 'signup';
    authTitle.textContent = signingUp ? 'Create your account' : 'Sign in';
    authDescription.textContent = signingUp
      ? 'Create a ONE WALL account with your email address.'
      : 'Sign in to your ONE WALL account.';
    authSubmit.textContent = signingUp ? 'Create account' : 'Sign in';
    authModeToggle.textContent = signingUp ? 'Already have an account? Sign in' : 'New to ONE WALL? Create an account';
    authPassword.autocomplete = signingUp ? 'new-password' : 'current-password';
    authMessage.textContent = '';
    authResend.hidden = !pendingConfirmationEmail;
  }

  function startAuthResendCooldown(seconds = 60) {
    authResendCooldownUntil = Date.now() + seconds * 1000;
    authResend.disabled = true;
    if (authResendCooldownTimer) window.clearTimeout(authResendCooldownTimer);
    const update = () => {
      const remaining = Math.max(0, Math.ceil((authResendCooldownUntil - Date.now()) / 1000));
      if (remaining > 0) {
        authResend.textContent = 'Resend available in ' + remaining + 's';
        authResendCooldownTimer = window.setTimeout(update, 1000);
      } else {
        authResend.disabled = false;
        authResend.textContent = 'Resend confirmation email';
        authResendCooldownTimer = null;
      }
    };
    update();
  }

  async function resendSignupConfirmation() {
    const email = (pendingConfirmationEmail || authEmail.value).trim();
    if (!email) {
      authMessage.textContent = 'Enter your email address first.';
      authEmail.focus();
      return;
    }
    if (Date.now() < authResendCooldownUntil) {
      const remaining = Math.ceil((authResendCooldownUntil - Date.now()) / 1000);
      authMessage.textContent = 'Please wait ' + remaining + ' seconds before requesting another email.';
      return;
    }

    authResend.disabled = true;
    authMessage.textContent = 'Sending a fresh confirmation email…';
    try {
      const { error } = await supabaseClient.auth.resend({
        type: 'signup',
        email,
        options: { emailRedirectTo: ONE_WALL_SITE_URL }
      });
      if (error) throw error;
      pendingConfirmationEmail = email;
      authMessage.textContent = 'A fresh confirmation email has been sent. Use the newest email only, and open its link once.';
      startAuthResendCooldown(60);
    } catch (error) {
      const message = error && error.message ? error.message : 'Could not resend the confirmation email.';
      authMessage.textContent = /rate limit|after \d+ seconds|too many/i.test(message)
        ? 'Supabase is temporarily limiting confirmation emails. Wait 60 seconds, then try once.'
        : message;
      if (!authResendCooldownTimer) authResend.disabled = false;
    }
  }

  async function handleAuthSubmit(event) {
    event.preventDefault();
    if (!supabaseClient) {
      authMessage.textContent = 'Account service is not connected. Refresh the page and try again.';
      return;
    }
    const email = authEmail.value.trim();
    const password = authPassword.value;
    if (!email || !password) {
      authMessage.textContent = 'Enter your email address and password.';
      return;
    }
    if (password.length < 8) {
      authMessage.textContent = 'Use a password with at least 8 characters.';
      return;
    }

    authSubmit.disabled = true;
    authMessage.textContent = authMode === 'signup' ? 'Creating your account…' : 'Signing in…';
    try {
      if (authMode === 'signup') {
        const { data, error } = await supabaseClient.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: ONE_WALL_SITE_URL }
        });
        if (error) throw error;
        if (data.session) {
          pendingConfirmationEmail = '';
          authResend.hidden = true;
          updateAuthButton(data.user || data.session.user);
          closeAuthDialog();
          showToast('Your ONE WALL account is ready. You are signed in.');
        } else {
          pendingConfirmationEmail = email;
          authResend.hidden = false;
          authMessage.textContent = 'Check your inbox for the confirmation email. Open the newest link once. If it has expired, use Resend confirmation email below.';
          startAuthResendCooldown(60);
        }
      } else {
        const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
        if (error) {
          if (/email not confirmed/i.test(error.message || '') || error.code === 'email_not_confirmed') {
            pendingConfirmationEmail = email;
            authResend.hidden = false;
            authMessage.textContent = 'This account still needs email confirmation. Request a fresh link below.';
            startAuthResendCooldown(60);
            return;
          }
          throw error;
        }
        pendingConfirmationEmail = '';
        authResend.hidden = true;
        updateAuthButton(data.user);
        closeAuthDialog();
        showToast('Signed in successfully. Welcome to ONE WALL.');
      }
    } catch (error) {
      authMessage.textContent = error && error.message ? error.message : 'Account action failed. Please try again.';
    } finally {
      authSubmit.disabled = false;
    }
  }

  async function loadLiveWall() {
    const pageSize = 1000;
    const pages = Array.from({ length: TILE_COUNT / pageSize }, (_, page) => page);
    const results = await Promise.all(pages.map(async (page) => {
      const start = page * pageSize;
      const { data, error } = await supabaseClient
        .from('spaces')
        .select('space_number,status,ad_title,ad_image_url,destination_url')
        .order('space_number', { ascending: true })
        .range(start, start + pageSize - 1);
      if (error) throw error;
      return data || [];
    }));

    liveStatuses = new Map();
    liveAds = new Map();
    minimapBaseImage = null;
    for (const page of results) {
      for (const space of page) {
        liveStatuses.set(space.space_number, space.status);
        if (space.status === 'sold') liveAds.set(space.space_number, space);
      }
    }
    if (liveStatuses.size !== TILE_COUNT) {
      throw new Error('The live wall returned an incomplete inventory page.');
    }

    const { data: config, error: configError } = await supabaseClient
      .from('pixora_public_config')
      .select('price_minor,currency,checkout_enabled')
      .single();
    if (!configError && config) {
      checkoutEnabled = config.checkout_enabled;
    }

    const { count: availableCount, error: availabilityError } = await supabaseClient
      .from('spaces')
      .select('space_number', { count: 'exact', head: true })
      .eq('status', 'available')
      .neq('space_number', 1);
    const hasFullAvailabilityCount = !availabilityError && Number.isInteger(availableCount);

    liveMode = true;
    if (checkoutEnabled) {
      checkoutNotice.textContent = hasFullAvailabilityCount
        ? 'Checkout is enabled. ' + availableCount.toLocaleString('en-US') + ' of ' + TOTAL_SPACES.toLocaleString('en-US') + ' spaces are available. The visible grid previews spaces 1–10,000; use the number checker to inspect any space.'
        : 'Checkout is enabled. The visible grid previews spaces 1–10,000; use the number checker to inspect any space from 1 to 1,000,000.';
    } else if (hasFullAvailabilityCount) {
      checkoutNotice.textContent = 'Live inventory connected: ' + availableCount.toLocaleString('en-US') + ' of ' + TOTAL_SPACES.toLocaleString('en-US') + ' spaces are available. The grid previews spaces 1–10,000; use the number checker to inspect any space. Checkout is not open yet; no payment can be made.';
    } else {
      checkoutNotice.textContent = 'The live grid preview loaded for spaces 1–10,000. Use the number checker to inspect any space from 1 to 1,000,000. The full availability total is temporarily unavailable. Checkout is not open yet; no payment can be made.';
    }
    drawWall();
    drawWallMinimap();
    announce(hasFullAvailabilityCount
      ? 'Live ONE WALL inventory loaded. ' + availableCount.toLocaleString('en-US') + ' spaces are available across the full wall.'
      : 'The live ONE WALL grid preview is loaded. You can check any space from 1 to 1,000,000.');
  }

  async function initializeBackend() {
    const testHost = location.protocol === 'about:' ||
      location.hostname === 'localhost' ||
      location.hostname === '127.0.0.1';
    if (testHost || !window.supabase || typeof window.supabase.createClient !== 'function') {
      checkoutNotice.textContent = 'Offline preview mode. Live inventory and account sign-in are unavailable in this preview.';
      authButton.disabled = true;
      return;
    }

    try {
      supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
        auth: {
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: true
        }
      });

      supabaseClient.auth.onAuthStateChange((event, session) => {
        updateAuthButton(session ? session.user : null);
        if (event === 'SIGNED_IN' && session && authCallbackType === 'signup') {
          authMessage.textContent = 'Email confirmed successfully. Your ONE WALL account is ready.';
          authResend.hidden = true;
          pendingConfirmationEmail = '';
          const cleanUrl = window.location.pathname + window.location.search;
          window.history.replaceState({}, document.title, cleanUrl);
        }
      });

      const { data } = await supabaseClient.auth.getSession();
      updateAuthButton(data && data.session ? data.session.user : null);
      if (authCallbackError) {
        setAuthMode('signin');
        openAuthDialog();
        authMessage.textContent = /expired|invalid|token.*not found/i.test(authCallbackError)
          ? 'This confirmation link has already been used or expired. Sign in if you already confirmed your email, or request a fresh link once.'
          : 'Email confirmation did not complete: ' + authCallbackError;
        const cleanUrl = window.location.pathname + window.location.search;
        window.history.replaceState({}, document.title, cleanUrl);
      } else if (authCallbackType === 'signup' && data && data.session) {
        updateAuthButton(data.session.user);
        showToast('Email confirmed. You are signed in to ONE WALL.');
        const cleanUrl = window.location.pathname + window.location.search;
        window.history.replaceState({}, document.title, cleanUrl);
      }

      await loadLiveWall();
    } catch (error) {
      liveMode = false;
      checkoutNotice.textContent = 'ONE WALL could not load live inventory. Refresh the page to retry. Do not treat the offline preview as actual availability.';
      if (authCallbackError) {
        setAuthMode('signin');
        openAuthDialog();
        authMessage.textContent = 'The confirmation page loaded, but the account service could not connect. Check your connection and open ONE WALL again.';
      }
      announce('Live inventory is temporarily unavailable.');
      drawWall();
    }
  }

  function setupPreviewPixels() {
    const container = document.getElementById('previewPixels');
    const fragment = document.createDocumentFragment();
    for (let i = 0; i < 400; i += 1) fragment.appendChild(document.createElement('i'));
    container.appendChild(fragment);
  }

  wallZoomIn.addEventListener('click', () => animateWallZoom(wallZoom * 2));
  wallZoomOut.addEventListener('click', () => animateWallZoom(wallZoom / 2));
  wallZoomReset.addEventListener('click', resetWallCamera);
  wallMinimap.addEventListener('click', jumpToMinimapPoint);
  wallMinimap.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      resetWallCamera();
    }
  });

  wallViewport.addEventListener('wheel', (event) => {
    event.preventDefault();
    setWallZoom(wallZoom * Math.exp(-event.deltaY * 0.002), event.clientX, event.clientY);
  }, { passive: false });

  wallViewport.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.preventDefault();
    wallViewport.setPointerCapture(event.pointerId);
    wallPointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (wallPointers.size === 1) {
      wallGestureMoved = false;
      wallPointerStart = {
        x: event.clientX, y: event.clientY,
        panX: wallPanX, panY: wallPanY
      };
    } else if (wallPointers.size === 2) {
      const points = Array.from(wallPointers.values());
      const rect = wallViewport.getBoundingClientRect();
      const centerX = (points[0].x + points[1].x) / 2;
      const centerY = (points[0].y + points[1].y) / 2;
      wallPointerStart = {
        distance: Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y),
        zoom: wallZoom,
        worldX: (centerX - rect.left - wallPanX) / wallZoom,
        worldY: (centerY - rect.top - wallPanY) / wallZoom
      };
    }
  });

  wallViewport.addEventListener('pointermove', (event) => {
    if (!wallPointers.has(event.pointerId)) return;
    wallPointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (wallPointers.size === 1 && wallPointerStart && wallPointerStart.panX !== undefined) {
      const dx = event.clientX - wallPointerStart.x;
      const dy = event.clientY - wallPointerStart.y;
      if (Math.abs(dx) + Math.abs(dy) > 6) wallGestureMoved = true;
      if (wallGestureMoved && wallZoom > 1) {
        wallPanX = wallPointerStart.panX + dx;
        wallPanY = wallPointerStart.panY + dy;
        applyWallCamera();
      }
    } else if (wallPointers.size === 2 && wallPointerStart && wallPointerStart.distance > 0) {
      const points = Array.from(wallPointers.values());
      const distance = Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
      const centerX = (points[0].x + points[1].x) / 2;
      const centerY = (points[0].y + points[1].y) / 2;
      if (Math.abs(distance - wallPointerStart.distance) > 3) wallGestureMoved = true;
      wallZoom = Math.max(1, Math.min(100, wallPointerStart.zoom * distance / wallPointerStart.distance));
      const rect = wallViewport.getBoundingClientRect();
      wallPanX = centerX - rect.left - wallPointerStart.worldX * wallZoom;
      wallPanY = centerY - rect.top - wallPointerStart.worldY * wallZoom;
      applyWallCamera();
    }
  });

  function finishWallPointer(event) {
    if (!wallPointers.has(event.pointerId)) return;
    wallPointers.delete(event.pointerId);
    if (wallGestureMoved) {
      suppressWallClick = true;
      window.setTimeout(() => { suppressWallClick = false; }, 0);
    }
    if (wallPointers.size === 1) {
      const remaining = Array.from(wallPointers.values())[0];
      wallPointerStart = {
        x: remaining.x, y: remaining.y,
        panX: wallPanX, panY: wallPanY
      };
    } else {
      wallPointerStart = null;
    }
    if (wallPointers.size === 0) wallGestureMoved = false;
  }

  wallViewport.addEventListener('pointerup', finishWallPointer);
  wallViewport.addEventListener('pointercancel', finishWallPointer);
  window.addEventListener('resize', applyWallCamera);
  if ('ResizeObserver' in window) {
    new ResizeObserver(applyWallCamera).observe(wallViewport);
  }

  wallViewport.addEventListener('click', selectFromCanvas);
  canvas.addEventListener('focus', drawWall);
  canvas.addEventListener('blur', drawWall);
  canvas.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown'].includes(event.key)) {
      event.preventDefault();
      moveFocus(event.key);
      drawWall();
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (focusedIndex === 0) openFoundingProfile();
      else void selectSpace(focusedIndex + 1);
    }
  });

  lookupForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const value = numberInput.value.trim();
    if (value === '') {
      showToast('Enter a space number first.');
      numberInput.focus();
      return;
    }
    void selectSpace(Number(value));
  });

  foundingClose.addEventListener('click', closeFoundingProfile);
  adProfileClose.addEventListener('click', closeAdProfile);
  adProfileModal.addEventListener('click', (event) => {
    if (event.target === adProfileModal) closeAdProfile();
  });
  foundingModal.addEventListener('click', (event) => {
    if (event.target === foundingModal) closeFoundingProfile();
  });

  infoMenu.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', () => {
      infoMenu.open = false;
    });
  });
  document.addEventListener('click', (event) => {
    if (infoMenu.open && !infoMenu.contains(event.target)) infoMenu.open = false;
  });

  requestButton.addEventListener('click', openRequestDialog);
  requestClose.addEventListener('click', closeRequestDialog);
  requestModal.addEventListener('click', (event) => {
    if (event.target === requestModal) closeRequestDialog();
  });

  authButton.addEventListener('click', async () => {
    if (!supabaseClient) {
      showToast('Account service is not available right now.');
      return;
    }
    if (currentUser) {
      authButton.disabled = true;
      const { error } = await supabaseClient.auth.signOut();
      authButton.disabled = false;
      if (error) showToast(error.message);
      else showToast('You have signed out.');
    } else {
      setAuthMode('signin');
      openAuthDialog();
    }
  });
  authClose.addEventListener('click', closeAuthDialog);
  authModal.addEventListener('click', (event) => {
    if (event.target === authModal) closeAuthDialog();
  });
  authModeToggle.addEventListener('click', () => {
    setAuthMode(authMode === 'signin' ? 'signup' : 'signin');
  });
  authForm.addEventListener('submit', handleAuthSubmit);
  authResend.addEventListener('click', resendSignupConfirmation);

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !requestModal.hidden) closeRequestDialog();
    if (event.key === 'Escape' && !authModal.hidden) closeAuthDialog();
    if (event.key === 'Escape' && !foundingModal.hidden) closeFoundingProfile();
    if (event.key === 'Escape' && !adProfileModal.hidden) closeAdProfile();
    if (event.key === 'Escape' && infoMenu.open) {
      infoMenu.open = false;
      infoMenu.querySelector('summary').focus();
    }
    trapFocus(event, requestModal, requestDialog);
    trapFocus(event, authModal, authDialog);
    trapFocus(event, foundingModal, foundingDialog);
    trapFocus(event, adProfileModal, adProfileModal.querySelector('.dialog'));
  });

  brandInput.addEventListener('input', () => brandInput.setCustomValidity(''));
  destinationInput.addEventListener('input', () => destinationInput.setCustomValidity(''));

  requestForm.addEventListener('submit', (event) => {
    event.preventDefault();
    brandInput.value = brandInput.value.trim();
    emailInput.value = emailInput.value.trim();

    brandInput.setCustomValidity(brandInput.value ? '' : 'Enter a brand or project name.');
    destinationInput.setCustomValidity('');
    if (destinationInput.value.trim()) {
      try {
        const destination = new URL(destinationInput.value.trim());
        if (!['http:', 'https:'].includes(destination.protocol)) {
          destinationInput.setCustomValidity('Use an http or https website link.');
        }
      } catch {
        destinationInput.setCustomValidity('Enter a valid website URL.');
      }
    }

    if (!requestForm.reportValidity()) return;
    closeRequestDialog();
    showToast('Offline demo complete: no details were sent or stored.');
  });

  setupPreviewPixels();
  applyWallCamera();
  drawWallMinimap();
  void initializeBackend();
})();