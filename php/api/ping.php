<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');

require_once dirname(__DIR__) . '/lib/Database.php';

try {
    $pdo = Database::connection();
    $pdo->query('SELECT 1');
    echo json_encode([
        'success' => true,
        'backend' => 'php',
        'database' => 'connected',
        'message' => 'LoveQuest PHP + MySQL OK',
    ]);
} catch (Throwable $e) {
    http_response_code(503);
    echo json_encode([
        'success' => false,
        'backend' => 'php',
        'database' => 'error',
        'message' => $e->getMessage(),
        'hint' => 'Run php/init_db.php and check config/database.xml',
    ]);
}
