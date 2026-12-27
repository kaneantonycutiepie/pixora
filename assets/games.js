'use strict';

(() => {
  const byId = (id) => document.getElementById(id);
  const makeCell = (index, label, className = 'game-cell') => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.dataset.index = String(index);
    button.setAttribute('aria-label', label);
    return button;
  };

  // Pixel Battle: a local two-player majority game.
  const pixelBoard = byId('pixelBattleBoard');
  const pixelStatus = byId('pixelBattleStatus');
  const pixelP1Score = byId('pixelP1Score');
  const pixelP2Score = byId('pixelP2Score');
  let pixelTurn = 1;
  let pixelCounts = [0, 0];
  let pixelFinished = false;

  function resetPixelBattle() {
    pixelTurn = 1;
    pixelCounts = [0, 0];
    pixelFinished = false;
    pixelBoard.replaceChildren();
    for (let i = 0; i < 25; i += 1) {
      const cell = makeCell(i, 'Empty square ' + (i + 1));
      cell.addEventListener('click', () => {
        if (pixelFinished || cell.disabled) return;
        const player = pixelTurn;
        cell.disabled = true;
        cell.classList.add(player === 1 ? 'player-one' : 'player-two');
        cell.textContent = String(player);
        cell.setAttribute('aria-label', 'Square ' + (i + 1) + ', claimed by Player ' + player);
        pixelCounts[player - 1] += 1;
        pixelP1Score.textContent = String(pixelCounts[0]);
        pixelP2Score.textContent = String(pixelCounts[1]);
        if (pixelCounts[player - 1] >= 13) {
          pixelFinished = true;
          pixelStatus.textContent = 'Player ' + player + ' wins the Pixel Battle!';
          return;
        }
        pixelTurn = player === 1 ? 2 : 1;
        pixelStatus.textContent = 'Player ' + pixelTurn + ', choose an empty square.';
      });
      pixelBoard.appendChild(cell);
    }
    pixelP1Score.textContent = '0';
    pixelP2Score.textContent = '0';
    pixelStatus.textContent = 'Player 1 starts. Choose any empty square.';
  }
  byId('pixelBattleReset').addEventListener('click', resetPixelBattle);
  resetPixelBattle();

  // Hidden Treasure: three randomly placed stars and eight attempts.
  const treasureBoard = byId('treasureBoard');
  const treasureTries = byId('treasureTries');
  const treasureFound = byId('treasureFound');
  const treasureStatus = byId('treasureStatus');
  let treasureLocations = new Set();
  let treasureAttemptsLeft = 8;
  let treasureFoundCount = 0;
  let treasureOver = false;

  function resetTreasure() {
    treasureLocations = new Set();
    while (treasureLocations.size < 3) treasureLocations.add(Math.floor(Math.random() * 25));
    treasureAttemptsLeft = 8;
    treasureFoundCount = 0;
    treasureOver = false;
    treasureBoard.replaceChildren();
    for (let i = 0; i < 25; i += 1) {
      const cell = makeCell(i, 'Search tile ' + (i + 1));
      cell.addEventListener('click', () => {
        if (treasureOver || cell.disabled) return;
        cell.disabled = true;
        treasureAttemptsLeft -= 1;
        if (treasureLocations.has(i)) {
          treasureFoundCount += 1;
          cell.textContent = '★';
          cell.classList.add('treasure-found');
          cell.setAttribute('aria-label', 'Tile ' + (i + 1) + ', treasure found');
        } else {
          let nearby = 0;
          const row = Math.floor(i / 5);
          const col = i % 5;
          treasureLocations.forEach((spot) => {
            const spotRow = Math.floor(spot / 5);
            const spotCol = spot % 5;
            if (Math.abs(row - spotRow) <= 1 && Math.abs(col - spotCol) <= 1) nearby += 1;
          });
          cell.textContent = '·';
          cell.classList.add('treasure-empty');
          cell.setAttribute('aria-label', 'Tile ' + (i + 1) + ', no treasure');
          treasureStatus.textContent = nearby + ' treasure(s) are in the surrounding area. Keep searching.';
        }
        treasureTries.textContent = String(treasureAttemptsLeft);
        treasureFound.textContent = treasureFoundCount + ' / 3';
        if (treasureFoundCount === 3) {
          treasureOver = true;
          treasureStatus.textContent = 'You found all 3 treasures. Brilliant hunt!';
        } else if (treasureAttemptsLeft === 0) {
          treasureOver = true;
          treasureStatus.textContent = 'The hunt is over. Start a new hunt to try again.';
        } else if (treasureLocations.has(i)) {
          treasureStatus.textContent = 'Treasure found! ' + (3 - treasureFoundCount) + ' more to go.';
        }
      });
      treasureBoard.appendChild(cell);
    }
    treasureTries.textContent = '8';
    treasureFound.textContent = '0 / 3';
    treasureStatus.textContent = 'Three stars are hidden. Pick a tile to begin.';
  }
  byId('treasureReset').addEventListener('click', resetTreasure);
  resetTreasure();

  // Daily puzzle: puzzle selection changes by UTC calendar day.
  const puzzles = [
    { prompt: 'I have keys but no locks. I have space but no rooms. What am I?', choices: ['A keyboard', 'A map', 'A clock'], answer: 0, explanation: 'A keyboard has keys and a space bar.' },
    { prompt: 'What number comes next: 2, 4, 8, 16, …?', choices: ['18', '24', '32'], answer: 2, explanation: 'Each number doubles, so 16 × 2 = 32.' },
    { prompt: 'Which colour of light is made by mixing red and blue?', choices: ['Magenta', 'Yellow', 'Green'], answer: 0, explanation: 'Red and blue light combine to make magenta.' },
    { prompt: 'How many sides do three squares have altogether?', choices: ['12', '18', '24'], answer: 0, explanation: 'Three squares have 3 × 4 = 12 sides.' },
    { prompt: 'Which is the odd one out: pixel, voxel, triangle?', choices: ['Pixel', 'Voxel', 'Triangle'], answer: 2, explanation: 'Pixel and voxel are digital picture elements; a triangle is a shape.' },
    { prompt: 'If you turn a 3 × 3 grid 90 degrees, how many squares does it still have?', choices: ['6', '9', '12'], answer: 1, explanation: 'Rotating the grid does not change its 9 small squares.' },
    { prompt: 'What has a face and two hands but no arms or legs?', choices: ['A clock', 'A robot', 'A statue'], answer: 0, explanation: 'A clock face has two hands.' }
  ];
  const utcDate = new Date();
  const dayKey = Math.floor(Date.UTC(utcDate.getUTCFullYear(), utcDate.getUTCMonth(), utcDate.getUTCDate()) / 86400000);
  const dailyPuzzle = puzzles[((dayKey % puzzles.length) + puzzles.length) % puzzles.length];
  const dailyPrompt = byId('dailyPuzzlePrompt');
  const dailyDate = byId('dailyPuzzleDate');
  const dailyStatus = byId('dailyPuzzleStatus');
  const dailyOptions = Array.from(document.querySelectorAll('[data-puzzle-choice]'));
  dailyPrompt.textContent = dailyPuzzle.prompt;
  dailyDate.textContent = 'DAILY PUZZLE · ' + utcDate.toISOString().slice(0, 10) + ' UTC';
  dailyOptions.forEach((button, index) => {
    button.textContent = dailyPuzzle.choices[index];
    button.addEventListener('click', () => {
      if (button.disabled) return;
      if (index === dailyPuzzle.answer) {
        button.classList.add('correct');
        dailyOptions.forEach((option) => { option.disabled = true; });
        dailyStatus.textContent = 'Correct! ' + dailyPuzzle.explanation;
      } else {
        dailyStatus.textContent = 'Not quite. Try another answer.';
      }
    });
  });

  // Territory Wars: expand only into empty squares next to your own territory.
  const territoryBoard = byId('territoryBoard');
  const territoryP1Score = byId('territoryP1Score');
  const territoryP2Score = byId('territoryP2Score');
  const territoryStatus = byId('territoryStatus');
  const territorySize = 6;
  let territoryOwners = [];
  let territoryTurn = 1;
  let territoryFinished = false;
  let territoryButtons = [];

  function territoryNeighbours(index) {
    const row = Math.floor(index / territorySize);
    const col = index % territorySize;
    const neighbours = [];
    if (row > 0) neighbours.push(index - territorySize);
    if (row < territorySize - 1) neighbours.push(index + territorySize);
    if (col > 0) neighbours.push(index - 1);
    if (col < territorySize - 1) neighbours.push(index + 1);
    return neighbours;
  }
  function territoryHasMove(player) {
    return territoryOwners.some((owner, index) => owner === player && territoryNeighbours(index).some((next) => territoryOwners[next] === 0));
  }
  function updateTerritoryScore() {
    const p1 = territoryOwners.filter((owner) => owner === 1).length;
    const p2 = territoryOwners.filter((owner) => owner === 2).length;
    territoryP1Score.textContent = String(p1);
    territoryP2Score.textContent = String(p2);
    return { p1, p2 };
  }
  function finishTerritory() {
    territoryFinished = true;
    const score = updateTerritoryScore();
    if (score.p1 === score.p2) territoryStatus.textContent = 'It is a draw! Both players own ' + score.p1 + ' squares.';
    else territoryStatus.textContent = 'Player ' + (score.p1 > score.p2 ? '1' : '2') + ' wins Territory Wars!';
  }
  function resetTerritory() {
    territoryOwners = Array(territorySize * territorySize).fill(0);
    territoryOwners[0] = 1;
    territoryOwners[territoryOwners.length - 1] = 2;
    territoryTurn = 1;
    territoryFinished = false;
    territoryButtons = [];
    territoryBoard.replaceChildren();
    for (let i = 0; i < territoryOwners.length; i += 1) {
      const owner = territoryOwners[i];
      const cell = makeCell(i, owner ? 'Player ' + owner + ' starting territory' : 'Unclaimed territory ' + (i + 1));
      if (owner) {
        cell.disabled = true;
        cell.textContent = String(owner);
        cell.classList.add(owner === 1 ? 'player-one' : 'player-two');
      }
      cell.addEventListener('click', () => {
        if (territoryFinished || cell.disabled) return;
        const valid = territoryNeighbours(i).some((next) => territoryOwners[next] === territoryTurn);
        if (!valid) {
          territoryStatus.textContent = 'Choose an empty square next to Player ' + territoryTurn + ' territory.';
          return;
        }
        const ownerNow = territoryTurn;
        territoryOwners[i] = ownerNow;
        cell.disabled = true;
        cell.textContent = String(ownerNow);
        cell.classList.add(ownerNow === 1 ? 'player-one' : 'player-two');
        cell.setAttribute('aria-label', 'Territory square ' + (i + 1) + ', owned by Player ' + ownerNow);
        const score = updateTerritoryScore();
        if (territoryOwners.every((owner) => owner !== 0)) {
          finishTerritory();
          return;
        }
        const nextPlayer = ownerNow === 1 ? 2 : 1;
        if (territoryHasMove(nextPlayer)) {
          territoryTurn = nextPlayer;
          territoryStatus.textContent = 'Player ' + territoryTurn + ', claim an empty square beside your territory.';
        } else if (territoryHasMove(ownerNow)) {
          territoryTurn = ownerNow;
          territoryStatus.textContent = 'Player ' + nextPlayer + ' has no legal move. Player ' + ownerNow + ' goes again.';
        } else {
          finishTerritory();
        }
      });
      territoryButtons.push(cell);
      territoryBoard.appendChild(cell);
    }
    updateTerritoryScore();
    territoryStatus.textContent = 'Player 1 starts in the top-left. Claim a square next to your territory.';
  }
  byId('territoryReset').addEventListener('click', resetTerritory);
  resetTerritory();

  // Memory Match: eight pairs, with safe delayed card hiding.
  const memoryBoard = byId('memoryBoard');
  const memoryStatus = byId('memoryStatus');
  const memoryDeck = ['🍋', '🍋', '🚀', '🚀', '🎮', '🎮', '🌙', '🌙', '⭐', '⭐', '🍀', '🍀', '🔥', '🔥', '💎', '💎'];
  let memoryValues = [];
  let memoryOpen = [];
  let memoryMatched = new Set();
  let memoryTries = 0;
  let memoryBusy = false;
  let memoryTimer = null;
  let memoryPairsLeft = 8;

  function resetMemory() {
    if (memoryTimer !== null) window.clearTimeout(memoryTimer);
    memoryTimer = null;
    memoryValues = memoryDeck.slice();
    for (let i = memoryValues.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [memoryValues[i], memoryValues[j]] = [memoryValues[j], memoryValues[i]];
    }
    memoryOpen = [];
    memoryMatched = new Set();
    memoryTries = 0;
    memoryBusy = false;
    memoryPairsLeft = 8;
    memoryBoard.replaceChildren();
    memoryValues.forEach((value, index) => {
      const card = makeCell(index, 'Hidden memory card ' + (index + 1), 'memory-card');
      card.textContent = '?';
      card.addEventListener('click', () => {
        if (memoryBusy || memoryMatched.has(index) || memoryOpen.includes(index)) return;
        memoryOpen.push(index);
        card.textContent = value;
        card.classList.add('revealed');
        card.setAttribute('aria-label', 'Memory card ' + (index + 1) + ': ' + value);
        if (memoryOpen.length !== 2) return;
        memoryTries += 1;
        memoryBusy = true;
        if (memoryValues[memoryOpen[0]] === memoryValues[memoryOpen[1]]) {
          memoryTimer = window.setTimeout(() => {
            memoryOpen.forEach((openedIndex) => {
              memoryMatched.add(openedIndex);
              const matchedCard = memoryBoard.querySelector('[data-index="' + openedIndex + '"]');
              if (matchedCard) {
                matchedCard.classList.add('matched');
                matchedCard.disabled = true;
                matchedCard.setAttribute('aria-label', 'Matched memory card: ' + memoryValues[openedIndex]);
              }
            });
            memoryPairsLeft -= 1;
            memoryOpen = [];
            memoryBusy = false;
            memoryStatus.textContent = memoryPairsLeft === 0 ? 'Perfect! You found every pair in ' + memoryTries + ' turns.' : memoryPairsLeft + ' pairs left · ' + memoryTries + ' turns.';
            memoryTimer = null;
          }, 250);
        } else {
          memoryTimer = window.setTimeout(() => {
            memoryOpen.forEach((openedIndex) => {
              const hiddenCard = memoryBoard.querySelector('[data-index="' + openedIndex + '"]');
              if (hiddenCard) {
                hiddenCard.textContent = '?';
                hiddenCard.classList.remove('revealed');
                hiddenCard.setAttribute('aria-label', 'Hidden memory card ' + (openedIndex + 1));
              }
            });
            memoryOpen = [];
            memoryBusy = false;
            memoryStatus.textContent = 'No match. Try again · ' + memoryTries + ' turns.';
            memoryTimer = null;
          }, 700);
        }
      });
      memoryBoard.appendChild(card);
    });
    memoryStatus.textContent = 'Find all 8 matching pairs.';
  }
  byId('memoryReset').addEventListener('click', resetMemory);
  resetMemory();

  // Reaction Rush: a false start cancels the round; no early scoring.
  const reactionButton = byId('reactionButton');
  const reactionStatus = byId('reactionStatus');
  const reactionDisplay = byId('reactionLight');
  let reactionMode = 'idle';
  let reactionTimer = null;
  let reactionStartedAt = 0;

  function resetReaction() {
    if (reactionTimer !== null) window.clearTimeout(reactionTimer);
    reactionTimer = null;
    reactionMode = 'idle';
    reactionStartedAt = 0;
    reactionDisplay.parentElement.classList.remove('is-ready');
    reactionButton.textContent = 'Start reaction test';
    reactionStatus.textContent = 'Wait for the light to turn green, then tap as fast as you can.';
  }
  reactionButton.addEventListener('click', () => {
    if (reactionMode === 'idle' || reactionMode === 'done') {
      if (reactionTimer !== null) window.clearTimeout(reactionTimer);
      reactionMode = 'waiting';
      reactionDisplay.parentElement.classList.remove('is-ready');
      reactionButton.textContent = 'Wait for green…';
      reactionStatus.textContent = 'Hold on. Do not tap until the light turns green.';
      reactionTimer = window.setTimeout(() => {
        reactionMode = 'ready';
        reactionStartedAt = performance.now();
        reactionDisplay.parentElement.classList.add('is-ready');
        reactionButton.textContent = 'TAP NOW!';
        reactionStatus.textContent = 'Now!';
        reactionTimer = null;
      }, 1100 + Math.floor(Math.random() * 1500));
      return;
    }
    if (reactionMode === 'waiting') {
      if (reactionTimer !== null) window.clearTimeout(reactionTimer);
      reactionTimer = null;
      reactionMode = 'idle';
      reactionButton.textContent = 'Try again';
      reactionStatus.textContent = 'Too soon! Wait for green next time.';
      return;
    }
    if (reactionMode === 'ready') {
      const reactionMs = Math.max(0, Math.round(performance.now() - reactionStartedAt));
      reactionMode = 'done';
      reactionDisplay.parentElement.classList.remove('is-ready');
      reactionButton.textContent = 'Play again';
      reactionStatus.textContent = 'Your reaction time: ' + reactionMs + ' ms. Nice!';
    }
  });
})();
