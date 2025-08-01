// Gets references
const board = document.getElementById('konane-board');
const resetBtn = document.getElementById('reset-button');
const messageDiv = document.getElementById('message');

// Assigning game variables
let gameState = 'black-remove';
let lastRemoved = null;
let selectedPiece = null;
let currentPlayer = 'black';
let chainingPiece = null;
let chainingDirection = null;
let boardSize = 8;

// Generates game board based on given size
function createBoard(size = 8) {
  boardSize = size;
  board.innerHTML = '';

  const cellSize = size > 8 ? 48 : 64;
  board.style.gridTemplateColumns = `repeat(${size}, ${cellSize}px)`;
  board.style.gridTemplateRows = `repeat(${size}, ${cellSize}px)`;

  // Creates grid cells and pieces
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const cell = document.createElement('div');
      cell.classList.add('cell');
      cell.dataset.row = row;
      cell.dataset.col = col;
      cell.style.width = `${cellSize}px`;
      cell.style.height = `${cellSize}px`;

      // Alternates black and white pieces
      const piece = document.createElement('div');
      const isBlack = (row + col) % 2 === 0;
      piece.classList.add('piece', isBlack ? 'black' : 'white');
      piece.dataset.color = isBlack ? 'black' : 'white';
      piece.addEventListener('click', handlePieceClick);
      cell.appendChild(piece);

      board.appendChild(cell);
    }
  }

  // Initialize game state w/UI indicators
  gameState = 'black-remove';
  currentPlayer = 'black';
  selectedPiece = null;
  chainingPiece = null;
  chainingDirection = null;
  lastRemoved = null;
  messageDiv.textContent = '';
  messageDiv.classList.add('hidden');
  highlightLegalMovers();

  const turnIndicator = document.getElementById('turn-indicator');
  const turnLabel = document.getElementById('turn-label');
  if (turnIndicator) turnIndicator.src = 'images/black-piece.png';
  if (turnLabel) turnLabel.textContent = 'ʻEleʻele';
}

// Helper function checking corners
function isCorner(row, col) {
  return (
    (row === 0 && col === 0) ||
    (row === 0 && col === boardSize - 1) ||
    (row === boardSize - 1 && col === 0) ||
    (row === boardSize - 1 && col === boardSize - 1)
  );
}

// Helper function checking center
function isCenter(row, col) {
  const mid = Math.floor(boardSize / 2);
  return (
    (row === mid || row === mid - 1) &&
    (col === mid || col === mid - 1)
  );
}

// Deterine adjacent pieces 
function isAdjacent(r1, c1, r2, c2) {
  const dr = Math.abs(r1 - r2);
  const dc = Math.abs(c1 - c2);
  return dr + dc === 1;
}

// On click logic for piece selection
function handlePieceClick(event) {
  const piece = event.currentTarget;

  // Prevents selecting another piece during chain
  if (chainingPiece && piece !== chainingPiece) return;

  if (selectedPiece !== piece) {
    clearSelection();
    selectedPiece = piece;
    selectedPiece.classList.add('selected');
    return;
  }

  // Get piece color and position
  const color = piece.dataset.color;
  const row = parseInt(piece.parentElement.dataset.row);
  const col = parseInt(piece.parentElement.dataset.col);

  // initial black player remove
  if (gameState === 'black-remove') {
    if (color !== 'black') return;
    if (!isCorner(row, col) && !isCenter(row, col)) {
      alert("Black must remove from a corner or center.");
      return;
    }
    removePiece(piece);
    lastRemoved = { row, col };
    gameState = 'white-remove';
    selectedPiece = null;
    highlightLegalMovers();
    return;
  }

  // initial white player remove
  if (gameState === 'white-remove') {
    if (color !== 'white') return;
    if (!isAdjacent(row, col, lastRemoved.row, lastRemoved.col)) {
      alert("White must remove an adjacent piece to Black's removed piece.");
      return;
    }
    removePiece(piece);
    gameState = 'play';
    currentPlayer = 'black';
    selectedPiece = null;
    highlightLegalMovers();
    return;
  }

  // regular play
  if (gameState === 'play') {
    if (color !== currentPlayer) {
      alert(`It's ${currentPlayer}'s turn.`);
      return;
    }
    selectedPiece = piece;
    selectedPiece.classList.add('selected');
  }
}

// listener for board clicks
board.addEventListener('click', handleBoardClick);

