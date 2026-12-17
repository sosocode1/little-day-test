<?php
// LITTLE DAY 업데이트 정보 (keylil.com/down/version.php)
// 같은 폴더의 version.json 을 그대로 돌려주면서, 다른 주소(GitHub Pages 등)의 게임도 읽을 수 있게 허용 헤더를 붙인다.
// 새 버전을 낼 때는 version.json 만 고치면 된다.
header('Access-Control-Allow-Origin: *');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-cache, no-store, must-revalidate');
$file = __DIR__ . '/version.json';
if (!is_file($file)) {
  http_response_code(404);
  echo '{"error":"version.json not found"}';
  exit;
}
readfile($file);
