<?php
/**
 * Export all submissions as XML (for reports / backup)
 */
header('Content-Type: application/xml; charset=utf-8');

require_once dirname(__DIR__) . '/lib/Database.php';

try {
    $pdo = Database::connection();
    $playerName = trim($_GET['player_name'] ?? '');

    $sql = 'SELECT s.* FROM submissions s';
    $params = [];
    if ($playerName !== '') {
        $sql .= ' WHERE s.player_name = ?';
        $params[] = $playerName;
    }
    $sql .= ' ORDER BY s.submitted_at DESC';

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $submissions = $stmt->fetchAll();

    $xml = new DOMDocument('1.0', 'UTF-8');
    $xml->formatOutput = true;
    $root = $xml->createElement('lovequest_export');
    $root->setAttribute('generated', date('c'));
    $xml->appendChild($root);

    $ansStmt = $pdo->prepare(
        'SELECT * FROM answers WHERE submission_id = ? ORDER BY question_index'
    );

    foreach ($submissions as $sub) {
        $subEl = $xml->createElement('submission');
        $subEl->setAttribute('id', (string) $sub['id']);
        $subEl->appendChild($xml->createElement('player_name', htmlspecialchars($sub['player_name'])));
        $subEl->appendChild($xml->createElement('mode', $sub['mode']));
        $subEl->appendChild($xml->createElement('level', (string) $sub['level_num']));
        $subEl->appendChild($xml->createElement('level_title', htmlspecialchars($sub['level_title'])));
        $subEl->appendChild($xml->createElement('submitted_at', $sub['submitted_at']));

        $answersEl = $xml->createElement('answers');
        $ansStmt->execute([$sub['id']]);
        foreach ($ansStmt->fetchAll() as $ans) {
            $aEl = $xml->createElement('answer');
            $aEl->setAttribute('index', (string) $ans['question_index']);
            $aEl->appendChild($xml->createElement('question', htmlspecialchars($ans['question_text'])));
            $aEl->appendChild($xml->createElement('type', $ans['answer_type']));
            if ($ans['answer_text']) {
                $aEl->appendChild($xml->createElement('text', htmlspecialchars($ans['answer_text'])));
            }
            if ($ans['file_path']) {
                $aEl->appendChild($xml->createElement('file_path', $ans['file_path']));
                $aEl->appendChild($xml->createElement('file_name', htmlspecialchars($ans['file_name'] ?? '')));
            }
            $answersEl->appendChild($aEl);
        }
        $subEl->appendChild($answersEl);
        $root->appendChild($subEl);
    }

    echo $xml->saveXML();
} catch (Throwable $e) {
    http_response_code(500);
    echo '<?xml version="1.0"?><error>' . htmlspecialchars($e->getMessage()) . '</error>';
}
