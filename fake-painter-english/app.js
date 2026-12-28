'use strict';

let cards = [];
const cardsReady = (location.protocol === 'file:'
  ? Promise.resolve(window.FAKE_PAINTER_CARDS)
  : fetch('data/cards.json').then(response => {
      if (!response.ok) throw new Error(`Unable to load the card deck (HTTP ${response.status}).`);
      return response.json();
    }))
  .then(data => {
    if (!Array.isArray(data) || data.length === 0) throw new Error('The card deck is empty or invalid.');
    cards = data;
    return cards;
  })
  .catch(error => {
    console.error('Card deck loading failed:', error);
    const errorNotice = document.querySelector('#app-error');
    if (errorNotice) errorNotice.classList.remove('hidden');
    return [];
  });

document.head.insertAdjacentHTML('beforeend', '<link rel="stylesheet" href="fullscreen.css"><link rel="stylesheet" href="discard.css">');

const $ = selector => document.querySelector(selector);
const state = {
  card: null,
  seconds: 90,
  selectedTime: 90,
  running: false,
  timeLocked: false,
  criterion: 0,
  score: 0,
  interval: null,
  endTime: null,
  pauseRemainingTime: 90,
  ended: false
};
const discardedCardIds = new Set();

function show(screenName) {
  document.querySelectorAll('.screen').forEach(screen => screen.classList.remove('active'));
  const target = $(`#screen-${screenName}`);
  if (target) target.classList.add('active');
  $('#phase-label').textContent = ({
    home: 'Ready to Play',
    rules: 'How to Play',
    prepare: 'Get Ready',
    draw: 'Describe & Draw',
    score: 'Reveal Criteria',
    result: 'Round Results'
  })[screenName] || '';
}

function stopTimer() {
  if (state.interval !== null) {
    clearInterval(state.interval);
    state.interval = null;
  }
}

function closeFullscreen() {
  $('#fullscreen-viewer')?.closeViewer?.();
}

function goHome() {
  stopTimer();
  state.running = false;
  state.endTime = null;
  closeFullscreen();
  show('home');
}

async function pickCard() {
  try {
    await cardsReady;
    if (cards.length === 0) throw new Error('The card deck is unavailable.');
    const availableCards = cards.filter(card => !discardedCardIds.has(card.id));
    if (availableCards.length === 0) {
      showExhaustedDeck();
      return false;
    }

    stopTimer();
    state.card = availableCards[Math.floor(Math.random() * availableCards.length)];
    state.selectedTime = Number(state.card.timer) || 90;
    state.seconds = state.selectedTime;
    state.pauseRemainingTime = state.selectedTime;
    state.criterion = 0;
    state.score = 0;
    state.running = false;
    state.timeLocked = false;
    state.endTime = null;
    state.ended = false;

    $('#card-image').src = state.card.image;
    $('#score-image').src = state.card.image;
    $('#to-score').classList.add('hidden');
    $('#timer-toggle').textContent = 'Start';
    $('#art-cover').classList.remove('hidden');
    $('#app-error').classList.add('hidden');
    renderTimer();
    renderTimeSettings();
    hideDiscardNotice();
    closeFullscreen();
    show('draw');
    return true;
  } catch (error) {
    console.error('Unable to draw a card:', error);
    return false;
  }
}

function showExhaustedDeck() {
  stopTimer();
  state.card = null;
  $('#discard-notice').classList.remove('hidden');
  $('#art-cover').classList.remove('hidden');
  $('#to-score').classList.add('hidden');
  $('#timer-toggle').disabled = true;
  $('#discard-card').disabled = true;
  show('draw');
}

function hideDiscardNotice() {
  $('#discard-notice')?.classList.add('hidden');
  $('#timer-toggle').disabled = false;
  $('#discard-card').disabled = false;
}

function discardCurrentCard() {
  if (!state.card) return;
  discardedCardIds.add(state.card.id);
  stopTimer();
  state.running = false;
  state.endTime = null;
  closeFullscreen();
  pickCard();
}

function resetDiscardedCards() {
  discardedCardIds.clear();
  pickCard();
}

