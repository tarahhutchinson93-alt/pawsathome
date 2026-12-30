/**
 * The Share button. Inside Claude it opens Claude's own sharing options.
 * Anywhere else it opens the device's share sheet, or copies the link.
 */
import { sound } from '../audio/sound-effects.js';
import { byId } from '../core/helpers.js';
import { createElement } from './hud.js';
import { svgIcon } from './icons.js';

const SHARE_ICON =
  '<path d="M12 15V4M8 7.500L12 3.500l4 4M5 12.500V19a1.500 1.500 0 0 0 1.500 1.500h11A1.500 1.500 0 0 0 19 19v-6.500"/>';
const COPIED_MESSAGE_MS = 2200;

function showClaudeShareState(button, state) {
  button.hidden = !state;
  if (!state) return;
  button.disabled = !!state.disabled;
  button.setAttribute('aria-label', state.description ? `${state.label}. ${state.description}` : state.label);
  button.title = state.disabled || state.description || '';
  button.querySelector('.dot')?.remove();
  if (state.badge) {
    const dot = createElement('i');
    dot.className = 'dot';
    button.append(dot);
  }
}

/** Returns true when running inside Claude and its sharing options are available. */
async function connectClaudeShare(button) {
  if (!window.claude?.use) return false;
  try {
    const ui = await window.claude.use('ui');
    if (!ui) return false;
    let state = null;
    const control = await ui.share({
      at: button,
      change(next) {
        state = next;
        showClaudeShareState(button, next);
      },
    });
    button.onclick = () => {
      sound.pop();
      Promise.resolve(control.set({ open: !state?.open })).catch(() => {});
    };
    return true;
  } catch {
    return false;
  }
}

async function copyLink(url, label) {
  try {
    await navigator.clipboard.writeText(url);
    label.textContent = 'Link copied';
    setTimeout(() => (label.textContent = 'Share'), COPIED_MESSAGE_MS);
  } catch {
    window.prompt('Copy this link:', url);
  }
}

function connectWebShare(button) {
  const url = location.origin + location.pathname;
  const label = button.querySelector('span');
  button.hidden = false;
  button.onclick = () => {
    sound.pop();
    if (navigator.share) {
      navigator.share({ title: 'Paws at home', text: 'Come play with my pets!', url }).catch(() => {});
    } else {
      copyLink(url, label);
    }
  };
}

export async function setup() {
  const button = byId('shr');
  button.innerHTML = svgIcon(SHARE_ICON) + '<span>Share</span>';
  const isInsideClaude = Boolean(window.claude?.use);
  const isConnected = await connectClaudeShare(button);
  if (!isConnected && !isInsideClaude) connectWebShare(button);
}
