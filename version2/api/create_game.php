<?php
header('Content-Type: application/json');

$data = json_decode(file_get_contents("php://input"), true);
$gameId = basename($data['gameId'] ?? '');

if ($gameId === '') {
    echo json_encode(["error" => "ID invalide"]);
    exit;
}

$state = [
    "board" => array_fill(0, 14, 5),
    "captured" => ["Nord" => 0, "Sud" => 0],
    "turn" => "Nord",
    "gameOver" => false
];

file_put_contents(__DIR__ . "/../storage/$gameId.json",
    json_encode($state, JSON_PRETTY_PRINT)
);

echo json_encode(["ok" => true]);