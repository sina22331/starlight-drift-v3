// input.js — keyboard and mouse input for the Ember Wake.
// W/↑ thrust, A/D steer, S brake, E scan, F dock, M music,
// ENTER deep space. Clicking a world (on the canvas or in the
// star-chart list) sets the navigation beacon to it.
export function createInput() {
  return {
    thrust: false,
    left: false,
    right: false,
    brake: false,
    mouseX: 0,
    mouseY: 0,
  };
}

export function bindInput(input, state, canvas) {
  const down = (e) => {
    if (e.repeat) return;
    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp': input.thrust = true; break;
      case 'KeyA':
      case 'ArrowLeft': input.left = true; break;
      case 'KeyD':
      case 'ArrowRight': input.right = true; break;
      case 'KeyS':
      case 'ArrowDown': input.brake = true; break;
      case 'KeyE': state.tryScan(); break;
      case 'KeyF': state.tryDock(); break;
      case 'KeyM': state.toggleMusic(); break;
      case 'Enter': state.tryDeepSpace(); break;
      default: break;
    }
  };
  const up = (e) => {
    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp': input.thrust = false; break;
      case 'KeyA':
      case 'ArrowLeft': input.left = false; break;
      case 'KeyD':
      case 'ArrowRight': input.right = false; break;
      case 'KeyS':
      case 'ArrowDown': input.brake = false; break;
      default: break;
    }
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);

  canvas.addEventListener('mousemove', (e) => {
    input.mouseX = e.clientX;
    input.mouseY = e.clientY;
  });
  canvas.addEventListener('click', (e) => {
    const site = state.pickSiteAt(e.clientX, e.clientY);
    if (site) state.setBeacon(site.id);
  });
  // The chart list is event-delegated: rows carry data-site.
  document.getElementById('chartList').addEventListener('click', (e) => {
    const row = e.target.closest('[data-site]');
    if (row) state.setBeacon(row.dataset.site);
  });
}
