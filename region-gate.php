<?php
// Only REMOTE_ADDR supplied by the web server is trusted. Client headers cannot choose a country.
require_once __DIR__ . '/geo/maxmind/autoload.php';

function quickBibleCountry($address) {
    if (!filter_var($address, FILTER_VALIDATE_IP)) return null;
    // Normalize IPv4-mapped IPv6 so both address forms enforce the same rule.
    if (stripos($address, '::ffff:') === 0 && filter_var(substr($address, 7), FILTER_VALIDATE_IP, FILTER_FLAG_IPV4)) $address = substr($address, 7);
    $reader = new MaxMind\Db\Reader(__DIR__ . '/geo/dbip-country-lite.mmdb');
    try {
        $record = $reader->get($address);
        return isset($record['country']['iso_code']) ? $record['country']['iso_code'] : null;
    } finally {
        $reader->close();
    }
}

if (PHP_SAPI === 'cli' && defined('QUICKBIBLE_GEO_TEST')) return;

$asset = isset($_GET['asset']) && is_string($_GET['asset']) ? $_GET['asset'] : '';
$files = array('' => 'index.html', 'index.html' => 'index.html', 'kjv.xml' => 'kjv.xml', 'reader-store.js' => 'reader-store.js', 'sw.js' => 'sw.js');
if (!isset($files[$asset])) { http_response_code(404); exit; }
try {
    $country = quickBibleCountry(isset($_SERVER['REMOTE_ADDR']) ? $_SERVER['REMOTE_ADDR'] : '');
} catch (Throwable $error) {
    error_log('Quick Bible country lookup failed: ' . get_class($error));
    $country = null;
}
// An unknown country cannot receive the restricted release.
if (!$country || $country === 'GB') {
    http_response_code($country === 'GB' ? 451 : 503);
    header('Content-Type: text/html; charset=utf-8');
    header('Cache-Control: private, no-store');
    header('Vary: *');
    echo '<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Quick Bible</title><h1>Quick Bible</h1><p>';
    echo $country === 'GB' ? 'This release is not available in the United Kingdom.' : 'We could not verify your region. Please try again later.';
    echo '</p><p><a href="/privacy/#country">Privacy and data sources</a></p></html>';
    exit;
}
$file = $files[$asset];
$types = array('html' => 'text/html; charset=utf-8', 'xml' => 'application/xml; charset=utf-8', 'js' => 'application/javascript; charset=utf-8');
header('Content-Type: ' . $types[pathinfo($file, PATHINFO_EXTENSION)]);
// Shared intermediaries must never reuse an allowed country's response for UK requests.
header('Cache-Control: private, no-cache');
header('X-Content-Type-Options: nosniff');
header('X-QuickBible-Country: ' . $country);
if ($_SERVER['REQUEST_METHOD'] !== 'HEAD') readfile(__DIR__ . '/' . $file);
