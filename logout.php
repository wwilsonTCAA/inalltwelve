<?php
require __DIR__ . '/app/bootstrap.php';
csrf_check();
$_SESSION = [];
session_destroy();
redirect('/');