function renderTimer() {
  const minutes = String(Math.floor(state.seconds / 60)).padStart(2, '0');
  const seconds = String(state.seconds % 60).padStart(2, '0');
  $('#timer').textContent = `${minutes}:${seconds}`;
  $('#timer').classList.toggle('danger', state.seconds <= 10);
}

function renderTimeSettings() {
  const locked = state.timeLocked || state.running || state.ended;
  $('#time-settings').classList.toggle('locked', locked);
  document.querySelectorAll('.time-preset[data-time]').forEach(button => {
    button.classList.toggle('selected', Number(button.dataset.time) === state.selectedTime);
  });
  $('#custom-minutes').value = Math.floor(state.selectedTime / 60);
  $('#custom-seconds').value = state.selectedTime % 60;
}

function setTime(totalSeconds) {
  if (state.timeLocked || state.running || state.ended) return;
  const safeSeconds = Math.max(1, Math.min(5999, Math.round(totalSeconds)));
  state.selectedTime = safeSeconds;
  state.seconds = safeSeconds;
  state.pauseRemainingTime = safeSeconds;
  renderTimer();
  renderTimeSettings();
}

function applyCustomTime() {
  const minutes = Math.max(0, Math.min(99, Number($('#custom-minutes').value) || 0));
  const seconds = Math.max(0, Math.min(59, Number($('#custom-seconds').value) || 0));
  setTime(minutes * 60 + seconds);
}

function finishTimer() {
  if (state.ended) return;
  state.ended = true;
  state.seconds = 0;
  state.pauseRemainingTime = 0;
  state.running = false;
  stopTimer();
  closeFullscreen();
  renderTimer();
  $('#timer-toggle').textContent = 'Time’s Up';
  $('#art-cover').classList.remove('hidden');
  $('#fullscreen-viewer')?.updateAvailability?.();
  $('#to-score').classList.remove('hidden');
  playEndSignal();
}

function refreshTimer() {
  if (!state.running || state.endTime === null) return;
  const remainingMilliseconds = state.endTime - Date.now();
  if (remainingMilliseconds <= 0) {
    finishTimer();
    return;
  }
  state.seconds = Math.max(0, Math.ceil(remainingMilliseconds / 1000));
  state.pauseRemainingTime = state.seconds;
  renderTimer();
}

function toggleTimer() {
  if (state.ended || !state.card) return;

  if (state.running) {
    refreshTimer();
    if (state.ended) return;
    state.pauseRemainingTime = state.seconds;
    state.running = false;
    state.endTime = null;
    stopTimer();
    $('#timer-toggle').textContent = 'Resume';
    return;
  }

  if (state.pauseRemainingTime <= 0) return;
  state.timeLocked = true;
  state.endTime = Date.now() + state.pauseRemainingTime * 1000;
  state.running = true;
  $('#timer-toggle').textContent = 'Pause';
  renderTimeSettings();
  $('#art-cover').classList.add('hidden');
  $('#fullscreen-viewer')?.updateAvailability?.();
  refreshTimer();
  if (state.running) state.interval = setInterval(refreshTimer, 100);
}

function playEndSignal() {
  try {
    const audioContext = new AudioContext();
    const startAt = audioContext.currentTime;
    for (let index = 0; index < 3; index += 1) {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      const noteStart = startAt + index * 0.28;
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(index === 1 ? 660 : 520, noteStart);
      gain.gain.setValueAtTime(0.22, noteStart);
      gain.gain.exponentialRampToValueAtTime(0.001, noteStart + 0.18);
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start(noteStart);
      oscillator.stop(noteStart + 0.19);
    }
    window.setTimeout(() => audioContext.close(), 1200);
  } catch (error) {
    // Audio is optional; the visual timer state still signals the end of the round.
  }
}

function resetTimer() {
  if (!state.card) return;
  stopTimer();
  closeFullscreen();
  state.seconds = state.selectedTime;
  state.pauseRemainingTime = state.selectedTime;
  state.running = false;
  state.timeLocked = false;
  state.endTime = null;
  state.ended = false;
  $('#timer-toggle').textContent = 'Start';
  $('#art-cover').classList.remove('hidden');
  $('#to-score').classList.add('hidden');
  $('#fullscreen-viewer')?.updateAvailability?.();
  renderTimer();
  renderTimeSettings();
}

