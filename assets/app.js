'use strict';

(() => {
  const SAMPLE_SIZE = 100;
  const TILE_COUNT = SAMPLE_SIZE * SAMPLE_SIZE;
  const canvas = document.getElementById('wallCanvas');
  const status = document.getElementById('statusMessage');
  const selectedLabel = document.getElementById('spaceId');
  const numberInput = document.getElementById('spaceNumber');
  const lookupForm = document.getElementById('spaceLookup');
  const requestButton = document.getElementById('requestSpace');
  const modal = document.getElementById('requestModal');
  const dialog = modal.querySelector('.dialog');
  const closeButton = document.getElementById('closeDialog');
  const requestForm = document.getElementById('requestForm');
  const dialogSpace = document.getElementById('dialogSpace');
  const brandInput = document.getElementById('brandName');
  const emailInput = document.getElementById('contactEmail');
  const destinationInput = document.getElementById('destinationUrl');
  const toast = document.createElement('p');
  toast.id = 'toast';
  toast.className = 'toast';
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  toast.hidden = true;
  document.body.appendChild(toast);

  const context = canvas.getContext('2d', { alpha: false });
  const claimed = new Set();
  for (let i = 0; i < 360; i += 1) {
    claimed.add((i * 7919 + 173) % TILE_COUNT);
  }

  let selectedIndex = -1;
  let focusedIndex = 0;
  let previousFocus = null;
  let toastTimer = null;

  function formatSpaceId(index) {
    return `PX-${String(index + 1).padStart(6, '0')}`;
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
    }, 2800);
  }

  function drawWall() {
    if (!context) {
      canvas.hidden = true;
      announce('The visual grid is unavailable in this browser. Use the space-number field instead.');
      return;
    }

    const cellSize = canvas.width / SAMPLE_SIZE;
    context.clearRect(0, 0, canvas.width, canvas.height);
    for (let index = 0; index < TILE_COUNT; index += 1) {
      const x = (index % SAMPLE_SIZE) * cellSize;
      const y = Math.floor(index / SAMPLE_SIZE) * cellSize;
      context.fillStyle = claimed.has(index) ? '#7656b8' : '#29354d';
      context.fillRect(x + 1, y + 1, cellSize - 2, cellSize - 2);
    }

    if (selectedIndex >= 0) {
      context.strokeStyle = '#67e8f9';
      context.lineWidth = 3;
      context.strokeRect(
        (selectedIndex % SAMPLE_SIZE) * cellSize + 1.5,
        Math.floor(selectedIndex / SAMPLE_SIZE) * cellSize + 1.5,
        cellSize - 3,
        cellSize - 3
      );
    }

    if (document.activeElement === canvas) {
      context.strokeStyle = '#fbbf24';
      context.lineWidth = 2;
      context.strokeRect(
        (focusedIndex % SAMPLE_SIZE) * cellSize + 2.5,
        Math.floor(focusedIndex / SAMPLE_SIZE) * cellSize + 2.5,
        cellSize - 5,
        cellSize - 5
      );
    }
  }

  function selectSpace(number) {
    if (!Number.isInteger(number) || number < 1 || number > TILE_COUNT) {
      showToast(`Enter a whole number from 1 to ${TILE_COUNT.toLocaleString('en-US')}.`);
      numberInput.setAttribute('aria-invalid', 'true');
      return false;
    }

    numberInput.removeAttribute('aria-invalid');
    const index = number - 1;
    focusedIndex = index;
    if (claimed.has(index)) {
      announce(`${formatSpaceId(index)} is marked as claimed in this illustrative sample. Choose another tile.`);
      showToast('That sample tile is marked claimed. Choose another.');
      drawWall();
      return false;
    }

    selectedIndex = index;
    selectedLabel.textContent = formatSpaceId(index);
    announce(`${formatSpaceId(index)} selected in the demonstration grid. No reservation has been made.`);
    drawWall();
    return true;
  }

  function selectFromCanvas(event) {
    const bounds = canvas.getBoundingClientRect();
    if (bounds.width <= 0 || bounds.height <= 0) return;
    const relativeX = (event.clientX - bounds.left) / bounds.width;
    const relativeY = (event.clientY - bounds.top) / bounds.height;
    if (relativeX < 0 || relativeY < 0 || relativeX > 1 || relativeY > 1) return;

    const column = Math.min(SAMPLE_SIZE - 1, Math.floor(relativeX * SAMPLE_SIZE));
    const row = Math.min(SAMPLE_SIZE - 1, Math.floor(relativeY * SAMPLE_SIZE));
    const index = row * SAMPLE_SIZE + column;
    selectSpace(index + 1);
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

  function openDialog() {
    if (selectedIndex < 0) {
      showToast('Select an available sample tile first.');
      return;
    }
    previousFocus = document.activeElement;
    dialogSpace.textContent = `${formatSpaceId(selectedIndex)} · proposed one-time price $1 · demo only`;
    modal.hidden = false;
    document.getElementById('brandName').focus();
  }

  function closeDialog() {
    modal.hidden = true;
    requestForm.reset();
    if (previousFocus && typeof previousFocus.focus === 'function') previousFocus.focus();
  }

  function trapDialogFocus(event) {
    if (event.key !== 'Tab' || modal.hidden) return;
    const focusable = Array.from(dialog.querySelectorAll('button, input, a[href], [tabindex]:not([tabindex="-1"])'))
      .filter((element) => !element.disabled && element.getAttribute('aria-hidden') !== 'true');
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

  function setupPreviewPixels() {
    const container = document.getElementById('previewPixels');
    const fragment = document.createDocumentFragment();
    for (let i = 0; i < 400; i += 1) fragment.appendChild(document.createElement('i'));
    container.appendChild(fragment);
  }

  canvas.addEventListener('click', selectFromCanvas);
  canvas.addEventListener('focus', drawWall);
  canvas.addEventListener('blur', drawWall);
  canvas.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown'].includes(event.key)) {
      event.preventDefault();
      moveFocus(event.key);
      drawWall();
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      selectSpace(focusedIndex + 1);
    }
  });

  lookupForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const value = numberInput.value.trim();
    if (value === '') {
      showToast('Enter a sample space number first.');
      numberInput.focus();
      return;
    }
    selectSpace(Number(value));
  });

  requestButton.addEventListener('click', openDialog);
  closeButton.addEventListener('click', closeDialog);
  modal.addEventListener('click', (event) => {
    if (event.target === modal) closeDialog();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !modal.hidden) closeDialog();
    trapDialogFocus(event);
  });

  // Clear custom validation errors as the visitor edits the relevant field.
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
    closeDialog();
    showToast('Demo complete: no details were sent, stored or used to reserve a space.');
  });

  setupPreviewPixels();
  drawWall();
})();
