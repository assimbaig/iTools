<?php
declare(strict_types=1);

// Apache sends explicit Markdown requests here. Use exact accept weights so
// q=0 opt-outs and clients preferring HTML continue to receive HTML.
function quality(array $ranges, string $type): float
{
    [$major] = explode('/', $type, 2);
    return $ranges[$type] ?? $ranges[$major . '/*'] ?? $ranges['*/*'] ?? 0.0;
}

$ranges = [];
foreach (explode(',', $_SERVER['HTTP_ACCEPT'] ?? '') as $entry) {
    $params = array_map('trim', explode(';', strtolower($entry)));
    $type = array_shift($params);
    $weight = 1.0;
    foreach ($params as $param) {
        if (preg_match('/^q\s*=\s*(.*)$/', $param, $match)) {
            $weight = preg_match('/^(?:0(?:\.[0-9]{0,3})?|1(?:\.0{0,3})?)$/D', $match[1])
                ? (float) $match[1] : 0.0;
            break;
        }
    }
    $ranges[$type] = max($ranges[$type] ?? 0.0, $weight);
}

$markdown = $ranges['text/markdown'] ?? 0.0;
$html = quality($ranges, 'text/html');
if ($markdown <= 0 && $html <= 0) {
    http_response_code(406);
    exit;
}

$useMarkdown = $markdown > 0 && $markdown >= $html;
header('Content-Type: ' . ($useMarkdown ? 'text/markdown' : 'text/html') . '; charset=utf-8');
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'HEAD') {
    readfile(__DIR__ . ($useMarkdown ? '/index.md' : '/index.html'));
}
