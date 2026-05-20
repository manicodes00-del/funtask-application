<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');

require_once dirname(__DIR__) . '/lib/Database.php';

try {
    $playerName = trim($_GET['player_name'] ?? '');
    $mode = trim($_GET['mode'] ?? 'basic');

    if ($playerName === '') {
        echo json_encode(['success' => false, 'message' => 'player_name required', 'backend' => 'php']);
        exit;
    }

    if (!in_array($mode, ['basic', 'advanced'], true)) {
        $mode = 'basic';
    }

    $pdo = Database::connection();
    $stmt = $pdo->prepare(
        'SELECT current_level FROM player_progress
         WHERE player_name = ? AND mode = ? LIMIT 1'
    );
    $stmt->execute([$playerName, $mode]);
    $row = $stmt->fetch();

    echo json_encode([
        'success' => true,
        'backend' => 'php',
        'player_name' => $playerName,
        'mode' => $mode,
        'current_level' => $row ? (int) $row['current_level'] : 0,
    ]);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => $e->getMessage(), 'backend' => 'php']);
}
