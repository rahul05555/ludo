// Ludo Royale - Main Game Logic
// Built using vanilla JavaScript and Web Audio API

(function() {
  // --- Game Config & Constants ---
  const COLORS = {
    red: '#ff3b30',
    green: '#34c759',
    yellow: '#ffcc00',
    blue: '#007aff'
  };

  const PLAYER_COLORS = ['red', 'green', 'yellow', 'blue'];

  // Grid coordinates (x, y) for the 52 common cells around the board (0 to 51)
  const COMMON_CELL_COORDS = [
    {x: 1, y: 6},  // 0: Red Start (Safe)
    {x: 2, y: 6},  // 1
    {x: 3, y: 6},  // 2
    {x: 4, y: 6},  // 3
    {x: 5, y: 6},  // 4
    {x: 6, y: 5},  // 5
    {x: 6, y: 4},  // 6
    {x: 6, y: 3},  // 7
    {x: 6, y: 2},  // 8: Red Star (Safe)
    {x: 6, y: 1},  // 9
    {x: 6, y: 0},  // 10
    {x: 7, y: 0},  // 11
    {x: 8, y: 0},  // 12
    {x: 8, y: 1},  // 13: Green Start (Safe)
    {x: 8, y: 2},  // 14
    {x: 8, y: 3},  // 15
    {x: 8, y: 4},  // 16
    {x: 8, y: 5},  // 17
    {x: 9, y: 6},  // 18
    {x: 10, y: 6}, // 19
    {x: 11, y: 6}, // 20
    {x: 12, y: 6}, // 21: Green Star (Safe)
    {x: 13, y: 6}, // 22
    {x: 14, y: 6}, // 23
    {x: 14, y: 7}, // 24
    {x: 14, y: 8}, // 25: Yellow Start (Safe)
    {x: 13, y: 8}, // 26
    {x: 12, y: 8}, // 27
    {x: 11, y: 8}, // 28
    {x: 10, y: 8}, // 29
    {x: 9, y: 8},  // 30
    {x: 8, y: 9},  // 31
    {x: 8, y: 10}, // 32
    {x: 8, y: 11}, // 33
    {x: 8, y: 12}, // 34: Yellow Star (Safe)
    {x: 8, y: 13}, // 35
    {x: 8, y: 14}, // 36
    {x: 7, y: 14}, // 37
    {x: 6, y: 14}, // 38
    {x: 6, y: 13}, // 39: Blue Start (Safe)
    {x: 6, y: 12}, // 40
    {x: 6, y: 11}, // 41
    {x: 6, y: 10}, // 42
    {x: 6, y: 9},  // 43
    {x: 5, y: 8},  // 44
    {x: 4, y: 8},  // 45
    {x: 3, y: 8},  // 46
    {x: 2, y: 8},  // 47: Blue Star (Safe)
    {x: 1, y: 8},  // 48
    {x: 0, y: 8},  // 49
    {x: 0, y: 7},  // 50
    {x: 0, y: 6}   // 51
  ];

  const SAFE_GLOBAL_CELLS = [0, 8, 13, 21, 26, 34, 39, 47];

  const START_CELL_INDICES = {
    red: 0,
    green: 13,
    yellow: 26,
    blue: 39
  };

  // 5 Home path cell coordinates for each color (positions 51 to 55)
  const HOME_PATH_COORDS = {
    red: [
      {x: 1, y: 7}, {x: 2, y: 7}, {x: 3, y: 7}, {x: 4, y: 7}, {x: 5, y: 7}
    ],
    green: [
      {x: 7, y: 1}, {x: 7, y: 2}, {x: 7, y: 3}, {x: 7, y: 4}, {x: 7, y: 5}
    ],
    yellow: [
      {x: 13, y: 7}, {x: 12, y: 7}, {x: 11, y: 7}, {x: 10, y: 7}, {x: 9, y: 7}
    ],
    blue: [
      {x: 7, y: 13}, {x: 7, y: 12}, {x: 7, y: 11}, {x: 7, y: 10}, {x: 7, y: 9}
    ]
  };

  // Center Home goal coordinates (position 56)
  const HOME_GOAL_COORDS = {
    red: {x: 6, y: 7},
    green: {x: 7, y: 6},
    yellow: {x: 8, y: 7},
    blue: {x: 7, y: 8}
  };

  // Base coordinates for the 4 tokens of each player (-1 position)
  const BASE_COORDS = {
    red: [
      {x: 1.5, y: 1.5}, {x: 3.5, y: 1.5},
      {x: 1.5, y: 3.5}, {x: 3.5, y: 3.5}
    ],
    green: [
      {x: 10.5, y: 1.5}, {x: 12.5, y: 1.5},
      {x: 10.5, y: 3.5}, {x: 12.5, y: 3.5}
    ],
    yellow: [
      {x: 10.5, y: 10.5}, {x: 12.5, y: 10.5},
      {x: 10.5, y: 12.5}, {x: 12.5, y: 12.5}
    ],
    blue: [
      {x: 1.5, y: 10.5}, {x: 3.5, y: 10.5},
      {x: 1.5, y: 12.5}, {x: 3.5, y: 12.5}
    ]
  };

  // --- Sound Synthesizer (Web Audio API) ---
  let audioCtx = null;

  function initAudio() {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
  }

  function playSound(type) {
    try {
      initAudio();
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }

      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      const now = audioCtx.currentTime;

      if (type === 'roll') {
        // Rolling dice: Noise / clicking sweep
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(120, now);
        osc.frequency.exponentialRampToValueAtTime(350, now + 0.15);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.15);
        osc.start(now);
        osc.stop(now + 0.15);
      } 
      else if (type === 'move') {
        // Token step: short pitch-up beep
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.1);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
      } 
      else if (type === 'capture') {
        // Capture: explosion-style white noise frequency drop
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.linearRampToValueAtTime(50, now + 0.4);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.4);
        osc.start(now);
        osc.stop(now + 0.4);
      } 
      else if (type === 'win') {
        // Win: celebratory arpeggio
        const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
        notes.forEach((freq, idx) => {
          const o = audioCtx.createOscillator();
          const g = audioCtx.createGain();
          o.connect(g);
          g.connect(audioCtx.destination);
          o.type = 'sine';
          o.frequency.setValueAtTime(freq, now + idx * 0.12);
          g.gain.setValueAtTime(0.15, now + idx * 0.12);
          g.gain.linearRampToValueAtTime(0.01, now + idx * 0.12 + 0.2);
          o.start(now + idx * 0.12);
          o.stop(now + idx * 0.12 + 0.2);
        });
      }
    } catch (e) {
      console.warn("Audio playback failed or blocked", e);
    }
  }

  // --- Game State variables ---
  let players = {}; // color -> { type: 'human'|'ai', tokens: [{pos: -1}, ...], isFinished: false }
  let activeColors = []; // List of active player colors in turn order
  let currentTurnIndex = 0;
  let gameState = 'lobby'; // 'lobby', 'waiting_roll', 'waiting_token', 'moving', 'game_over'
  let rolledValue = 0;
  let consecutiveSixes = 0;
  let hasExtraTurn = false;
  let turnTimer = null;
  let timerCountdown = 30;

  // --- UI Elements ---
  const lobbyScreen = document.getElementById('lobby-screen');
  const gameScreen = document.getElementById('game-screen');
  const boardSvg = document.getElementById('ludo-board');
  const tokensLayer = document.getElementById('tokens-layer');
  const activeBanner = document.getElementById('active-player-banner');
  const activeNameEl = document.getElementById('active-player-name');
  const btnRoll = document.getElementById('btn-roll');
  const btnStart = document.getElementById('btn-start-game');
  const btnQuit = document.getElementById('btn-quit');
  const statusMsg = document.getElementById('status-message');
  const matchLog = document.getElementById('match-log');
  const dice3d = document.getElementById('web-dice');
  const timerText = document.getElementById('timer-text');
  const timerProgress = document.getElementById('timer-progress');
  const gameOverModal = document.getElementById('game-over-modal');
  const winnerAnnouncement = document.getElementById('winner-announcement');
  const btnRestart = document.getElementById('btn-restart');

  // --- Initialize Web Ludo ---
  function init() {
    drawBoardSVG();
    
    btnStart.addEventListener('click', startMatch);
    btnRoll.addEventListener('click', triggerRoll);
    btnQuit.addEventListener('click', quitMatch);
    btnRestart.addEventListener('click', restartGame);
    
    // Add click listeners to dice
    dice3d.parentElement.addEventListener('click', triggerRoll);
  }

  // --- SVG Ludo Board Renderer ---
  function drawBoardSVG() {
    let svgContent = '';

    // Define Gradients for a premium look
    svgContent += `
      <defs>
        <radialGradient id="grad-red" cx="30%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#ff7b6f" />
          <stop offset="100%" stop-color="#cc241b" />
        </radialGradient>
        <radialGradient id="grad-green" cx="30%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#5ff382" />
          <stop offset="100%" stop-color="#248f3d" />
        </radialGradient>
        <radialGradient id="grad-yellow" cx="30%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#ffe680" />
          <stop offset="100%" stop-color="#cc9900" />
        </radialGradient>
        <radialGradient id="grad-blue" cx="30%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#6bb3ff" />
          <stop offset="100%" stop-color="#005ecb" />
        </radialGradient>
        <linearGradient id="grad-cell" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#1c1836" />
          <stop offset="100%" stop-color="#0e0b1f" />
        </linearGradient>
        <linearGradient id="grad-border" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#ffffff22" />
          <stop offset="100%" stop-color="#ffffff05" />
        </linearGradient>
      </defs>
    `;

    // 1. Draw outer background
    svgContent += `<rect width="15" height="15" fill="#131024" />`;

    // 2. Draw 4 Home Bases
    // Red Base (Top-Left)
    svgContent += `<rect x="0" y="0" width="6" height="6" fill="url(#grad-red)" rx="0.5" />`;
    svgContent += `<rect x="1" y="1" width="4" height="4" fill="#0c0a17" rx="0.3" />`;
    // Green Base (Top-Right)
    svgContent += `<rect x="9" y="0" width="6" height="6" fill="url(#grad-green)" rx="0.5" />`;
    svgContent += `<rect x="10" y="1" width="4" height="4" fill="#0c0a17" rx="0.3" />`;
    // Yellow Base (Bottom-Right)
    svgContent += `<rect x="9" y="9" width="6" height="6" fill="url(#grad-yellow)" rx="0.5" />`;
    svgContent += `<rect x="10" y="10" width="4" height="4" fill="#0c0a17" rx="0.3" />`;
    // Blue Base (Bottom-Left)
    svgContent += `<rect x="0" y="9" width="6" height="6" fill="url(#grad-blue)" rx="0.5" />`;
    svgContent += `<rect x="1" y="10" width="4" height="4" fill="#0c0a17" rx="0.3" />`;

    // Helper to draw base circles
    const drawBaseCircles = (cx1, cy1, cx2, cy2, colorGrad) => {
      return `
        <circle cx="${cx1}" cy="${cy1}" r="0.6" fill="${colorGrad}" />
        <circle cx="${cx2}" cy="${cy1}" r="0.6" fill="${colorGrad}" />
        <circle cx="${cx1}" cy="${cy2}" r="0.6" fill="${colorGrad}" />
        <circle cx="${cx2}" cy="${cy2}" r="0.6" fill="${colorGrad}" />
      `;
    };
    svgContent += drawBaseCircles(2, 2, 4, 4, 'url(#grad-red)');
    svgContent += drawBaseCircles(11, 11, 13, 13, 'url(#grad-yellow)');
    svgContent += drawBaseCircles(11, 2, 13, 4, 'url(#grad-green)');
    svgContent += drawBaseCircles(2, 11, 4, 13, 'url(#grad-blue)');

    // 3. Draw 52 cells around the board
    COMMON_CELL_COORDS.forEach((cell, idx) => {
      let fill = 'url(#grad-cell)';
      let stroke = '#ffffff0d';
      let strokeWidth = '0.04';

      // Start zones
      if (idx === 0) fill = 'url(#grad-red)';
      else if (idx === 13) fill = 'url(#grad-green)';
      else if (idx === 26) fill = 'url(#grad-yellow)';
      else if (idx === 39) fill = 'url(#grad-blue)';
      // Star cells
      else if (SAFE_GLOBAL_CELLS.includes(idx)) {
        fill = '#2c274d';
      }

      svgContent += `<rect x="${cell.x}" y="${cell.y}" width="1" height="1" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" />`;

      // Draw star icon inside star cells
      if (SAFE_GLOBAL_CELLS.includes(idx)) {
        svgContent += `
          <polygon points="${cell.x + 0.5},${cell.y + 0.2} ${cell.x + 0.58},${cell.y + 0.38} ${cell.x + 0.78},${cell.y + 0.38} ${cell.x + 0.62},${cell.y + 0.5} ${cell.x + 0.68},${cell.y + 0.7} ${cell.x + 0.5},${cell.y + 0.58} ${cell.x + 0.32},${cell.y + 0.7} ${cell.x + 0.38},${cell.y + 0.5} ${cell.x + 0.22},${cell.y + 0.38} ${cell.x + 0.42},${cell.y + 0.38}" fill="#ffffff88" />
        `;
      }
    });

    // 4. Draw Home Paths
    const drawHomePathCells = (coords, colorGrad) => {
      let content = '';
      coords.forEach(cell => {
        content += `<rect x="${cell.x}" y="${cell.y}" width="1" height="1" fill="${colorGrad}" stroke="#ffffff1a" stroke-width="0.04" />`;
      });
      return content;
    };
    svgContent += drawHomePathCells(HOME_PATH_COORDS.red, 'url(#grad-red)');
    svgContent += drawHomePathCells(HOME_PATH_COORDS.green, 'url(#grad-green)');
    svgContent += drawHomePathCells(HOME_PATH_COORDS.yellow, 'url(#grad-yellow)');
    svgContent += drawHomePathCells(HOME_PATH_COORDS.blue, 'url(#grad-blue)');

    // 5. Center Home Triangles
    svgContent += `
      <polygon points="6,6 9,6 7.5,7.5" fill="url(#grad-green)" />
      <polygon points="9,6 9,9 7.5,7.5" fill="url(#grad-yellow)" />
      <polygon points="6,9 9,9 7.5,7.5" fill="url(#grad-blue)" />
      <polygon points="6,6 6,9 7.5,7.5" fill="url(#grad-red)" />
      <line x1="6" y1="6" x2="9" y2="9" stroke="#ffffff33" stroke-width="0.05" />
      <line x1="6" y1="9" x2="9" y2="6" stroke="#ffffff33" stroke-width="0.05" />
    `;

    boardSvg.innerHTML = svgContent;
  }

  // --- Start Match ---
  function startMatch() {
    initAudio();

    players = {};
    activeColors = [];

    PLAYER_COLORS.forEach(color => {
      const selectVal = document.getElementById(`setup-${color}`).value;
      if (selectVal !== 'none') {
        players[color] = {
          type: selectVal,
          tokens: [
            { pos: -1 },
            { pos: -1 },
            { pos: -1 },
            { pos: -1 }
          ],
          isFinished: false
        };
        activeColors.push(color);
      }
    });

    if (activeColors.length < 2) {
      alert("Please configure at least 2 players!");
      return;
    }

    currentTurnIndex = 0;
    consecutiveSixes = 0;

    lobbyScreen.classList.remove('active');
    gameScreen.classList.add('active');

    addLog("Match started!", true);
    renderTokens();
    startTurn();
  }

  // --- Quit Match ---
  function quitMatch() {
    stopTimer();
    gameScreen.classList.remove('active');
    lobbyScreen.classList.add('active');
    matchLog.innerHTML = '';
  }

  // --- Turn Loop ---
  function startTurn() {
    const activeColor = activeColors[currentTurnIndex];
    const activePlayer = players[activeColor];

    hasExtraTurn = false;

    // Update HUD Banner
    activeBanner.className = `active-banner ${activeColor}`;
    activeNameEl.innerText = `${activeColor.toUpperCase()} PLAYER ${activePlayer.type === 'ai' ? '(AI)' : ''}`;

    setGameState('waiting_roll');
    statusMsg.innerText = activePlayer.type === 'human' 
      ? 'Your turn! Roll the dice.' 
      : 'AI is thinking...';

    // Enable/Disable roll button
    if (activePlayer.type === 'human') {
      btnRoll.removeAttribute('disabled');
      btnRoll.style.opacity = '1';
    } else {
      btnRoll.setAttribute('disabled', 'true');
      btnRoll.style.opacity = '0.5';
      
      // Auto-trigger AI roll after a short delay
      setTimeout(triggerRoll, 1000);
    }

    startTimerCountdown();
  }

  function setGameState(state) {
    gameState = state;
  }

  // --- Roll Dice ---
  function triggerRoll() {
    if (gameState !== 'waiting_roll') return;
    setGameState('rolling');
    stopTimer();

    playSound('roll');

    // 3D Dice Roll Animation
    dice3d.classList.add('rolling');
    btnRoll.setAttribute('disabled', 'true');

    setTimeout(() => {
      dice3d.classList.remove('rolling');
      
      // Generate value
      rolledValue = Math.floor(Math.random() * 6) + 1;
      applyDiceRotation(rolledValue);

      addLog(`${activeColors[currentTurnIndex].toUpperCase()} rolled a ${rolledValue}.`);

      // Check consecutive sixes
      if (rolledValue === 6) {
        consecutiveSixes++;
        if (consecutiveSixes === 3) {
          addLog("Three 6s in a row! Turn skipped.", true);
          consecutiveSixes = 0;
          setTimeout(switchTurn, 1200);
          return;
        }
        hasExtraTurn = true;
      } else {
        consecutiveSixes = 0;
      }

      evaluateMovableTokens();
    }, 800);
  }

  function applyDiceRotation(val) {
    // Face rotations
    const rotations = {
      1: 'rotateX(0deg) rotateY(0deg)',
      2: 'rotateX(180deg) rotateY(0deg)',
      3: 'rotateY(-90deg) rotateX(0deg)',
      4: 'rotateY(90deg) rotateX(0deg)',
      5: 'rotateX(-90deg) rotateY(0deg)',
      6: 'rotateX(90deg) rotateY(0deg)'
    };
    dice3d.style.transform = rotations[val];
  }

  // --- Evaluate Moves ---
  function evaluateMovableTokens() {
    const activeColor = activeColors[currentTurnIndex];
    const activePlayer = players[activeColor];
    const movableIndices = [];

    activePlayer.tokens.forEach((token, idx) => {
      if (canTokenMove(activeColor, token.pos, rolledValue)) {
        movableIndices.push(idx);
      }
    });

    if (movableIndices.length === 0) {
      statusMsg.innerText = "No legal moves available!";
      addLog(`${activeColor.toUpperCase()} has no movable tokens.`);
      setTimeout(switchTurn, 1200);
    } else if (movableIndices.length === 1) {
      // Only 1 option available, move it automatically!
      setGameState('waiting_token');
      statusMsg.innerText = "Only 1 move available! Moving automatically...";
      setTimeout(() => {
        moveTokenFlow(activeColor, movableIndices[0]);
      }, 800);
    } else {
      setGameState('waiting_token');
      startTimerCountdown(); // Restart timer for token selection

      if (activePlayer.type === 'human') {
        statusMsg.innerText = "Select a token to move.";
        // Highlight selectable tokens
        highlightSelectableTokens(activeColor, movableIndices);
      } else {
        // AI Choice
        setTimeout(() => {
          const chosenIdx = selectAIToken(activeColor, movableIndices);
          moveTokenFlow(activeColor, chosenIdx);
        }, 800);
      }
    }
  }

  function canTokenMove(color, pos, diceVal) {
    if (pos === -1) {
      return diceVal === 6;
    }
    return pos + diceVal <= 56;
  }

  function highlightSelectableTokens(color, indices) {
    const tokenElements = document.querySelectorAll(`.token-el.${color}`);
    tokenElements.forEach(el => {
      const idx = parseInt(el.dataset.idx);
      if (indices.includes(idx)) {
        el.classList.add('selectable');
        el.style.color = COLORS[color]; // For shadow outline currentColor
        el.onclick = () => {
          // Clear click listeners
          clearHighlights();
          moveTokenFlow(color, idx);
        };
      }
    }
    );
  }

  function clearHighlights() {
    const tokenElements = document.querySelectorAll('.token-el');
    tokenElements.forEach(el => {
      el.classList.remove('selectable');
      el.onclick = null;
    });
  }

  // --- Move Token Flow ---
  async function moveTokenFlow(color, tokenIdx) {
    setGameState('moving');
    stopTimer();

    const token = players[color].tokens[tokenIdx];
    const steps = rolledValue;

    if (token.pos === -1) {
      // Bring out to start
      token.pos = 0;
      playSound('move');
      renderTokens();
      await delay(250);
    } else {
      const startPos = token.pos;
      for (let i = 1; i <= steps; i++) {
        token.pos = startPos + i;
        playSound('move');
        renderTokens();
        await delay(200);
      }
    }

    checkRules(color, tokenIdx);
  }

  // --- Rule Checking ---
  function checkRules(color, tokenIdx) {
    const token = players[color].tokens[tokenIdx];
    const targetPos = token.pos;
    let captureOccurred = false;

    // 1. Check Captures
    const globalIdx = getGlobalCellIndex(color, targetPos);
    if (globalIdx !== -1 && !SAFE_GLOBAL_CELLS.includes(globalIdx)) {
      // Check other players' tokens
      Object.keys(players).forEach(otherColor => {
        if (otherColor === color) return;

        players[otherColor].tokens.forEach((otherToken, otherIdx) => {
          if (otherToken.pos >= 0) {
            const otherGlobal = getGlobalCellIndex(otherColor, otherToken.pos);
            if (otherGlobal === globalIdx) {
              // Capture!
              otherToken.pos = -1; // Send back to base
              captureOccurred = true;
              hasExtraTurn = true;
              playSound('capture');
              addLog(`CAPTURE! ${color.toUpperCase()} captured ${otherColor.toUpperCase()}'s token!`, true);
            }
          }
        });
      });
    }

    // 2. Check Home Goal
    if (targetPos === 56) {
      hasExtraTurn = true;
      playSound('win');
      addLog(`${color.toUpperCase()} token reached home!`, true);

      // Check if player has finished
      const allHome = players[color].tokens.every(t => t.pos === 56);
      if (allHome) {
        players[color].isFinished = true;
        addLog(`${color.toUpperCase()} PLAYER HAS COMPLETED THE GAME!`, true);

        // Check Winner (First to complete)
        // If there's only 1 active player left, end game
        const activeRemaining = activeColors.filter(c => !players[c].isFinished);
        if (activeRemaining.length <= 1 || activeColors.indexOf(color) === 0) {
          triggerGameOver(color);
          return;
        }
      }
    }

    if (captureOccurred) {
      renderTokens();
      setTimeout(startTurn, 1000);
    } else {
      if (hasExtraTurn && !players[color].isFinished) {
        addLog(`${color.toUpperCase()} gets an extra roll!`);
        setTimeout(startTurn, 800);
      } else {
        switchTurn();
      }
    }
  }

  function switchTurn() {
    consecutiveSixes = 0;
    do {
      currentTurnIndex = (currentTurnIndex + 1) % activeColors.length;
    } while (players[activeColors[currentTurnIndex]].isFinished);

    startTurn();
  }

  // --- Coordinate Mapping Helpers ---
  function getGlobalCellIndex(color, pathPosition) {
    if (pathPosition < 0 || pathPosition > 50) return -1;
    const startIndex = START_CELL_INDICES[color];
    return (startIndex + pathPosition) % 52;
  }

  function getPixelCoordinates(color, tokenIdx, pathPosition) {
    let coords = { x: 0, y: 0 };

    if (pathPosition === -1) {
      coords = BASE_COORDS[color][tokenIdx];
    } else if (pathPosition === 56) {
      coords = HOME_GOAL_COORDS[color];
    } else if (pathPosition >= 51 && pathPosition <= 55) {
      coords = HOME_PATH_COORDS[color][pathPosition - 51];
    } else {
      const globalIdx = getGlobalCellIndex(color, pathPosition);
      coords = COMMON_CELL_COORDS[globalIdx];
    }

    // Convert 15x15 coordinate system to percentage positions
    return {
      x: (coords.x + 0.5) * (100 / 15),
      y: (coords.y + 0.5) * (100 / 15)
    };
  }

  // --- Render Tokens with Overlap Offset ---
  function renderTokens() {
    tokensLayer.innerHTML = '';

    // We want to detect overlapping tokens to stack/offset them slightly
    // Map of globalCellIndex / HomePosition -> List of tokens
    const cellOccupants = {};

    activeColors.forEach(color => {
      players[color].tokens.forEach((token, tokenIdx) => {
        let key = '';
        if (token.pos === -1) {
          key = `base_${color}_${tokenIdx}`;
        } else if (token.pos === 56) {
          key = `home_${color}`;
        } else if (token.pos >= 51) {
          key = `path_${color}_${token.pos}`;
        } else {
          key = `common_${getGlobalCellIndex(color, token.pos)}`;
        }

        if (!cellOccupants[key]) cellOccupants[key] = [];
        cellOccupants[key].push({ color, tokenIdx, pos: token.pos });
      });
    });

    // Now render each token, applying small offsets if multiple share a cell
    Object.keys(cellOccupants).forEach(key => {
      const occupants = cellOccupants[key];
      const count = occupants.length;

      occupants.forEach((occ, index) => {
        const pctCoords = getPixelCoordinates(occ.color, occ.tokenIdx, occ.pos);
        
        let offsetX = 0;
        let offsetY = 0;

        if (count > 1 && occ.pos !== -1) {
          // Calculate offset in circles around center
          const angle = (index / count) * Math.PI * 2;
          const radius = 1.0; // percentage radius
          offsetX = Math.cos(angle) * radius;
          offsetY = Math.sin(angle) * radius;
        }

        const tokenEl = document.createElement('div');
        tokenEl.className = `token-el ${occ.color}`;
        tokenEl.dataset.color = occ.color;
        tokenEl.dataset.idx = occ.tokenIdx;
        tokenEl.style.left = `${pctCoords.x + offsetX}%`;
        tokenEl.style.top = `${pctCoords.y + offsetY}%`;

        tokensLayer.appendChild(tokenEl);
      });
    });
  }

  // --- AI Logic Heuristics ---
  function selectAIToken(color, movableIndices) {
    let bestIdx = movableIndices[0];
    let bestScore = -Infinity;

    const myTokens = players[color].tokens;
    const allOpponents = [];
    Object.keys(players).forEach(c => {
      if (c !== color) {
        players[c].tokens.forEach(t => {
          if (t.pos >= 0) {
            allOpponents.push({ color: c, pos: t.pos, global: getGlobalCellIndex(c, t.pos) });
          }
        });
      }
    });

    movableIndices.forEach(idx => {
      const token = myTokens[idx];
      const currentPos = token.pos;
      const targetPos = currentPos === -1 ? 0 : currentPos + rolledValue;

      let score = 0;

      // 1. Capture priority
      const targetGlobal = getGlobalCellIndex(color, targetPos);
      let isCapture = false;
      if (targetGlobal !== -1 && !SAFE_GLOBAL_CELLS.includes(targetGlobal)) {
        isCapture = allOpponents.some(opp => opp.global === targetGlobal);
      }

      if (isCapture) {
        score += 1000;
      }

      // 2. Deploy priority on 6
      if (rolledValue === 6 && currentPos === -1) {
        score += 500;
      }

      // 3. Reaching Home Goal
      if (targetPos === 56) {
        score += 300;
      }

      // 4. Distance to home
      score += currentPos * 2;

      // 5. Safe Cell landing
      if (targetGlobal !== -1 && SAFE_GLOBAL_CELLS.includes(targetGlobal)) {
        score += 50;
      }

      // 6. Leaving safety penalty if threatened
      if (currentPos >= 0) {
        const currentGlobal = getGlobalCellIndex(color, currentPos);
        if (currentGlobal !== -1 && SAFE_GLOBAL_CELLS.includes(currentGlobal)) {
          const threatened = allOpponents.some(opp => {
            const dist = (currentGlobal - opp.global + 52) % 52;
            return dist > 0 && dist <= 6;
          });
          if (threatened) {
            score -= 40;
          }
        }
      }

      if (score > bestScore) {
        bestScore = score;
        bestIdx = idx;
      }
    });

    return bestIdx;
  }

  // --- Timer Countdown ---
  function startTimerCountdown() {
    stopTimer();

    timerCountdown = 30;
    updateTimerUI();

    turnTimer = setInterval(() => {
      timerCountdown--;
      updateTimerUI();

      if (timerCountdown <= 0) {
        stopTimer();
        handleTimeout();
      }
    }, 1000);
  }

  function stopTimer() {
    if (turnTimer) {
      clearInterval(turnTimer);
      turnTimer = null;
    }
  }

  function updateTimerUI() {
    timerText.innerText = timerCountdown;
    const progress = timerCountdown / 30;
    const circumference = 2 * Math.PI * 26; // r=26 -> 163.36
    const offset = circumference * (1 - progress);
    timerProgress.style.strokeDashoffset = offset;
    
    // Color fade green -> red
    timerProgress.style.stroke = progress > 0.5 ? '#34c759' : (progress > 0.2 ? '#ffcc00' : '#ff3b30');
  }

  function handleTimeout() {
    addLog(`${activeColors[currentTurnIndex].toUpperCase()} ran out of time!`, true);
    
    const activeColor = activeColors[currentTurnIndex];
    if (gameState === 'waiting_roll') {
      // Auto roll
      triggerRoll();
    } else if (gameState === 'waiting_token') {
      // Auto move a random token
      const myTokens = players[activeColor].tokens;
      const movableIndices = [];
      myTokens.forEach((t, idx) => {
        if (canTokenMove(activeColor, t.pos, rolledValue)) {
          movableIndices.push(idx);
        }
      });

      clearHighlights();
      if (movableIndices.length > 0) {
        const randomIdx = movableIndices[Math.floor(Math.random() * movableIndices.length)];
        moveTokenFlow(activeColor, randomIdx);
      } else {
        switchTurn();
      }
    }
  }

  // --- Match Log ---
  function addLog(message, important = false) {
    const entry = document.createElement('div');
    entry.className = `log-entry ${important ? 'important' : ''}`;
    entry.innerText = `[${new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit', second:'2-digit'})}] ${message}`;
    matchLog.appendChild(entry);
    matchLog.scrollTop = matchLog.scrollHeight;
  }

  // --- Delay Helper ---
  function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // --- Game Over / Confetti ---
  let confettiActive = false;
  let confettiParticles = [];
  const confettiCanvas = document.getElementById('confetti-canvas');
  const ctxConfetti = confettiCanvas.getContext('2d');

  function triggerGameOver(winner) {
    setGameState('game_over');
    stopTimer();
    playSound('win');
    
    winnerAnnouncement.innerText = `${winner.toUpperCase()} PLAYER HAS WON THE MATCH!`;
    winnerAnnouncement.style.color = COLORS[winner];
    
    gameOverModal.classList.add('active');

    // Confetti Start
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
    window.addEventListener('resize', resizeConfettiCanvas);

    confettiActive = true;
    confettiParticles = [];
    for (let i = 0; i < 150; i++) {
      confettiParticles.push({
        x: Math.random() * confettiCanvas.width,
        y: Math.random() * confettiCanvas.height - confettiCanvas.height,
        r: Math.random() * 6 + 4,
        d: Math.random() * confettiCanvas.height,
        color: ['#ff3b30', '#34c759', '#ffcc00', '#007aff', '#ff9500', '#af52de'][Math.floor(Math.random() * 6)],
        tilt: Math.random() * 10 - 5,
        tiltAngleIncremental: Math.random() * 0.07 + 0.02,
        tiltAngle: 0
      });
    }

    requestAnimationFrame(updateConfetti);
  }

  function resizeConfettiCanvas() {
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
  }

  function updateConfetti() {
    if (!confettiActive) return;

    ctxConfetti.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);

    confettiParticles.forEach((p, idx) => {
      p.tiltAngle += p.tiltAngleIncremental;
      p.y += (Math.cos(p.d) + 3 + p.r / 2) / 2;
      p.x += Math.sin(p.tiltAngle);
      p.tilt = Math.sin(p.tiltAngle - idx/3) * 15;

      if (p.y > confettiCanvas.height) {
        // Reset to top
        confettiParticles[idx] = {
          x: Math.random() * confettiCanvas.width,
          y: -20,
          r: p.r,
          d: p.d,
          color: p.color,
          tilt: p.tilt,
          tiltAngleIncremental: p.tiltAngleIncremental,
          tiltAngle: p.tiltAngle
        };
      }

      ctxConfetti.beginPath();
      ctxConfetti.lineWidth = p.r;
      ctxConfetti.strokeStyle = p.color;
      ctxConfetti.moveTo(p.x + p.tilt + p.r / 2, p.y);
      ctxConfetti.lineTo(p.x + p.tilt, p.y + p.tilt + p.r / 2);
      ctxConfetti.stroke();
    });

    requestAnimationFrame(updateConfetti);
  }

  function restartGame() {
    confettiActive = false;
    window.removeEventListener('resize', resizeConfettiCanvas);
    ctxConfetti.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    
    gameOverModal.classList.remove('active');
    gameScreen.classList.remove('active');
    lobbyScreen.classList.add('active');
    matchLog.innerHTML = '';
  }

  // Run initialisation
  init();
})();
