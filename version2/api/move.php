<?php
header('Content-Type: application/json');

$data = json_decode(file_get_contents("php://input"), true);

$gameId = basename($data['gameId'] ?? '');
$player = $data['player'] ?? '';
$index  = isset($data['index']) ? (int)$data['index'] : -1;

$path = __DIR__ . "/../storage/$gameId.json";

if (!file_exists($path)) {
    echo json_encode(["error" => "Partie introuvable"]);
    exit;
}

$state = json_decode(file_get_contents($path), true);

if ($state['gameOver']) {
    echo json_encode(["error" => "Partie terminée"]);
    exit;
}

if ($state['turn'] !== $player) {
    echo json_encode(["error" => "Ce n'est pas votre tour"]);
    exit;
}

if ($state['board'][$index] <= 0) {
    echo json_encode(["error" => "Case vide"]);
    exit;
}

/* ======================
   FONCTIONS
====================== */

function otherPlayer($p) {
    return $p === 'Nord' ? 'Sud' : 'Nord';
}

function isIndexOfPlayer($i, $player) {
    return $player === 'Nord' ? ($i >= 0 && $i < 7) : ($i >= 7 && $i < 14);
}

function campSum($board, $player) {
    $sum = 0;
    for ($i = 0; $i < 14; $i++) {
        if (isIndexOfPlayer($i, $player)) {
            $sum += $board[$i];
        }
    }
    return $sum;
}

function totalSeeds($board) {
    return array_sum($board);
}

function nextIndex($i) {
    if ($i >= 7 && $i < 13) return $i + 1;
    if ($i == 13) return 6;
    if ($i > 0 && $i <= 6) return $i - 1;
    if ($i == 0) return 7;
}

function prevIndex($i) {
    if ($i >= 7 && $i <= 13) return $i == 7 ? 0 : $i - 1;
    if ($i >= 0 && $i <= 6) return $i == 6 ? 13 : $i + 1;
}

function hasAnyMoveThatFeeds($state, $activePlayer) {
    $adverse = otherPlayer($activePlayer);

    for ($i = 0; $i < 14; $i++) {

        if (!isIndexOfPlayer($i, $activePlayer)) continue;
        if ($state['board'][$i] <= 0) continue;

        $testBoard = $state['board'];
        $seeds = $testBoard[$i];
        $testBoard[$i] = 0;
        $pos = $i;

        for ($k = 0; $k < $seeds; $k++) {
            $pos = nextIndex($pos);
            $testBoard[$pos]++;
        }

        if (campSum($testBoard, $adverse) > 0) {
            return true;
        }
    }

    return false;
}

/* ======================
   APPLICATION DU COUP
====================== */

$board = $state['board'];
$seeds = $board[$index];
$board[$index] = 0;
$pos = $index;

// Distribution
for ($k = 0; $k < $seeds; $k++) {
    $pos = nextIndex($pos);
    $board[$pos]++;
}

$adverse = otherPlayer($player);
$captured = 0;

// Capture rétrograde
if (isIndexOfPlayer($pos, $adverse) &&
    ($board[$pos] == 2 || $board[$pos] == 3)) {

    $backup = $board;
    $cur = $pos;

    while (isIndexOfPlayer($cur, $adverse) &&
           ($board[$cur] == 2 || $board[$cur] == 3)) {

        $captured += $board[$cur];
        $board[$cur] = 0;
        $cur = prevIndex($cur);
    }

    // Interdiction d'affamer
    if (campSum($board, $adverse) == 0) {
        $board = $backup;
        $captured = 0;
    }
}

$state['board'] = $board;
$state['captured'][$player] += $captured;

/* ======================
   VERIFICATIONS FIN
====================== */

// Famine totale
if (campSum($board, $adverse) == 0) {

    if (!hasAnyMoveThatFeeds($state, $player)) {

        $state['captured']['Nord'] += campSum($board, 'Nord');
        $state['captured']['Sud'] += campSum($board, 'Sud');
        $state['board'] = array_fill(0, 14, 0);
        $state['gameOver'] = true;
        $state['status'] = "Fin : adversaire affamé.";
    }
}

// 40 graines
if ($state['captured']['Nord'] >= 40 ||
    $state['captured']['Sud'] >= 40) {

    $state['gameOver'] = true;
    $state['status'] =
        $state['captured']['Nord'] == $state['captured']['Sud']
        ? "Égalité."
        : ($state['captured']['Nord'] > $state['captured']['Sud']
            ? "Victoire : Nord"
            : "Victoire : Sud");
}

// Moins de 10 graines
if (!$state['gameOver'] && totalSeeds($board) < 10) {

    $state['captured']['Nord'] += campSum($board, 'Nord');
    $state['captured']['Sud'] += campSum($board, 'Sud');
    $state['board'] = array_fill(0, 14, 0);
    $state['gameOver'] = true;

    $state['status'] =
        $state['captured']['Nord'] == $state['captured']['Sud']
        ? "Fin : Égalité."
        : ($state['captured']['Nord'] > $state['captured']['Sud']
            ? "Victoire : Nord"
            : "Victoire : Sud");
}

// Changement de tour
if (!$state['gameOver']) {
    $state['turn'] = $adverse;
}

file_put_contents($path, json_encode($state, JSON_PRETTY_PRINT));

echo json_encode([
    "ok" => true,
    "state" => $state
]);