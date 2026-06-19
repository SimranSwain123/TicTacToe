/**
 * Tic-Tac-Toe AI Engine
 * Implements Minimax Search with Alpha-Beta Pruning and difficulty levels.
 */

class TicTacToeAI {
    constructor() {
        this.winningLines = [
            [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
            [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
            [0, 4, 8], [2, 4, 6]             // Diagonals
        ];
        
        // Priority order of moves to maximize Alpha-Beta pruning efficiency
        // Center (4), Corners (0, 2, 6, 8), Edges (1, 3, 5, 7)
        this.moveOrderPriority = [4, 0, 2, 6, 8, 1, 3, 5, 7];
    }

    /**
     * Check if a player has won the game.
     * @param {Array} board - Current 9-cell board state.
     * @returns {Object|null} - Winner sign and winning line index, or null.
     */
    checkWin(board) {
        for (const line of this.winningLines) {
            const [a, b, c] = line;
            if (board[a] && board[a] === board[b] && board[a] === board[c]) {
                return { winner: board[a], line: line };
            }
        }
        return null;
    }

    /**
     * Check if the board is full (draw condition).
     * @param {Array} board - Current board state.
     * @returns {boolean}
     */
    isBoardFull(board) {
        return board.every(cell => cell !== null);
    }

    /**
     * Get list of available cell indices.
     * @param {Array} board - Current board state.
     * @returns {Array} - Array of empty cell indices.
     */
    getAvailableMoves(board) {
        return board
            .map((cell, idx) => cell === null ? idx : null)
            .filter(idx => idx !== null);
    }

    /**
     * Compute the next move for the AI based on difficulty and active game state.
     * @param {Array} board - Current board state.
     * @param {string} aiSign - The marker of the AI ('X' or 'O').
     * @param {string} difficulty - 'easy', 'medium', or 'unbeatable'.
     * @returns {Object} - Result containing selected move, search time, evaluated nodes count, depth, evaluation score, and thought description.
     */
    computeMove(board, aiSign, difficulty) {
        const startTime = performance.now();
        const opponentSign = aiSign === 'X' ? 'O' : 'X';
        
        let nodesEvaluated = 0;
        let maxDepthReached = 0;
        let selectedMove = -1;
        let evalScore = 0;
        let explanation = "";

        const availableMoves = this.getAvailableMoves(board);

        if (availableMoves.length === 0) {
            return { move: -1, time: 0, nodes: 0, depth: 0, score: 0, explanation: "No moves available." };
        }

        if (difficulty === 'easy') {
            // Easy Mode: Random choice
            const randomIdx = Math.floor(Math.random() * availableMoves.length);
            selectedMove = availableMoves[randomIdx];
            explanation = `AI (Easy) selected move at cell ${selectedMove + 1} completely at random.`;
            evalScore = 0;
        } 
        else if (difficulty === 'medium') {
            // Medium Mode: Tactical
            // 1. If AI has winning move, play it.
            // 2. If opponent has winning move, block it.
            // 3. Otherwise, 50% chance of playing best move (minimax), 50% chance of random move.
            const winMove = this.findWinningMove(board, aiSign);
            const blockMove = this.findWinningMove(board, opponentSign);

            if (winMove !== -1) {
                selectedMove = winMove;
                explanation = `AI (Medium) identified a direct winning move at cell ${selectedMove + 1} and took it!`;
                evalScore = 10;
            } else if (blockMove !== -1) {
                selectedMove = blockMove;
                explanation = `AI (Medium) spotted an opponent threat at cell ${selectedMove + 1} and blocked it.`;
                evalScore = -10;
            } else {
                const playOptimal = Math.random() < 0.5;
                if (playOptimal) {
                    // Do minimax but limit depth to 3 to keep it fast and beatable
                    const searchResult = this.runMinimaxSearch(board, aiSign, opponentSign, 3);
                    selectedMove = searchResult.bestMove;
                    evalScore = searchResult.bestScore;
                    nodesEvaluated = searchResult.nodes;
                    maxDepthReached = searchResult.depth;
                    explanation = `AI (Medium) tactically evaluated ${nodesEvaluated} potential steps up to depth ${maxDepthReached} and chose cell ${selectedMove + 1}.`;
                } else {
                    const randomIdx = Math.floor(Math.random() * availableMoves.length);
                    selectedMove = availableMoves[randomIdx];
                    explanation = `AI (Medium) decided to play casually and chose cell ${selectedMove + 1} at random.`;
                    evalScore = 0;
                }
            }
        } 
        else {
            // Unbeatable Mode: Full Minimax with Alpha-Beta Pruning
            const searchResult = this.runMinimaxSearch(board, aiSign, opponentSign, 9); // Full depth
            selectedMove = searchResult.bestMove;
            evalScore = searchResult.bestScore;
            nodesEvaluated = searchResult.nodes;
            maxDepthReached = searchResult.depth;
            
            // Generate explanations based on evaluation score
            if (evalScore > 0) {
                explanation = `AI has calculated a forced win! Chose cell ${selectedMove + 1}. Evaluated ${nodesEvaluated} states. Max search depth: ${maxDepthReached}.`;
            } else if (evalScore < 0) {
                explanation = `AI expects a loss, but plays optimally to delay it. Chose cell ${selectedMove + 1}. Evaluated ${nodesEvaluated} states.`;
            } else {
                explanation = `AI expects a draw under perfect play. Chose optimal cell ${selectedMove + 1}. Analyzed ${nodesEvaluated} boards in detail.`;
            }
        }

        const endTime = performance.now();
        const timeElapsed = (endTime - startTime).toFixed(2);

        return {
            move: selectedMove,
            time: parseFloat(timeElapsed),
            nodes: nodesEvaluated,
            depth: maxDepthReached,
            score: evalScore,
            explanation: explanation
        };
    }

    /**
     * Check if a player has an immediate winning move.
     * @param {Array} board 
     * @param {string} playerSign 
     * @returns {number} cell index, or -1.
     */
    findWinningMove(board, playerSign) {
        const available = this.getAvailableMoves(board);
        for (const move of available) {
            board[move] = playerSign;
            const winInfo = this.checkWin(board);
            board[move] = null; // Undo
            if (winInfo && winInfo.winner === playerSign) {
                return move;
            }
        }
        return -1;
    }

    /**
     * Helper to run Minimax Search with Alpha-Beta Pruning.
     */
    runMinimaxSearch(board, aiSign, opponentSign, maxDepthLimit) {
        let nodes = 0;
        let maxDepth = 0;
        
        // Minimax recursive function with Alpha-Beta
        const minimax = (tempBoard, depth, alpha, beta, isMaximizing) => {
            nodes++;
            maxDepth = Math.max(maxDepth, depth);

            const winInfo = this.checkWin(tempBoard);
            if (winInfo) {
                return winInfo.winner === aiSign ? 10 - depth : depth - 10;
            }
            if (this.isBoardFull(tempBoard) || depth >= maxDepthLimit) {
                return 0;
            }

            const available = this.getAvailableMoves(tempBoard);
            
            // Sort moves according to moveOrderPriority to optimize Alpha-Beta cuts
            available.sort((a, b) => {
                const priorityA = this.moveOrderPriority.indexOf(a);
                const priorityB = this.moveOrderPriority.indexOf(b);
                return priorityA - priorityB;
            });

            if (isMaximizing) {
                let maxEval = -Infinity;
                for (const move of available) {
                    tempBoard[move] = aiSign;
                    const evaluation = minimax(tempBoard, depth + 1, alpha, beta, false);
                    tempBoard[move] = null; // Backtrack
                    maxEval = Math.max(maxEval, evaluation);
                    alpha = Math.max(alpha, evaluation);
                    if (beta <= alpha) {
                        break; // Beta cut-off
                    }
                }
                return maxEval;
            } else {
                let minEval = Infinity;
                for (const move of available) {
                    tempBoard[move] = opponentSign;
                    const evaluation = minimax(tempBoard, depth + 1, alpha, beta, true);
                    tempBoard[move] = null; // Backtrack
                    minEval = Math.min(minEval, evaluation);
                    beta = Math.min(beta, evaluation);
                    if (beta <= alpha) {
                        break; // Alpha cut-off
                    }
                }
                return minEval;
            }
        };

        // Outermost search loop to select the actual best move
        const available = this.getAvailableMoves(board);
        
        // Priority sort for top-level moves
        available.sort((a, b) => {
            const priorityA = this.moveOrderPriority.indexOf(a);
            const priorityB = this.moveOrderPriority.indexOf(b);
            return priorityA - priorityB;
        });

        let bestScore = -Infinity;
        let bestMove = available[0];
        let alpha = -Infinity;
        let beta = Infinity;

        for (const move of available) {
            board[move] = aiSign;
            const score = minimax(board, 1, alpha, beta, false);
            board[board.indexOf(aiSign)] = null; // Backtrack
            
            if (score > bestScore) {
                bestScore = score;
                bestMove = move;
            }
            alpha = Math.max(alpha, score);
        }

        return {
            bestMove: bestMove,
            bestScore: bestScore,
            nodes: nodes,
            depth: maxDepth
        };
    }
}

// Export for browser
window.TicTacToeAI = TicTacToeAI;
