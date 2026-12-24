export const MAX_HEALTH = 20;
export const MAX_HUNGER = 20;
export const DAY_SECONDS = 240;

export function createSurvival(saved = {}) {
  saved = saved && typeof saved === 'object' ? saved : {};
  const state = {
    health: Number.isFinite(saved.health) ? Math.max(0, Math.min(MAX_HEALTH, saved.health)) : MAX_HEALTH,
    hunger: Number.isFinite(saved.hunger) ? Math.max(0, Math.min(MAX_HUNGER, saved.hunger)) : MAX_HUNGER,
    dayTime: Number.isFinite(saved.dayTime) ? ((saved.dayTime % DAY_SECONDS) + DAY_SECONDS) % DAY_SECONDS : DAY_SECONDS * .22,
  };
  let hungerTimer = 0;
  let healthTimer = 0;

  return {
    state,
    get dayFraction() { return state.dayTime / DAY_SECONDS; },
    get isNight() { const p = state.dayTime / DAY_SECONDS; return p >= .65 || p < .12; },
    get dead() { return state.health <= 0; },
    damage(amount) {
      state.health = Math.max(0, state.health - amount);
      return state.health;
    },
    eat(points) {
      if (state.hunger >= MAX_HUNGER) return false;
      state.hunger = Math.min(MAX_HUNGER, state.hunger + points);
      return true;
    },
    respawn() {
      state.health = MAX_HEALTH;
      state.hunger = MAX_HUNGER;
      hungerTimer = 0;
      healthTimer = 0;
    },
    sleep() { state.dayTime = DAY_SECONDS * .22; },
    update(delta, moving = false, sprinting = false, needsFood = true) {
      const dt = Math.min(Math.max(delta, 0), .1);
      state.dayTime = (state.dayTime + dt) % DAY_SECONDS;
      if (!needsFood) return;
      hungerTimer += dt * (moving ? sprinting ? 1.7 : 1.2 : .7);
      if (hungerTimer >= 16) {
        state.hunger = Math.max(0, state.hunger - 1);
        hungerTimer -= 16;
      }
      healthTimer += dt;
      if (healthTimer >= 5) {
        if (state.hunger === 0) state.health = Math.max(0, state.health - 1);
        else if (state.hunger >= 18 && state.health < MAX_HEALTH) {
          state.health = Math.min(MAX_HEALTH, state.health + 1);
          state.hunger = Math.max(0, state.hunger - 1);
        }
        healthTimer = 0;
      }
    },
    serialize() { return { ...state }; },
  };
}
