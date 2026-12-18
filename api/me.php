<?php
// Tells a static page (index.html) whether the visitor is logged in and whether they are a site admin,
// so it can show Account instead of Log in, and the Admin link. Nothing else.
require __DIR__ . '/../app/bootstrap.php';
header('Content-Type: application/json');
header('Cache-Control: private, no-store');
$u = current_user();
echo json_encode(['in' => (bool)$u, 'admin' => is_admin($u)]);
