// Input keyboard + mouse. Modul ini hanya menerjemahkan kejadian
// browser menjadi aksi permainan; main.js yang memutuskan artinya.

export function createInput(canvas, view) {
  const input = {
    held: false, // tombol utama sedang ditahan (mouse kiri / Space)
    pressedQueue: [], // aksi sekali-tekan: 'press' | 'release' | key huruf
    mouseX: view.width * 0.64,
    mouseY: view.height * 0.5,
  };

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * view.width,
      y: ((event.clientY - rect.top) / rect.height) * view.height,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = toCanvas(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const p = toCanvas(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
    if (!input.held) input.pressedQueue.push('press');
    input.held = true;
    canvas.focus();
  });

  window.addEventListener('pointerup', () => {
    if (input.held) input.pressedQueue.push('release');
    input.held = false;
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'spacebar') {
      event.preventDefault();
      if (!event.repeat && !input.held) input.pressedQueue.push('press');
      input.held = true;
      return;
    }
    if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'tab'].includes(key)) {
      event.preventDefault();
    }
    if (!event.repeat) input.pressedQueue.push(key);
  });

  window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'spacebar') {
      if (input.held) input.pressedQueue.push('release');
      input.held = false;
    }
  });

  // Ambil semua aksi yang antre sejak frame lalu.
  input.drain = () => {
    const actions = input.pressedQueue;
    input.pressedQueue = [];
    return actions;
  };

  return input;
}