function setupDiscardControls() {
  const actions = document.querySelector('.draw-layout .actions');
  if (!actions || $('#discard-card')) return;

  const button = document.createElement('button');
  button.className = 'button ghost full';
  button.id = 'discard-card';
  button.dataset.action = 'discard-card';
  button.textContent = 'Skip This Card';
  actions.parentElement.insertBefore(button, actions.nextSibling);

  const notice = document.createElement('div');
  notice.id = 'discard-notice';
  notice.className = 'discard-notice hidden';
  notice.innerHTML = '<strong>You’ve used every card in this deck.</strong><button class="button ghost" data-action="reset-discarded">Shuffle the Deck Again</button>';
  actions.parentElement.insertBefore(notice, button.nextSibling);
}

function setupFullscreen() {
  const artCard = $('.art-card');
  if (!artCard || $('#fullscreen-viewer')) return;

  const openButton = document.createElement('button');
  openButton.className = 'fullscreen-open hidden';
  openButton.dataset.action = 'fullscreen-open';
  openButton.textContent = 'View Fullscreen';
  openButton.setAttribute('aria-label', 'View the picture fullscreen');
  artCard.append(openButton);

  const viewer = document.createElement('div');
  viewer.id = 'fullscreen-viewer';
  viewer.className = 'fullscreen-viewer hidden';
  viewer.setAttribute('role', 'dialog');
  viewer.setAttribute('aria-modal', 'true');
  viewer.setAttribute('aria-label', 'Fullscreen picture viewer');
  viewer.innerHTML = '<div class="fullscreen-actions"><button class="fullscreen-orient" data-action="fullscreen-orient">Landscape View</button><button id="fullscreen-close" class="fullscreen-close" data-action="fullscreen-close" aria-label="Close fullscreen">×</button></div><img id="fullscreen-image" alt="Enlarged picture card">';
  document.body.append(viewer);

  const image = $('#fullscreen-image');
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;
  let pinchGesture = null;
  let panGesture = null;

  function render() {
    if (scale === 1) {
      offsetX = 0;
      offsetY = 0;
    }
    image.style.transform = `translate3d(${offsetX}px, ${offsetY}px, 0) scale(${scale})`;
  }

  function distance(first, second) {
    return Math.hypot(first.clientX - second.clientX, first.clientY - second.clientY);
  }

  function midpoint(first, second) {
    return {
      x: (first.clientX + second.clientX) / 2,
      y: (first.clientY + second.clientY) / 2
    };
  }

  function updateAvailability() {
    const canOpen = Boolean(state.card && state.running && $('#art-cover').classList.contains('hidden'));
    openButton.classList.toggle('hidden', !canOpen);
    openButton.disabled = !canOpen;
  }

  function openViewer() {
    if (openButton.disabled) return;
    image.src = $('#card-image').src;
    scale = 1;
    offsetX = 0;
    offsetY = 0;
    render();
    viewer.classList.remove('hidden');
    $('#fullscreen-close')?.focus?.();
  }

  async function orientViewer() {
    try {
      if (screen.orientation?.lock) {
        await screen.orientation.lock('landscape');
        return;
      }
      throw new Error('Orientation lock is not supported.');
    } catch (error) {
      alert('Please rotate your device to landscape view.');
    }
  }

  function closeViewer() {
    viewer.classList.add('hidden');
    pinchGesture = null;
    panGesture = null;
    try {
      screen.orientation?.unlock?.();
    } catch (error) {
      // Orientation unlock is optional.
    }
  }

  viewer.openViewer = openViewer;
  viewer.closeViewer = closeViewer;
  viewer.orientViewer = orientViewer;
  viewer.updateAvailability = updateAvailability;
  viewer.addEventListener('wheel', event => {
    event.preventDefault();
    scale = Math.min(5, Math.max(1, scale + (event.deltaY < 0 ? 0.25 : -0.25)));
    render();
  }, { passive: false });
  viewer.addEventListener('touchstart', event => {
    if (event.touches.length === 2) {
      const center = midpoint(event.touches[0], event.touches[1]);
      pinchGesture = {
        distance: distance(event.touches[0], event.touches[1]),
        scale,
        x: offsetX,
        y: offsetY,
        centerX: center.x,
        centerY: center.y
      };
      panGesture = null;
    } else if (event.touches.length === 1 && scale > 1) {
      panGesture = {
        x: event.touches[0].clientX - offsetX,
        y: event.touches[0].clientY - offsetY
      };
    }
  }, { passive: false });
  viewer.addEventListener('touchmove', event => {
    if (event.touches.length === 2 && pinchGesture) {
      event.preventDefault();
      const center = midpoint(event.touches[0], event.touches[1]);
      scale = Math.min(5, Math.max(1, pinchGesture.scale * distance(event.touches[0], event.touches[1]) / pinchGesture.distance));
      offsetX = pinchGesture.x + center.x - pinchGesture.centerX;
      offsetY = pinchGesture.y + center.y - pinchGesture.centerY;
      render();
    } else if (event.touches.length === 1 && panGesture) {
      event.preventDefault();
      offsetX = event.touches[0].clientX - panGesture.x;
      offsetY = event.touches[0].clientY - panGesture.y;
      render();
    }
  }, { passive: false });
  viewer.addEventListener('touchend', event => {
    if (event.touches.length < 2) pinchGesture = null;
    if (event.touches.length === 0) panGesture = null;
    render();
  });
  viewer.addEventListener('touchcancel', () => {
    pinchGesture = null;
    panGesture = null;
    render();
  });
  updateAvailability();
}

