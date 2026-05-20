<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

require_once dirname(__DIR__) . '/lib/Database.php';

function jsonResponse(bool $success, string $message, array $extra = []): void
{
    echo json_encode(array_merge([
        'success' => $success,
        'message' => $message,
        'backend' => 'php',
    ], $extra));
    exit;
}

try {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        jsonResponse(false, 'POST required');
    }

    $playerName = trim($_POST['player_name'] ?? '');
    $mode = trim($_POST['mode'] ?? 'basic');
    $levelNum = (int) ($_POST['level'] ?? 0);
    $levelTitle = trim($_POST['level_title'] ?? '');

    if ($playerName === '' || $levelNum < 1) {
        jsonResponse(false, 'player_name and level are required');
    }

    if (!in_array($mode, ['basic', 'advanced'], true)) {
        $mode = 'basic';
    }

    $questions = $_POST['questions'] ?? [];
    if (!is_array($questions)) {
        $questions = [];
    }
    $types = $_POST['types'] ?? [];
    if (!is_array($types)) {
        $types = [];
    }
    $textAnswers = $_POST['text_answers'] ?? [];
    if (!is_array($textAnswers)) {
        $textAnswers = [];
    }

    if (count($questions) === 0) {
        jsonResponse(false, 'No questions submitted');
    }

    $pdo = Database::connection();
    $uploadDir = Database::uploadDir();
    $maxBytes = Database::maxUploadBytes();

    $pdo->beginTransaction();

    $stmtPlayer = $pdo->prepare(
        'INSERT INTO players (player_name) VALUES (?)
         ON DUPLICATE KEY UPDATE player_name = player_name'
    );
    $stmtPlayer->execute([$playerName]);

    $stmtSub = $pdo->prepare(
        'INSERT INTO submissions (player_name, mode, level_num, level_title)
         VALUES (?, ?, ?, ?)'
    );
    $stmtSub->execute([$playerName, $mode, $levelNum, $levelTitle]);
    $submissionId = (int) $pdo->lastInsertId();

    $stmtAns = $pdo->prepare(
        'INSERT INTO answers
         (submission_id, question_index, question_text, answer_type, answer_text, file_path, file_name)
         VALUES (?, ?, ?, ?, ?, ?, ?)'
    );

    $savedFiles = [];

    foreach ($questions as $index => $questionText) {
        $qIndex = (int) $index;
        $type = $types[$index] ?? 'text';
        $answerText = null;
        $filePath = null;
        $fileName = null;

        if ($type === 'text') {
            $answerText = trim($textAnswers[$index] ?? '');
            if ($answerText === '') {
                throw new RuntimeException('Empty text answer for question ' . ($qIndex + 1));
            }
        } else {
            $fileKey = 'file_' . $index;
            if (!isset($_FILES[$fileKey]) || $_FILES[$fileKey]['error'] !== UPLOAD_ERR_OK) {
                throw new RuntimeException('Missing file for question ' . ($qIndex + 1));
            }

            $file = $_FILES[$fileKey];
            if ($file['size'] > $maxBytes) {
                throw new RuntimeException('File too large for question ' . ($qIndex + 1));
            }

            $ext = pathinfo($file['name'], PATHINFO_EXTENSION);
            $safeName = preg_replace('/[^a-zA-Z0-9._-]/', '_', pathinfo($file['name'], PATHINFO_FILENAME));
            $newName = $mode . '_L' . $levelNum . '_Q' . $qIndex . '_' . time() . '_' . $safeName . '.' . $ext;
            $dest = $uploadDir . $newName;

            if (!move_uploaded_file($file['tmp_name'], $dest)) {
                throw new RuntimeException('Failed to save upload');
            }

            $filePath = 'uploads/' . $newName;
            $fileName = $file['name'];
            $savedFiles[] = $filePath;
        }

        $stmtAns->execute([
            $submissionId,
            $qIndex,
            $questionText,
            $type,
            $answerText,
            $filePath,
            $fileName,
        ]);
    }

    $stmtProg = $pdo->prepare(
        'INSERT INTO player_progress (player_name, mode, current_level)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE
           current_level = GREATEST(current_level, VALUES(current_level)),
           updated_at = CURRENT_TIMESTAMP'
    );
    $stmtProg->execute([$playerName, $mode, $levelNum]);

    $pdo->commit();

    jsonResponse(true, 'Saved to database successfully', [
        'submission_id' => $submissionId,
        'files' => $savedFiles,
        'level' => $levelNum,
        'mode' => $mode,
    ]);
} catch (Throwable $e) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    http_response_code(500);
    jsonResponse(false, $e->getMessage());
}
