<?php
// The logged-in person's profile picture, for the account menu. Set on /settings.php. Only your own picture is served.
require __DIR__ . '/../app/bootstrap.php';
$u = real_user();
$img = $u['avatar'] ?? null;
$info = $img ? @getimagesizefromstring($img) : false;
if (!$info || !in_array($info['mime'], ['image/jpeg', 'image/png', 'image/webp'], true)) { http_response_code(404); exit; }
header('Content-Type: ' . $info['mime']);
header('X-Content-Type-Options: nosniff');
header('Cache-Control: private, max-age=31536000, immutable');   // the URL carries ?v=<time it was set>
header('Content-Length: ' . strlen($img));
echo $img;
