/**
 * Tic-Tac-Toe Game Controller
 * Orchestrates game rules, UI updates, and turn transitions.
 */

document.addEventListener('DOMContentLoaded', () => {
    // Game Elements
    const cells = document.querySelectorAll('.cell');
    const boardEl = document.getElementById('board');
    const modeSelect = document.getElementById('game-mode');
    const difficultySelect = document.getElementById('ai-difficulty');
    const difficultyGroup = document.getElementById('difficulty-group');
    const playerSignGroup = document.getElementById('player-sign-group');
    const startPlayerSelect = document.getElementById('start-player');
    const resetBtn = document.getElementById('reset-btn');
    const clearStatsBtn = document.getElementById('clear-stats-btn');
    const statusText = document.getElementById('status-text');
    const statusBanner = document.getElementById('status-banner');
    
    // Scoreboard Elements
    const scoreP1Label = document.getElementById('score-p1-label');
    const scoreP2Label = document.getElementById('score-p2-label');
    const scoreP1Val = document.getElementById('score-p1');
    const scoreP2Val = document.getElementById('score-p2');
    const scoreDrawsVal = document.getElementById('score-draws');
    
    // AI Stats Elements
    const statAlgo = document.getElementById('stat-algo');
    const statNodes = document.getElementById('stat-nodes');
    const statTime = document.getElementById('stat-time');
    const statDepth = document.getElementById('stat-depth');
    const statScore = document.getElementById('stat-score');
    const aiThought = document.getElementById('ai-thought');
    
    // Overlay Winning Line Elements
    const boardOverlay = document.getElementById('board-overlay');
    const winningLine = document.getElementById('winning-line');
    const logsContainer = document.getElementById('logs-container');

    // Instantiate AI Engine
    const ai = new window.TicTacToeAI();

    // Game State Variables
    let board = Array(9).fill(null);
    let gameMode = 'human-ai'; // 'human-ai', 'ai-ai', 'human-human'
    let aiDifficulty = 'unbeatable'; // 'easy', 'medium', 'unbeatable'
    let humanSign = 'X'; // 'X' or 'O'
    let aiSign = 'O'; // 'O' or 'X'
    let activePlayer = 'X'; // Current player taking a turn ('X' or 'O')
    let isGameActive = true;
    let scores = { X: 0, O: 0, draws: 0 };
    let moveHistory = [];
    let aiTimeout = null;
    let turnCount = 0;

    // SVG Marker Templates
    const svgX = `
        <svg class="marker-svg X-theme" viewBox="0 0 100 100">
            <line x1="20" y1="20" x2="80" y2="80" stroke="var(--color-x)" stroke-width="12" stroke-linecap="round"></line>
            <line x1="80" y1="20" x2="20" y2="80" stroke="var(--color-x)" stroke-width="12" stroke-linecap="round"></line>
        </svg>
    `;

    const svgO = `
        <svg class="marker-svg O-theme" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="30" stroke="var(--color-o)" stroke-width="12" fill="none" stroke-linecap="round"></circle>
        </svg>
    `;

    // Map winning combinations to line coordinates on a 300x300 overlay grid
    const lineCoords = {
        '0,1,2': { x1: 15, y1: 50, x2: 285, y2: 50 },
        '3,4,5': { x1: 15, y1: 150, x2: 285, y2: 150 },
        '6,7,8': { x1: 15, y1: 250, x2: 285, y2: 250 },
        '0,3,6': { x1: 50, y1: 15, x2: 50, y2: 285 },
        '1,4,7': { x1: 150, y1: 15, x2: 150, y2: 285 },
        '2,5,8': { x1: 250, y1: 15, x2: 250, y2: 285 },
        '0,4,8': { x1: 20, y1: 20, x2: 280, y2: 280 },
        '2,4,6': { x1: 280, y1: 20, x2: 20, y2: 280 }
    };

    /**
     * Add log entry.
     */
    function addLog(text, type = 'system') {
        const entry = document.createElement('div');
        entry.className = `log-entry ${type}`;
        entry.textContent = text;
        logsContainer.appendChild(entry);
        logsContainer.scrollTop = logsContainer.scrollHeight;
    }

    /**
     * Update hover preview classes on cells to match current player indicator.
     */
    function updateHoverPreviews() {
        cells.forEach(cell => {
            cell.classList.remove('preview-x', 'preview-o');
            if (isGameActive && !cell.classList.contains('x') && !cell.classList.contains('o') && !cell.classList.contains('disabled')) {
                // If it's a human's turn, show hover preview
                if (gameMode === 'human-human') {
                    cell.classList.add(activePlayer === 'X' ? 'preview-x' : 'preview-o');
                } else if (gameMode === 'human-ai' && activePlayer === humanSign) {
                    cell.classList.add(humanSign === 'X' ? 'preview-x' : 'preview-o');
                }
            }
        });
    }

    /**
     * Update Scoreboard UI labels based on modes.
     */
    function updateScoreboardLabels() {
        if (gameMode === 'human-ai') {
            if (humanSign === 'X') {
                scoreP1Label.textContent = 'Human (X)';
                scoreP2Label.textContent = 'AI (O)';
            } else {
                scoreP1Label.textContent = 'AI (X)';
                scoreP2Label.textContent = 'Human (O)';
            }
        } else if (gameMode === 'ai-ai') {
            scoreP1Label.textContent = 'AI X';
            scoreP2Label.textContent = 'AI O';
        } else {
            scoreP1Label.textContent = 'Human X';
            scoreP2Label.textContent = 'Human O';
        }
        
        scoreP1Val.textContent = scores.X;
        scoreP2Val.textContent = scores.O;
        scoreDrawsVal.textContent = scores.draws;
    }

    /**
     * Initialize/Reset the game board.
     */
    function initGame(resetScores = false) {
        // Clear any scheduled AI move timers
        if (aiTimeout) {
            clearTimeout(aiTimeout);
            aiTimeout = null;
        }

        // Reset Board States
        board = Array(9).fill(null);
        isGameActive = true;
        turnCount = 0;
        moveHistory = [];

        // Read Settings
        gameMode = modeSelect.value;
        aiDifficulty = difficultySelect.value;
        humanSign = document.querySelector('input[name="player-sign"]:checked').value;
        aiSign = humanSign === 'X' ? 'O' : 'X';
        
        // Active player configuration based on Starting Player choice
        const startingSetting = startPlayerSelect.value;
        activePlayer = startingSetting === 'player1' ? 'X' : 'O';

        if (resetScores) {
            scores = { X: 0, O: 0, draws: 0 };
            addLog("Scoreboard stats cleared.", "system");
        }

        // Reset Cell UI elements
        cells.forEach(cell => {
            cell.innerHTML = '';
            cell.className = 'cell';
        });

        // Hide winning line
        winningLine.style.strokeDashoffset = '500';
        
        // Reset banner CSS
        statusBanner.className = 'status-banner';
        
        // Update labels
        updateScoreboardLabels();
        updateHoverPreviews();
        updateStatsPanel(null); // Clear search stats
        
        addLog(`--- New Game Started (${gameMode.toUpperCase()}) ---`, "system");
        addLog(`First turn: Player ${activePlayer}.`, "system");

        updateStatusBanner();

        // If AI goes first, trigger AI move
        checkAndTriggerAIMove();
    }

    /**
     * Update AI stats panel
     */
    function updateStatsPanel(aiResult) {
        if (aiResult) {
            statAlgo.textContent = aiDifficulty === 'unbeatable' ? 'Minimax + Alpha-Beta' : (aiDifficulty === 'medium' ? 'Limited Minimax' : 'Random Selection');
            statNodes.textContent = aiResult.nodes.toLocaleString();
            statTime.textContent = `${aiResult.time} ms`;
            statDepth.textContent = aiResult.depth;
            
            let scoreStr = aiResult.score.toString();
            if (aiResult.score > 0) scoreStr = `+${aiResult.score} (AI Win)`;
            else if (aiResult.score < 0) scoreStr = `${aiResult.score} (AI Loss)`;
            else scoreStr = `0 (Draw)`;
            statScore.textContent = scoreStr;
            
            aiThought.textContent = aiResult.explanation;
        } else {
            statAlgo.textContent = 'None';
            statNodes.textContent = '0';
            statTime.textContent = '0 ms';
            statDepth.textContent = '0';
            statScore.textContent = '0';
            aiThought.textContent = 'No active search running. Make a move to trigger AI thinking.';
        }
    }

    /**
     * Update the Status Banner UI text based on who is playing
     */
    function updateStatusBanner() {
        if (!isGameActive) return;

        if (gameMode === 'human-human') {
            statusText.textContent = `Player ${activePlayer}'s turn!`;
        } else if (gameMode === 'human-ai') {
            if (activePlayer === humanSign) {
                statusText.textContent = `Your turn! Play your symbol: ${humanSign}`;
            } else {
                statusText.textContent = `AI (${aiSign}) is analyzing the board...`;
            }
        } else {
            statusText.textContent = `AI Simulation: AI (${activePlayer}) is deciding...`;
        }
    }

    /**
     * Run the process of checking if the next player is an AI and launch its solver.
     */
    function checkAndTriggerAIMove() {
        if (!isGameActive) return;

        const isAIPlayer = 
            (gameMode === 'ai-ai') || 
            (gameMode === 'human-ai' && activePlayer === aiSign);

        if (isAIPlayer) {
            // Disable board interactions while AI is playing
            cells.forEach(cell => cell.classList.add('disabled'));
            
            // Set delay to give a natural thinking feeling
            const thinkingDelay = gameMode === 'ai-ai' ? 600 : 350;
            
            aiTimeout = setTimeout(() => {
                const aiResult = ai.computeMove([...board], activePlayer, aiDifficulty);
                
                // Re-enable remaining empty cells
                cells.forEach(cell => {
                    if (!cell.classList.contains('x') && !cell.classList.contains('o')) {
                        cell.classList.remove('disabled');
                    }
                });

                if (aiResult.move !== -1) {
                    updateStatsPanel(aiResult);
                    const cellEndGame = executePlayerMove(aiResult.move, activePlayer);
                    if (!cellEndGame) {
                        transitionTurn();
                    }
                }
            }, thinkingDelay);
        }
    }

    /**
     * Executes a board move, draws symbol, logs, and checks for termination criteria.
     * @returns {boolean} - true if game is completed, false otherwise.
     */
    function executePlayerMove(index, sign) {
        turnCount++;
        board[index] = sign;
        moveHistory.push({ turn: turnCount, player: sign, index: index });

        // Update cell DOM
        const cell = cells[index];
        cell.classList.add(sign.toLowerCase());
        cell.innerHTML = sign === 'X' ? svgX : svgO;

        const row = Math.floor(index / 3) + 1;
        const col = (index % 3) + 1;
        const moveLogStr = `Turn ${turnCount}: Player ${sign} occupied Cell (${row}, ${col})`;
        const logType = (gameMode === 'human-ai' && sign === humanSign) ? 'human' : 'ai';
        addLog(moveLogStr, logType);

        // Evaluate win condition
        const winInfo = ai.checkWin(board);
        if (winInfo) {
            endGame('win', winInfo);
            return true;
        }

        // Evaluate draw condition
        if (ai.isBoardFull(board)) {
            endGame('draw');
            return true;
        }

        return false;
    }

    /**
     * Transition player turn
     */
    function transitionTurn() {
        activePlayer = activePlayer === 'X' ? 'O' : 'X';
        updateStatusBanner();
        updateHoverPreviews();
        checkAndTriggerAIMove();
    }

    /**
     * Concludes the game state, updates scoreboard, logs details, and triggers animations.
     */
    function endGame(outcome, winDetails = null) {
        isGameActive = false;
        
        // Remove hover previews
        cells.forEach(cell => {
            cell.classList.remove('preview-x', 'preview-o');
            cell.classList.add('disabled');
        });

        if (outcome === 'win') {
            const winner = winDetails.winner;
            const line = winDetails.line;
            scores[winner]++;
            
            // Highlight cells
            line.forEach(idx => cells[idx].classList.add('winning-cell'));

            // Calculate & show overlay winning line
            const key = line.join(',');
            const coords = lineCoords[key];
            if (coords) {
                winningLine.setAttribute('x1', coords.x1);
                winningLine.setAttribute('y1', coords.y1);
                winningLine.setAttribute('x2', coords.x2);
                winningLine.setAttribute('y2', coords.y2);
                winningLine.style.strokeDashoffset = '500';
                
                // Force layout recalculation
                winningLine.getBoundingClientRect();
                winningLine.style.strokeDashoffset = '0';
            }

            statusBanner.classList.add(`win-${winner}`);
            
            if (gameMode === 'human-ai') {
                if (winner === humanSign) {
                    statusText.textContent = `VICTORY! You won as Player ${winner}!`;
                    addLog(`Game over: You won the match!`, "win");
                } else {
                    statusText.textContent = `DEFEAT! AI (${winner}) has won.`;
                    addLog(`Game over: AI won the match.`, "ai");
                }
            } else if (gameMode === 'ai-ai') {
                statusText.textContent = `AI ${winner} WINS!`;
                addLog(`Game over: AI ${winner} won the simulation.`, "win");
            } else {
                statusText.textContent = `Player ${winner} WINS!`;
                addLog(`Game over: Player ${winner} won the match.`, "win");
            }
        } 
        else if (outcome === 'draw') {
            scores.draws++;
            statusBanner.classList.add('draw');
            statusText.textContent = "DRAW GAME! Splendid defense on both sides.";
            addLog("Game over: The game ended in a draw.", "draw");
        }

        updateScoreboardLabels();
    }

    // --- Event Listeners ---

    // Click handler for game grid
    boardEl.addEventListener('click', (e) => {
        const cell = e.target.closest('.cell');
        if (!cell || !isGameActive) return;

        const cellIndex = parseInt(cell.getAttribute('data-index'));
        
        // Safeguard: make sure cell is empty and it's a human's turn
        const isHumanTurn = 
            (gameMode === 'human-human') || 
            (gameMode === 'human-ai' && activePlayer === humanSign);

        if (isHumanTurn && board[cellIndex] === null) {
            const ended = executePlayerMove(cellIndex, activePlayer);
            if (!ended) {
                transitionTurn();
            }
        }
    });

    // Control options changes
    modeSelect.addEventListener('change', () => {
        // Toggle visibility of some configuration selectors based on play mode
        if (modeSelect.value === 'human-human') {
            difficultyGroup.style.display = 'none';
            playerSignGroup.style.display = 'none';
        } else if (modeSelect.value === 'ai-ai') {
            difficultyGroup.style.display = 'block';
            playerSignGroup.style.display = 'none';
        } else {
            difficultyGroup.style.display = 'block';
            playerSignGroup.style.display = 'block';
        }
        initGame(false);
    });

    difficultySelect.addEventListener('change', () => {
        initGame(false);
    });

    document.querySelectorAll('input[name="player-sign"]').forEach(radio => {
        radio.addEventListener('change', () => {
            initGame(false);
        });
    });

    startPlayerSelect.addEventListener('change', () => {
        initGame(false);
    });

    // Reset Buttons
    resetBtn.addEventListener('click', () => {
        initGame(false);
    });

    clearStatsBtn.addEventListener('click', () => {
        initGame(true);
    });

    // Initialize Game state on load
    initGame(true);
});
