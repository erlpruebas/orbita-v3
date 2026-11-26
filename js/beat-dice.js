/** Familias de beats y selección del Dado Mágico. */

import { startOrRestartBeatTransport } from './clock-looper.js';
import { resolveLang } from './i18n.js';
import { getState } from './state.js';
import { getNoteNameUpper } from './theory.js';
import { showSessionToast } from './ui-modals.js';

export const BEAT_DICE_RECIPES = Object.freeze([
  { id: 'melodic-trap', styles: [{
    es: 'Trap Melódico', en: 'Melodic Trap', bpm: [130, 150],
    drumSlot: 0, drums: [0, 13], accompaniments: [2, 3, 8], sounds: [0, 2, 8],
    harmony: [[1, 'm'], [7, 'm'], [9, 'm']], humanize: [0, 1]
  }] },
  { id: 'dark-trap', styles: [{
    es: 'Trap Oscuro', en: 'Dark Trap', bpm: [132, 152],
    drumSlot: 0, drums: [0, 13], accompaniments: [0, 3], sounds: [0, 5, 8],
    harmony: [[0, 'm'], [1, 'm'], [4, 'm']], humanize: [0, 1]
  }] },
  { id: 'dark-reggaeton', styles: [{
    es: 'Reggaeton Dark', en: 'Dark Reggaeton', bpm: [88, 99],
    drumSlot: 1, drums: [1], accompaniments: [0, 1], sounds: [0, 5, 6],
    harmony: [[1, 'm'], [2, 'm'], [5, 'm']], humanize: [0, 1]
  }] },
  { id: 'sad-perreo', styles: [{
    es: 'Perreo Melancólico', en: 'Melancholic Perreo', bpm: [90, 104],
    drumSlot: 1, drums: [1], accompaniments: [1, 3], sounds: [2, 6, 7],
    harmony: [[3, 'M'], [5, 'm'], [15, 'm']], humanize: [0, 1, 2]
  }] },
  { id: 'afro', styles: [
    {
      es: 'Afro Amapiano', en: 'Afro Amapiano', bpm: [108, 116],
      drumSlot: 2, drums: [2], accompaniments: [3, 4], sounds: [1, 4, 5],
      harmony: [[5, 'm'], [12, 'm']], humanize: [1, 2]
    },
    {
      es: 'Afro Sunset', en: 'Afro Sunset', bpm: [96, 112],
      drumSlot: 2, drums: [9, 2], accompaniments: [4, 8], sounds: [3, 4, 6],
      harmony: [[6, 'm'], [12, 'M'], [14, 'M']], humanize: [1, 2]
    }
  ] },
  { id: 'ukg', styles: [{
    es: 'UK Garage 2-Step', en: 'UK Garage 2-Step', bpm: [128, 138],
    drumSlot: 3, drums: [3, 16], accompaniments: [5, 8], sounds: [1, 5, 6],
    harmony: [[11, 'M'], [15, 'm']], humanize: [0, 1]
  }] },
  { id: 'bedroom-pop', styles: [{
    es: 'Indie Bedroom Pop', en: 'Indie Bedroom Pop', bpm: [78, 106],
    drumSlot: 4, drums: [4, 20], accompaniments: [3, 6], sounds: [1, 3, 7],
    harmony: [[9, 'm'], [10, 'M']], humanize: [1, 2]
  }] },
  { id: 'indie-electro', styles: [{
    es: 'Indie Electro', en: 'Indie Electro', bpm: [108, 128],
    drumSlot: 4, drums: [4, 20], accompaniments: [6, 8], sounds: [3, 6, 8],
    harmony: [[9, 'M'], [14, 'M'], [15, 'm']], humanize: [1, 2]
  }] },
  { id: 'drill', styles: [{
    es: 'Drill Bounce', en: 'Drill Bounce', bpm: [138, 154],
    drumSlot: 5, drums: [5], accompaniments: [0, 1], sounds: [0, 5, 7],
    harmony: [[2, 'm'], [4, 'm'], [13, 'm']], humanize: [0, 1]
  }] },
  { id: 'pluggnb', styles: [{
    es: 'Pluggnb Cloud', en: 'Pluggnb Cloud', bpm: [130, 160],
    drumSlot: 6, drums: [6], accompaniments: [2, 3], sounds: [1, 2, 8],
    harmony: [[7, 'M'], [8, 'm'], [10, 'M']], humanize: [1, 2]
  }] },
  { id: 'boom-bap', styles: [{
    es: 'Boom Bap Freestyle', en: 'Boom Bap Freestyle', bpm: [82, 99],
    drumSlot: 7, drums: [7, 24], accompaniments: [0, 3], sounds: [1, 5, 7],
    harmony: [[5, 'm'], [10, 'M'], [13, 'm']], humanize: [1, 2]
  }] },
  { id: 'afro-house', styles: [{
    es: 'Soft Afro House', en: 'Soft Afro House', bpm: [116, 124],
    drumSlot: 8, drums: [8], accompaniments: [4, 7, 8], sounds: [4, 5, 8],
    harmony: [[6, 'm'], [11, 'M'], [15, 'm']], humanize: [0, 1, 2]
  }] }
]);

let lastRecipe = null;

function randomInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function pick(options) {
  return options.length > 1 ? options[randomInt(0, options.length - 1)] : options[0];
}

function findMatchingSlot(bank, ids) {
  const slots = bank.flatMap((id, slot) => ids.includes(id) ? [slot] : []);
  return pick(slots);
}

function selectSlot(bank, ids, fallbackSlot, fallbackId) {
  const slot = findMatchingSlot(bank, ids);
  if (slot !== undefined) return { slot, bank };

  const updated = [...bank];
  updated[fallbackSlot] = fallbackId;
  const freeIds = Array.from({ length: 9 }, (_, id) => id).filter(id => !updated.includes(id));
  for (let slot = bank.length; slot < fallbackSlot; slot++) updated[slot] = freeIds.shift();
  return { slot: fallbackSlot, bank: updated };
}

export function rollBeatDice() {
  const recipe = pick(BEAT_DICE_RECIPES.filter(candidate => candidate !== lastRecipe));
  const style = pick(recipe.styles);
  const st = getState();
  const [progressionIndex, scaleMode] = pick(style.harmony);
  const bpm = randomInt(...style.bpm);
  const rootSemitone = randomInt(0, 11);
  const drums = selectSlot(st.selectedDrums, style.drums, style.drumSlot, style.drumSlot);
  const accompanimentId = pick(style.accompaniments);
  const accompaniment = selectSlot(st.selectedAccompaniments, style.accompaniments, accompanimentId, accompanimentId);
  const soundSlot = findMatchingSlot(st.selectedSounds, style.sounds) ?? randomInt(0, st.selectedSounds.length - 1);
  const label = style[resolveLang(st.lang)];
  const key = getNoteNameUpper(rootSemitone, st.notation) + (scaleMode === 'm' ? 'm' : '');

  startOrRestartBeatTransport({
    bpm, rootSemitone, scaleMode, progressionIndex,
    activeDrumSlot: drums.slot, selectedDrums: drums.bank,
    accompaniment: accompaniment.slot + 1, selectedAccompaniments: accompaniment.bank,
    activeSoundSlot: soundSlot, humanize: pick(style.humanize),
    playMode: 'melody', octaveOffset: 1
  });
  lastRecipe = recipe;
  showSessionToast('dice.rolled', { label, bpm, key });
  return { recipe, label, bpm, rootSemitone, scaleMode };
}
