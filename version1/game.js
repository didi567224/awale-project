const SIZE = 7;
const TOTAL = 14;

const PLAYER_NORD = "Nord";
const PLAYER_SUD = "Sud";

function otherPlayer(p) {
  return p === PLAYER_NORD ? PLAYER_SUD : PLAYER_NORD;
}

function isIndexOfPlayer(index, player) {
  return player === PLAYER_NORD
    ? index >= 0 && index < SIZE
    : index >= SIZE && index < TOTAL;
}

function campSum(board, player) {
  let s = 0;
  for (let i = 0; i < TOTAL; i++) {
    if (isIndexOfPlayer(i, player)) s += board[i];
  }
  return s;
}

function totalSeeds(board) {
  return board.reduce((a, b) => a + b, 0);
}

function createInitialState() {
  return {
    board: Array(TOTAL).fill(5),
    turn: PLAYER_NORD,
    captured: { Nord: 0, Sud: 0 },
    gameOver: false,
    status: "En cours"
  };
}

/* SEMIS ANTIHORAIRE */
function nextIndex(i) {
  if (i >= 7 && i < 13) return i + 1;
  if (i === 13) return 6;
  if (i > 0 && i <= 6) return i - 1;
  if (i === 0) return 7;
}

/* CAPTURE RETROGRADE */
function prevIndex(i) {
  if (i >= 7 && i <= 13) return i === 7 ? 0 : i - 1;
  if (i >= 0 && i <= 6) return i === 6 ? 13 : i + 1;
}

/* =========================
   VERIFICATION NOURRISSAGE
========================= */
function hasAnyMoveThatFeeds(state, activePlayer) {
  const adverse = otherPlayer(activePlayer);

  for (let i = 0; i < TOTAL; i++) {
    if (!isIndexOfPlayer(i, activePlayer)) continue;
    if (state.board[i] <= 0) continue;

    let testBoard = [...state.board];
    let seeds = testBoard[i];
    testBoard[i] = 0;
    let pos = i;

    for (let k = 0; k < seeds; k++) {
      pos = nextIndex(pos);
      testBoard[pos]++;
    }

    if (campSum(testBoard, adverse) > 0) {
      return true;
    }
  }

  return false;
}

/* =========================
   JOUER UN COUP COMPLET
========================= */
function playMove(state, index) {
  if (state.gameOver) return;

  let seeds = state.board[index];
  state.board[index] = 0;
  let pos = index;

  // Distribution
  for (let k = 0; k < seeds; k++) {
    pos = nextIndex(pos);
    state.board[pos]++;
  }

  const adverse = otherPlayer(state.turn);
  let captured = 0;

  // Capture rétrograde
  if (
    isIndexOfPlayer(pos, adverse) &&
    (state.board[pos] === 2 || state.board[pos] === 3)
  ) {
    let cur = pos;
    let backup = [...state.board];

    while (
      isIndexOfPlayer(cur, adverse) &&
      (state.board[cur] === 2 || state.board[cur] === 3)
    ) {
      captured += state.board[cur];
      state.board[cur] = 0;
      cur = prevIndex(cur);
    }

    // Interdiction d'affamer
    if (campSum(state.board, adverse) === 0) {
      state.board = backup;
      captured = 0;
    }
  }

  state.captured[state.turn] += captured;

  // Vérification famine totale
  if (campSum(state.board, adverse) === 0) {
    if (!hasAnyMoveThatFeeds(state, state.turn)) {
      // Attribution graines restantes
      state.captured.Nord += campSum(state.board, PLAYER_NORD);
      state.captured.Sud += campSum(state.board, PLAYER_SUD);
      state.board = Array(TOTAL).fill(0);
      state.gameOver = true;
      state.status = "Fin : adversaire affamé.";
      return;
    }
  }

  // 40 graines
  if (state.captured.Nord >= 40 || state.captured.Sud >= 40) {
    state.gameOver = true;
    state.status =
      state.captured.Nord === state.captured.Sud
        ? "Égalité."
        : state.captured.Nord > state.captured.Sud
        ? "Victoire : Nord"
        : "Victoire : Sud";
    return;
  }

  // Moins de 10 graines
  if (totalSeeds(state.board) < 10) {
    state.captured.Nord += campSum(state.board, PLAYER_NORD);
    state.captured.Sud += campSum(state.board, PLAYER_SUD);
    state.board = Array(TOTAL).fill(0);
    state.gameOver = true;
    state.status =
      state.captured.Nord === state.captured.Sud
        ? "Fin : Égalité."
        : state.captured.Nord > state.captured.Sud
        ? "Victoire : Nord"
        : "Victoire : Sud";
    return;
  }

  state.turn = adverse;
}

/* =========================
   AFFICHAGE
========================= */
function render(state) {
  const boardEl = document.getElementById("board");
  boardEl.innerHTML = "";

  for (let i = 0; i < TOTAL; i++) {
    const cell = document.createElement("div");
    cell.className = "cell " + (i < SIZE ? "nord" : "sud");
    cell.textContent = state.board[i];

    const isPlayable =
      !state.gameOver &&
      isIndexOfPlayer(i, state.turn) &&
      state.board[i] > 0;

    if (isPlayable) {
      cell.onclick = () => {
        playMove(state, i);
        render(state);
      };
    } else {
      cell.classList.add("disabled");
    }

    boardEl.appendChild(cell);
  }

  document.getElementById("capNord").textContent = state.captured.Nord;
  document.getElementById("capSud").textContent = state.captured.Sud;
  document.getElementById("totalSeeds").textContent =
    totalSeeds(state.board);

  document.getElementById("status").textContent =
    state.status + " | Tour : " + state.turn;
}

/* =========================
   INITIALISATION
========================= */
(function start() {
  const state = createInitialState();

  document.getElementById("newGameBtn").onclick = () => {
    Object.assign(state, createInitialState());
    render(state);
  };

  render(state);
})();function showRules() {
  document.getElementById("rulesModal").style.display = "block";
}

function closeRules() {
  document.getElementById("rulesModal").style.display = "none";
}