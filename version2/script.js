let currentState = null;

function createGame() {
  const id = document.getElementById("gameId").value;

  fetch("api/create_game.php", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ gameId: id })
  })
  .then(res => res.json())
  .then(data => {
    if (data.ok) {
      alert("Partie créée !");
      loadGame();
    } else {
      alert("Erreur création");
    }
  });
}

function loadGame() {
  const id = document.getElementById("gameId").value;

  fetch("storage/" + id + ".json")
    .then(res => res.json())
    .then(state => {
      currentState = state;
      render();
    })
    .catch(() => alert("Partie introuvable"));
}function showRules() {
  document.getElementById("rulesModal").style.display = "block";
}

function closeRules() {
  document.getElementById("rulesModal").style.display = "none";
}

function play(index) {
  const id = document.getElementById("gameId").value;
  const player = document.getElementById("player").value;

  fetch("api/move.php", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      gameId: id,
      player: player,
      index: index
    })
  })
  .then(res => res.json())
  .then(data => {
    if (data.ok) {
      currentState = data.state;
      render();
    } else {
      alert(data.error);
    }
  });
}

function render() {
  const boardEl = document.getElementById("board");
  boardEl.innerHTML = "";

  currentState.board.forEach((value, i) => {
    const cell = document.createElement("div");
    cell.className = "cell " + (i < 7 ? "nord" : "sud");
    cell.textContent = value;

    if (!currentState.gameOver && currentState.turn === document.getElementById("player").value) {
    cell.onclick = () => play(i);
} else {
    cell.style.opacity = "0.5";
    cell.style.cursor = "not-allowed";
}

    boardEl.appendChild(cell);
  });

  document.getElementById("info").innerText =
    "Tour : " + currentState.turn +
    " | Nord : " + currentState.captured.Nord +
    " | Sud : " + currentState.captured.Sud;
}