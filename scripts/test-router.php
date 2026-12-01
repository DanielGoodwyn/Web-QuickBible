<?php
// Development server only. Never uploaded to production.
if (PHP_SAPI !== 'cli-server') { http_response_code(404); exit; }
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if (strpos($path, '/geo/') === 0) { http_response_code(403); exit; }
if (in_array($path, array('/', '/index.html', '/kjv.xml', '/reader-store.js', '/sw.js'), true)) {
    $_SERVER['REMOTE_ADDR'] = getenv('QUICKBIBLE_TEST_ADDRESS') ?: '8.8.8.8';
    $_GET['asset'] = ltrim($path, '/');
    require dirname(__DIR__) . '/region-gate.php';
    return true;
}
return false;
