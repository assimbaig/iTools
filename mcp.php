<?php
declare(strict_types=1);

const PROTOCOL_VERSIONS = ['2025-11-25', '2025-06-18'];

header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex');

function reply(array $body, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json');
    echo json_encode($body, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES);
    exit;
}
function rpcError($id, int $code, string $message, int $status = 200): void
{
    reply(['jsonrpc' => '2.0', 'id' => $id, 'error' => ['code' => $code, 'message' => $message]], $status);
}
function toolResult($id, array $data, bool $isError = false): void
{
    $text = $isError ? $data['message'] : json_encode($data, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES);
    $result = ['content' => [['type' => 'text', 'text' => $text]], 'isError' => $isError];
    if (!$isError) {
        $result['structuredContent'] = $data;
    }
    reply(['jsonrpc' => '2.0', 'id' => $id, 'result' => $result]);
}

// Streamable HTTP without sessions or SSE. Only the public tools below run.
$origin = $_SERVER['HTTP_ORIGIN'] ?? null;
if ($origin !== null && $origin !== 'https://itools.live') {
    rpcError(null, -32600, 'Origin is not allowed.', 403);
}
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    http_response_code(405);
    exit;
}
$type = strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0]));
if ($type !== 'application/json') {
    rpcError(null, -32600, 'Use application/json.', 415);
}
$version = $_SERVER['HTTP_MCP_PROTOCOL_VERSION'] ?? null;
if ($version !== null && !in_array($version, PROTOCOL_VERSIONS, true)) {
    rpcError(null, -32600, 'Unsupported MCP protocol version.', 400);
}

$body = file_get_contents('php://input', false, null, 0, 16385);
if ($body === false || strlen($body) > 16384) {
    rpcError(null, -32600, 'Request body exceeds the supported size.', 413);
}
try {
    $request = json_decode($body, false, 24, JSON_THROW_ON_ERROR);
} catch (JsonException $error) {
    rpcError(null, -32700, 'Invalid JSON.', 400);
}
if (!is_object($request) || ($request->jsonrpc ?? null) !== '2.0'
    || !is_string($request->method ?? null)
    || (isset($request->params) && !is_object($request->params))
    || (property_exists($request, 'id') && !is_int($request->id) && !is_string($request->id))) {
    rpcError(null, -32600, 'Invalid JSON-RPC request.', 400);
}
if (!property_exists($request, 'id')) {
    http_response_code(202);
    exit;
}
$id = $request->id;
$params = $request->params ?? (object) [];
$card = json_decode(file_get_contents(__DIR__ . '/.well-known/mcp/server-card.json'), false, 24, JSON_THROW_ON_ERROR);

switch ($request->method) {
    case 'initialize':
        if (!is_string($params->protocolVersion ?? null)
            || !is_object($params->capabilities ?? null)
            || !is_string($params->clientInfo->name ?? null)
            || !is_string($params->clientInfo->version ?? null)) {
            rpcError($id, -32602, 'Invalid initialization parameters.');
        }
        $requested = $params->protocolVersion;
        $result = [
            'protocolVersion' => in_array($requested, PROTOCOL_VERSIONS, true) ? $requested : PROTOCOL_VERSIONS[0],
            'serverInfo' => $card->serverInfo,
            'capabilities' => $card->capabilities
        ];
        break;
    case 'ping':
        $result = (object) [];
        break;
    case 'tools/list':
        $result = ['tools' => $card->tools];
        break;
    case 'tools/call':
        $args = $params->arguments ?? (object) [];
        if (!is_object($args)) {
            rpcError($id, -32602, 'Tool arguments must be an object.');
        }
        switch ($params->name ?? null) {
            case 'get_featured_itools':
                if (get_object_vars($args) !== []) {
                    toolResult($id, ['message' => 'This tool takes no arguments.'], true);
                }
                toolResult($id, ['links' => [
                    ['name' => 'Tool library', 'url' => 'https://itools.live/directory.html'],
                    ['name' => 'Construction BOQ Builder', 'url' => 'https://itools.live/boq.html'],
                    ['name' => 'Currency converter', 'url' => 'https://itools.live/directory.html#live-currency-converter'],
                    ['name' => 'Scanned PDF to text OCR', 'url' => 'https://itools.live/directory.html#scanned-pdf-to-text-ocr']
                ]]);
                break;
            case 'calculate_percentage':
                $percentage = $args->percentage ?? null;
                $value = $args->value ?? null;
                if (count(get_object_vars($args)) !== 2
                    || !(is_int($percentage) || is_float($percentage))
                    || !(is_int($value) || is_float($value))
                    || !is_finite((float) $percentage) || !is_finite((float) $value)) {
                    toolResult($id, ['message' => 'Supply percentage and value as finite numbers.'], true);
                }
                $answer = ($percentage / 100) * $value;
                if (!is_finite($answer)) {
                    toolResult($id, ['message' => 'Result exceeds the supported numeric range.'], true);
                }
                toolResult($id, ['result' => $answer]);
                break;
            default:
                rpcError($id, -32602, 'Unknown tool.');
        }
        break;
    default:
        rpcError($id, -32601, 'Unknown method.');
}

reply(['jsonrpc' => '2.0', 'id' => $id, 'result' => $result]);
