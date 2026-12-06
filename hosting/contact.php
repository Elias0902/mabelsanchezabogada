<?php
declare(strict_types=1);

use PHPMailer\PHPMailer\PHPMailer;

ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function respond(int $status, bool $ok): never
{
    http_response_code($status);
    echo $ok ? '{"ok":true}' : '{"ok":false}';
    exit;
}

function setting(array $config, string $key, string $default = ''): string
{
    $value = getenv('MABEL_CONTACT_' . strtoupper($key));
    if ($value !== false) {
        return $value;
    }

    $value = $config[$key] ?? $default;
    return is_string($value) ? $value : $default;
}

function privateFile(string $path, string $documentRoot): ?string
{
    $resolved = realpath($path);
    if ($resolved === false || !is_file($resolved)) {
        return null;
    }

    $compare = PHP_OS_FAMILY === 'Windows' ? strtolower($resolved) : $resolved;
    $root = PHP_OS_FAMILY === 'Windows' ? strtolower($documentRoot) : $documentRoot;
    return str_starts_with($compare, rtrim($root, DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR)
        ? null
        : $resolved;
}

function requestOrigin(): string
{
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origin !== '') {
        return $origin;
    }

    $referer = parse_url($_SERVER['HTTP_REFERER'] ?? '');
    if (!isset($referer['scheme'], $referer['host']) || isset($referer['user']) || isset($referer['pass'])) {
        return '';
    }

    $port = isset($referer['port']) ? ':' . $referer['port'] : '';
    return $referer['scheme'] . '://' . $referer['host'] . $port;
}

function field(string $name): string
{
    $value = $_POST[$name] ?? '';
    if (!is_string($value)) {
        respond(422, false);
    }

    return trim($value);
}

function allowSubmission(string $file, string $client): bool
{
    $previousMask = umask(0077);
    $handle = @fopen($file, 'c+');
    umask($previousMask);
    if ($handle === false) {
        throw new RuntimeException('Rate limit storage unavailable');
    }

    try {
        if (!flock($handle, LOCK_EX)) {
            throw new RuntimeException('Rate limit storage unavailable');
        }

        $state = json_decode(stream_get_contents($handle, 400000) ?: '{}', true);
        $key = $state['key'] ?? bin2hex(random_bytes(32));
        $now = time();
        $clients = array_filter(
            $state['clients'] ?? [],
            static fn ($visit) => $visit['until'] > $now
        );
        $clientKey = hash_hmac('sha256', $client, $key);
        $visit = $clients[$clientKey] ?? ['until' => $now + 600, 'count' => 0];
        if ($visit['count'] >= 6 || (count($clients) >= 3000 && !isset($clients[$clientKey]))) {
            return false;
        }

        $visit['count']++;
        $clients[$clientKey] = $visit;
        $json = json_encode(['key' => $key, 'clients' => $clients], JSON_THROW_ON_ERROR);
        rewind($handle);
        if (!ftruncate($handle, 0) || fwrite($handle, $json) !== strlen($json) || !fflush($handle)) {
            throw new RuntimeException('Rate limit storage unavailable');
        }

        return true;
    } finally {
        fclose($handle);
    }
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    respond(405, false);
}

$fetchSite = $_SERVER['HTTP_SEC_FETCH_SITE'] ?? '';
$origin = requestOrigin();
if ($origin === '' || ($fetchSite !== '' && !in_array($fetchSite, ['same-origin', 'none'], true))) {
    respond(403, false);
}

if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 32768) {
    respond(413, false);
}

$contentType = strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '', 2)[0]));
if (!in_array($contentType, ['application/x-www-form-urlencoded', 'multipart/form-data'], true)) {
    respond(415, false);
}
if ($_FILES !== []) {
    respond(422, false);
}

