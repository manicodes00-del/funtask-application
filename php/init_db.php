<?php
/**
 * One-time setup: creates tables from database/schema.sql
 * Open: http://localhost/funTask Application/php/init_db.php
 */
require_once __DIR__ . '/lib/Database.php';

header('Content-Type: text/html; charset=utf-8');

try {
    $cfg = Database::getConfig()->database;
    $host = (string) $cfg->host;
    $port = (string) $cfg->port;
    $name = (string) $cfg->name;
    $user = (string) $cfg->username;
    $pass = (string) $cfg->password;

    $pdo = new PDO(
        "mysql:host={$host};port={$port};charset=utf8mb4",
        $user,
        $pass,
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]
    );

    $schemaFile = dirname(__DIR__) . '/database/schema.sql';
    $sql = file_get_contents($schemaFile);
    $statements = array_filter(array_map('trim', explode(';', $sql)));

    foreach ($statements as $statement) {
        if ($statement !== '') {
            $pdo->exec($statement);
        }
    }

    $uploadDir = Database::uploadDir();
    echo '<h2>✅ LoveQuest database ready!</h2>';
    echo '<p>Database: <strong>' . htmlspecialchars($name) . '</strong></p>';
    echo '<p>Upload folder: <strong>' . htmlspecialchars($uploadDir) . '</strong></p>';
    echo '<p><a href="../index.html">Go to LoveQuest App</a></p>';
} catch (Throwable $e) {
    echo '<h2>❌ Setup failed</h2><pre>' . htmlspecialchars($e->getMessage()) . '</pre>';
    echo '<p>Edit <code>config/database.xml</code> with your MySQL username/password.</p>';
}