function startScoring() {
  stopTimer();
  state.running = false;
  state.criterion = 0;
  state.score = 0;
  closeFullscreen();
  $('#score-number').textContent = '0';
  renderCriterion();
  show('score');
}

function renderCriterion() {
  $('#criterion-count').textContent = `Criterion ${state.criterion + 1} of 10`;
  $('#criterion-text').textContent = state.card.criteria[state.criterion];
  $('#score-number').textContent = String(state.score);
}

function answerCriterion(hit) {
  if (!state.card || state.criterion >= 10) return;
  if (hit) state.score += 1;
  state.criterion += 1;

  if (state.criterion >= 10) {
    $('#final-score').textContent = String(state.score);
    $('#result-copy').textContent = state.score >= 7
      ? 'A masterpiece! The Art Director has a sharp eye.'
      : state.score >= 4
        ? 'A solid effort. Ready to take on the next picture?'
        : 'The details were tricky this time. Give it another go!';
    show('result');
    return;
  }
  renderCriterion();
}

function handleAction(action, button) {
  if (action === 'time-preset') setTime(Number(button.dataset.time));
  if (action === 'custom-time') {
    $('.custom-time').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    $('#custom-minutes').focus();
  }
  if (action === 'apply-custom') applyCustomTime();
  if (action === 'discard-card') discardCurrentCard();
  if (action === 'reset-discarded') resetDiscardedCards();
  if (action === 'fullscreen-open') $('#fullscreen-viewer')?.openViewer?.();
  if (action === 'fullscreen-close') closeFullscreen();
  if (action === 'fullscreen-orient') $('#fullscreen-viewer')?.orientViewer?.();
  if (action === 'start' || action === 'again') show('prepare');
  if (action === 'home') goHome();
  if (action === 'rules') show('rules');
  if (action === 'reveal-card') pickCard();
  if (action === 'toggle-timer') toggleTimer();
  if (action === 'reset-timer') resetTimer();
  if (action === 'score') startScoring();
  if (action === 'hit') answerCriterion(true);
  if (action === 'miss') answerCriterion(false);
}

setupDiscardControls();
setupFullscreen();
document.addEventListener('click', event => {
  const button = event.target.closest('[data-action]');
  if (!button || button.disabled) return;
  handleAction(button.dataset.action, button);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !$('#fullscreen-viewer').classList.contains('hidden')) closeFullscreen();
});