try {
    $documentRoot = realpath($_SERVER['DOCUMENT_ROOT'] ?? '');
    if ($documentRoot === false || dirname($documentRoot) === $documentRoot) {
        respond(503, false);
    }

    $privateDirectory = dirname($documentRoot);
    $requestedConfig = getenv('MABEL_CONTACT_CONFIG');
    $defaultConfig = $privateDirectory . '/mabel-contact-config.php';
    $config = [];
    if ($requestedConfig !== false || is_file($defaultConfig)) {
        $configFile = privateFile($requestedConfig ?: $defaultConfig, $documentRoot);
        if ($configFile === null) {
            respond(503, false);
        }
        $config = require $configFile;
        if (!is_array($config)) {
            respond(503, false);
        }
    }

    $allowedOrigin = setting($config, 'origin');
    if (preg_match('~\Ahttps://[a-z0-9.-]+(?::[0-9]{1,5})?\z~i', $allowedOrigin) !== 1) {
        respond(503, false);
    }
    if ($origin !== $allowedOrigin) {
        respond(403, false);
    }

    if (field('website') !== '') {
        respond(200, true);
    }

    $name = field('nombre');
    $email = field('correo');
    $topic = field('tema');
    $message = field('mensaje');
    $topics = [
        'extranjeria' => 'Extranjería',
        'familia' => 'Familia',
        'herencias' => 'Herencias',
        'civil' => 'Derecho civil',
        'agencias' => 'Colaboración con agencias',
        'otro' => 'Otro asunto',
    ];

    if (
        preg_match('/\A[^\x00-\x1f\x7f]{1,100}\z/u', $name) !== 1
        || strlen($email) > 150
        || !filter_var($email, FILTER_VALIDATE_EMAIL)
        || !isset($topics[$topic])
        || preg_match('/\A[^\x00-\x08\x0b\x0c\x0e-\x1f\x7f]{1,1500}\z/u', $message) !== 1
    ) {
        respond(422, false);
    }

    $autoload = privateFile(
        setting($config, 'autoload', $privateDirectory . '/mabel-mailer/vendor/autoload.php'),
        $documentRoot
    );
    $host = setting($config, 'smtp_host', 'smtp.hostinger.com');
    $port = filter_var(setting($config, 'smtp_port', '465'), FILTER_VALIDATE_INT, [
        'options' => ['min_range' => 1, 'max_range' => 65535],
    ]);
    $encryption = setting($config, 'smtp_encryption', 'smtps');
    $username = setting($config, 'smtp_user');
    $password = setting($config, 'smtp_password');
    $from = setting($config, 'from', $username);
    $recipient = setting($config, 'to');

    if (
        $autoload === null || $port === false || $password === ''
        || preg_match('/\A[a-z0-9.-]+\z/i', $host) !== 1
        || !in_array($encryption, ['smtps', 'starttls'], true)
        || !filter_var($username, FILTER_VALIDATE_EMAIL)
        || !filter_var($from, FILTER_VALIDATE_EMAIL)
        || !filter_var($recipient, FILTER_VALIDATE_EMAIL)
    ) {
        respond(503, false);
    }

    $rateFile = $privateDirectory . '/mabel-contact-rate-' . substr(hash('sha256', $allowedOrigin), 0, 12) . '.json';
    if (!allowSubmission($rateFile, $_SERVER['REMOTE_ADDR'] ?? 'unknown')) {
        header('Retry-After: 600');
        respond(429, false);
    }

    require_once $autoload;
    $mailer = new PHPMailer(true);
    $mailer->isSMTP();
    $mailer->Host = $host;
    $mailer->Port = $port;
    $mailer->SMTPSecure = $encryption === 'smtps' ? PHPMailer::ENCRYPTION_SMTPS : PHPMailer::ENCRYPTION_STARTTLS;
    $mailer->SMTPAuth = true;
    $mailer->Username = $username;
    $mailer->Password = $password;
    $mailer->Timeout = 12;
    $mailer->SMTPDebug = 0;
    $mailer->CharSet = PHPMailer::CHARSET_UTF8;
    $mailer->setFrom($from, 'Contacto web');
    $mailer->addAddress($recipient);
    $mailer->addReplyTo($email, $name);
    $mailer->Subject = 'Consulta web - ' . $topics[$topic];
    $mailer->Body = "Nombre: {$name}\nCorreo: {$email}\nTema: {$topics[$topic]}\n\n{$message}";

    $sent = $mailer->send();
    respond($sent ? 200 : 503, $sent);
} catch (Throwable) {
    respond(503, false);
}
