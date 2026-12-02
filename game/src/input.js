// Keyboard and mouse driving input for the player car.
export function createInput(canvas) {
  const keys = {};
  const mouse = { down: false, x: 0, y: 0 };
  const state = { throttle: false, brake: false, steer: 0, handbrake: false };

  window.addEventListener("keydown", (e) => {
    keys[e.code] = true;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
  });
  window.addEventListener("keyup", (e) => { keys[e.code] = false; });
  canvas.addEventListener("mousedown", (e) => {
    mouse.down = true;
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
  });
  window.addEventListener("mouseup", () => { mouse.down = false; });
  canvas.addEventListener("mousemove", (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
  });

  function poll() {
    state.throttle = !!(keys.KeyW || keys.ArrowUp);
    state.brake = !!(keys.KeyS || keys.ArrowDown);
    state.handbrake = !!keys.Space;
    let steer = 0;
    if (keys.KeyA || keys.ArrowLeft) steer -= 1;
    if (keys.KeyD || keys.ArrowRight) steer += 1;
    if (mouse.down) {
      if (mouse.y < 200) state.throttle = true;
      if (mouse.y > 460) state.brake = true;
      if (mouse.x < 430) steer -= 1;
      if (mouse.x > 530) steer += 1;
    }
    state.steer = steer;
    return state;
  }

  function pressed(code) {
    return !!keys[code];
  }

  return { poll, pressed, keys };
}