function handleBoardClick(event) {
  const cell = event.target.closest('.cell');
  if (!cell || !selectedPiece || cell.contains(selectedPiece)) return;

  const fromRow = parseInt(selectedPiece.parentElement.dataset.row);
  const fromCol = parseInt(selectedPiece.parentElement.dataset.col);
  const toRow = parseInt(cell.dataset.row);
  const toCol = parseInt(cell.dataset.col);
  const midRow = (fromRow + toRow) / 2;
  const midCol = (fromCol + toCol) / 2;

  const midCell = getCell(midRow, midCol);
  const midPiece = midCell?.querySelector('.piece');
  const landingSpotEmpty = cell.querySelector('.piece') === null;

  const dr = toRow - fromRow;
  const dc = toCol - fromCol;

  const isStraightJump =
    (Math.abs(dr) === 2 && dc === 0) ||
    (Math.abs(dc) === 2 && dr === 0);

  if (
    gameState === 'play' &&
    isStraightJump &&
    midPiece &&
    midPiece.dataset.color !== currentPlayer &&
    landingSpotEmpty
  ) {
    if (chainingPiece && chainingDirection) {
      const [dirR, dirC] = chainingDirection;
      if (dr !== dirR || dc !== dirC) {
        chainingPiece = null;
        chainingDirection = null;
        switchTurn();
        return;
      }
    }

    midPiece.remove();
    cell.appendChild(selectedPiece);
    const landedPiece = selectedPiece;
    clearSelection();

    const [jumpDr, jumpDc] = [dr, dc];
    const nextRow = toRow + jumpDr;
    const nextCol = toCol + jumpDc;
    const nextMidRow = toRow + jumpDr / 2;
    const nextMidCol = toCol + jumpDc / 2;

    const nextCell = getCell(nextRow, nextCol);
    const nextMidCell = getCell(nextMidRow, nextMidCol);
    const nextMidPiece = nextMidCell?.querySelector('.piece');
    const nextCellEmpty = nextCell && nextCell.querySelector('.piece') === null;

    if (
      nextCell &&
      nextMidCell &&
      nextCellEmpty &&
      nextMidPiece &&
      nextMidPiece.dataset.color !== currentPlayer
    ) {
      chainingPiece = landedPiece;
      chainingDirection = [jumpDr, jumpDc];
      chainingPiece.classList.add('selected');
      selectedPiece = chainingPiece;
    } else {
      chainingPiece = null;
      chainingDirection = null;
      switchTurn();
    }
  }
}

// Swaps player turns and checks for game end
function switchTurn() {
  currentPlayer = currentPlayer === 'black' ? 'white' : 'black';
  selectedPiece = null;
  chainingPiece = null;
  chainingDirection = null;

  const turnIndicator = document.getElementById('turn-indicator');
  const turnLabel = document.getElementById('turn-label');

  if (turnIndicator && turnLabel) {
    if (currentPlayer === 'black') {
      turnIndicator.src = 'images/black-piece.png';
      turnLabel.textContent = 'ʻEleʻele';
    } else {
      turnIndicator.src = 'images/white-piece.png';
      turnLabel.textContent = 'Keʻokeʻo';
    }
  }

  const movablePieces = Array.from(document.querySelectorAll(`.piece.${currentPlayer}`))
    .filter(p => getLegalJumps(p).length > 0);

  if (movablePieces.length === 0) {
    gameState = 'end';
    messageDiv.textContent = `${currentPlayer === 'black' ? 'Keʻokeʻo' : 'ʻEleʻele'} wins!`;
    messageDiv.classList.remove('hidden');
    return;
  }

  highlightLegalMovers();
}

function getCell(row, col) {
  if (row < 0 || col < 0 || row >= boardSize || col >= boardSize) return null;
  return document.querySelector(`.cell[data-row="${row}"][data-col="${col}"]`);
}

function removePiece(piece) {
  piece.remove();
}

function clearSelection() {
  if (selectedPiece) selectedPiece.classList.remove('selected');
  selectedPiece = null;
}

function clearHighlights() {
  document.querySelectorAll('.piece.legal-move').forEach(p =>
    p.classList.remove('legal-move')
  );
}

function highlightLegalMovers() {
  clearHighlights();

  if (gameState === 'black-remove') {
    const blackPieces = document.querySelectorAll('.piece.black');
    blackPieces.forEach(piece => {
      const row = parseInt(piece.parentElement.dataset.row);
      const col = parseInt(piece.parentElement.dataset.col);
      if (isCorner(row, col) || isCenter(row, col)) {
        piece.classList.add('legal-move');
      }
    });
    return;
  }

  if (gameState === 'white-remove') {
    const whitePieces = document.querySelectorAll('.piece.white');
    whitePieces.forEach(piece => {
      const row = parseInt(piece.parentElement.dataset.row);
      const col = parseInt(piece.parentElement.dataset.col);
      if (isAdjacent(row, col, lastRemoved.row, lastRemoved.col)) {
        piece.classList.add('legal-move');
      }
    });
    return;
  }

  if (gameState === 'play') {
    const allPieces = document.querySelectorAll(`.piece.${currentPlayer}`);
    allPieces.forEach(piece => {
      const legalJumps = getLegalJumps(piece);
      if (legalJumps.length > 0) {
        piece.classList.add('legal-move');
      }
    });
  }
}

function getLegalJumps(piece) {
  const jumps = [];
  const fromRow = parseInt(piece.parentElement.dataset.row);
  const fromCol = parseInt(piece.parentElement.dataset.col);

  const directions = [
    [-2, 0], [2, 0], [0, -2], [0, 2]
  ];

  directions.forEach(([dr, dc]) => {
    const midRow = fromRow + dr / 2;
    const midCol = fromCol + dc / 2;
    const toRow = fromRow + dr;
    const toCol = fromCol + dc;

    const midCell = getCell(midRow, midCol);
    const targetCell = getCell(toRow, toCol);

    if (
      midCell &&
      targetCell &&
      targetCell.querySelector('.piece') === null
    ) {
      const midPiece = midCell.querySelector('.piece');
      if (midPiece && midPiece.dataset.color !== currentPlayer) {
        jumps.push({ toRow, toCol });
      }
    }
  });

  return jumps;
}

document.querySelectorAll('.size-btn').forEach(button => {
  button.addEventListener('click', () => {
    const size = parseInt(button.dataset.size);
    createBoard(size);
  });
});

// reset listener for button
resetBtn.addEventListener('click', () => {
  createBoard(boardSize);
});

window.addEventListener('DOMContentLoaded', () => {
  createBoard(boardSize);
});
