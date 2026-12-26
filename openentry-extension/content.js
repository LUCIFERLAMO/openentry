function getRepoFromPath() {
  const parts = window.location.pathname.split('/').filter(Boolean);
  if (parts.length >= 2 && !['topics','explore','marketplace','notifications',
      'login','signup','settings','pulls','issues','codespaces'].includes(parts[0])) {
    return { owner: parts[0], repo: parts[1] };
  }
  return null;
}

// ── Build the bubble DOM ─────────────────────────────────────
function createBubble() {
  if (document.getElementById('openentry-bubble')) return;

  const bubble = document.createElement('div');
  bubble.id = 'openentry-bubble';

  const label = document.createElement('span');
  label.className = 'oe-label';
  label.id = 'openentry-label';
  label.textContent = 'OE';

  const input = document.createElement('input');
  input.className = 'oe-input';
  input.id = 'openentry-input';
  input.type = 'text';
  input.placeholder = 'Paste GitHub repo URL…';

  const btn = document.createElement('button');
  btn.className = 'oe-scan-btn';
  btn.id = 'openentry-scan-btn';
  btn.textContent = 'Scan';

  bubble.appendChild(label);
  bubble.appendChild(input);
  bubble.appendChild(btn);
  document.body.appendChild(bubble);

  // ── Expand on mouse-enter ──
  bubble.addEventListener('mouseenter', () => {
    if (bubble.classList.contains('loading') ||
        bubble.classList.contains('done')    ||
        bubble.classList.contains('error'))  return;
    bubble.classList.add('expanded');
    // Pre-fill with current page URL
    const r = getRepoFromPath();
    if (r && !input.value) {
      input.value = `https://github.com/${r.owner}/${r.repo}`;
    }
    setTimeout(() => input.focus(), 50);
  });

  // ── Collapse on mouse-leave (unless input focused) ──
  bubble.addEventListener('mouseleave', () => {
    if (document.activeElement !== input) {
      bubble.classList.remove('expanded');
    }
  });
  input.addEventListener('blur', () => {
    setTimeout(() => {
      if (!bubble.matches(':hover')) bubble.classList.remove('expanded');
    }, 150);
  });

  // ── Scan triggers ──
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    triggerScan(bubble, input);
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') triggerScan(bubble, input);
  });
}

// ── Trigger the full scan pipeline ──────────────────────────
async function triggerScan(bubble, input) {
  const url = input.value.trim();
  if (!url || bubble.classList.contains('loading')) return;
  bubble.title = '';
  setLoading(bubble);
  try {
    const result = await chrome.runtime.sendMessage({ type: 'ROADMAP', url });
    if (!result?.ok) throw new Error(result?.error || 'No response from extension');
    setDone(bubble);
  } catch (err) {
    console.error('[OpenEntry]', err);
    setError(bubble, err.message || 'Unknown error');
  }
}

// ── State helpers ────────────────────────────────────────────
function setLoading(bubble) {
  bubble.classList.remove('expanded', 'done', 'error');
  bubble.classList.add('loading');
  bubble.querySelector('.oe-label').textContent = 'Scanning…';
}

function setDone(bubble) {
  bubble.classList.remove('loading', 'error', 'expanded');
  bubble.classList.add('done');
  bubble.querySelector('.oe-label').textContent = 'Saving';
  setTimeout(() => {
    bubble.classList.remove('done');
    bubble.querySelector('.oe-label').textContent = 'OE';
  }, 2500);
}

function setError(bubble, msg) {
  bubble.classList.remove('loading', 'done', 'expanded');
  bubble.classList.add('error');
  bubble.querySelector('.oe-label').textContent = 'Error';
  bubble.title = msg;
  setTimeout(() => {
    bubble.classList.remove('error');
    bubble.querySelector('.oe-label').textContent = 'OE';
    bubble.querySelector('.oe-input').value = '';
  }, 3000);
}

function init() {
  if (getRepoFromPath()) createBubble();
}

// Also re-check on GitHub's SPA navigation
let lastPath = location.pathname;
const observer = new MutationObserver(() => {
  if (location.pathname !== lastPath) {
    lastPath = location.pathname;
    const existing = document.getElementById('openentry-bubble');
    if (existing) existing.remove();
    init();
  }
});
observer.observe(document.body, { childList: true, subtree: true });

init();
