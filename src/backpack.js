import { ITEMS, bestPickaxe } from './crafting.js';

export const BACKPACK_SLOTS = 54;
export const STACK_SIZE = 64;
const stackLimit = (id) => ITEMS[id]?.tier || ITEMS[id]?.weapon || id === 'water_bucket' || id === 'lava_bucket' ? 1 : STACK_SIZE;

export function createBackpack(saved) {
  const slots = Array(BACKPACK_SLOTS).fill(null);
  if (!Array.isArray(saved)) return slots;
  for (let i = 0; i < Math.min(saved.length, BACKPACK_SLOTS); i++) {
    const stack = saved[i];
    if (stack && ITEMS[stack.id] && Number.isInteger(stack.count) && stack.count > 0 && stack.count <= stackLimit(stack.id)) {
      slots[i] = { id: stack.id, count: stack.count };
    }
  }
  return slots;
}

export function backpackStats(slots) {
  return { used: slots.filter(Boolean).length, items: slots.reduce((sum, stack) => sum + (stack?.count || 0), 0) };
}

export function storeInBackpack(slots, inventory, id, amount = STACK_SIZE, preferredSlot = null, unlimited = false) {
  if (!ITEMS[id] || !(amount > 0)) return 0;
  let remaining = unlimited ? Math.min(amount, STACK_SIZE) : Math.min(amount, Math.max(0, inventory[id] || 0));
  if (!Number.isFinite(remaining)) remaining = unlimited ? STACK_SIZE : Math.max(0, inventory[id] || 0);
  remaining = Math.floor(remaining);
  if (!remaining) return 0;
  const candidates = Number.isInteger(preferredSlot)
    ? [preferredSlot]
    : [
      ...slots.map((stack, index) => stack?.id === id && stack.count < stackLimit(id) ? index : -1).filter((index) => index >= 0),
      ...slots.map((stack, index) => stack ? -1 : index).filter((index) => index >= 0),
    ];
  let moved = 0;
  for (const index of candidates) {
    if (index < 0 || index >= slots.length) continue;
    const stack = slots[index];
    if (stack && stack.id !== id) continue;
    const take = Math.min(remaining, stackLimit(id) - (stack?.count || 0));
    if (!take) continue;
    if (stack) stack.count += take;
    else slots[index] = { id, count: take };
    remaining -= take;
    moved += take;
    if (!remaining) break;
  }
  if (!unlimited && moved) inventory[id] -= moved;
  return moved;
}

export function storeHotbarSlot(backpack, hotbar, inventory, index, creative = false, preferredSlot = null) {
  if (!Number.isInteger(index) || index < 0 || index >= hotbar.length) return null;
  const equipped = hotbar[index];
  const id = equipped === 'pickaxe' ? bestPickaxe(inventory) : equipped;
  if (!id || !ITEMS[id]) return null;
  const count = storeInBackpack(backpack, inventory, id, stackLimit(id), preferredSlot, creative);
  if (!count) return null;
  hotbar[index] = null;
  return { id, count };
}

export function takeFromBackpack(slots, inventory, index, amount = Infinity) {
  if (!Number.isInteger(index) || index < 0 || index >= slots.length || !(amount > 0)) return null;
  const stack = slots[index];
  if (!stack) return null;
  const moved = Math.min(stack.count, amount);
  inventory[stack.id] = (inventory[stack.id] || 0) + moved;
  stack.count -= moved;
  if (!stack.count) slots[index] = null;
  return { id: stack.id, count: moved };
}

export function moveBackpackStack(slots, from, to) {
  if (!Number.isInteger(from) || !Number.isInteger(to) || from === to || !slots[from] || to < 0 || to >= slots.length) return false;
  const source = slots[from], destination = slots[to];
  if (destination?.id === source.id) {
    const moved = Math.min(source.count, stackLimit(source.id) - destination.count);
    if (!moved) return false;
    destination.count += moved;
    source.count -= moved;
    if (!source.count) slots[from] = null;
  } else {
    slots[from] = destination;
    slots[to] = source;
  }
  return true;
}
