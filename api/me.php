<?php
// Tells a static page (index.html) and the fretboard map whether the visitor is logged in and whether they are a site
// admin, so they can show the account menu (assets/account-menu.js) and the Admin link; and whether they may share
// play-along timings (teachers and admins). The menu fields come from menu_info() in app/bootstrap.php.
require __DIR__ . '/../app/bootstrap.php';
header('Content-Type: application/json');
header('Cache-Control: private, no-store');
$u = current_user();
echo json_encode(['in' => (bool)$u, 'admin' => is_admin($u),
  'teacher' => $u && is_approved($u) && ($u['role'] ?? '') === 'teacher', 'menu' => menu_info()], JSON_UNESCAPED_UNICODE);
