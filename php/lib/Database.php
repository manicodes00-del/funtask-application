<?php
/**
 * LoveQuest — reads config/database.xml and connects to MySQL via PDO
 */
class Database
{
    private static ?PDO $pdo = null;
    private static ?SimpleXMLElement $config = null;

    public static function getConfig(): SimpleXMLElement
    {
        if (self::$config === null) {
            $xmlPath = dirname(__DIR__, 2) . '/config/database.xml';
            if (!file_exists($xmlPath)) {
                throw new RuntimeException('database.xml not found at: ' . $xmlPath);
            }
            self::$config = simplexml_load_file($xmlPath);
            if (self::$config === false) {
                throw new RuntimeException('Invalid database.xml');
            }
        }
        return self::$config;
    }

    public static function connection(): PDO
    {
        if (self::$pdo === null) {
            $cfg = self::getConfig()->database;
            $host = (string) $cfg->host;
            $port = (string) $cfg->port;
            $name = (string) $cfg->name;
            $user = (string) $cfg->username;
            $pass = (string) $cfg->password;
            $charset = (string) $cfg->charset ?: 'utf8mb4';

            $dsn = "mysql:host={$host};port={$port};dbname={$name};charset={$charset}";
            self::$pdo = new PDO($dsn, $user, $pass, [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            ]);
        }
        return self::$pdo;
    }

    public static function uploadDir(): string
    {
        $cfg = self::getConfig();
        $folder = (string) $cfg->app->upload_folder;
        $path = dirname(__DIR__, 2) . '/' . trim($folder, '/');
        if (!is_dir($path)) {
            mkdir($path, 0755, true);
        }
        return $path . '/';
    }

    public static function maxUploadBytes(): int
    {
        $mb = (int) self::getConfig()->app->max_upload_mb;
        return ($mb > 0 ? $mb : 25) * 1024 * 1024;
    }
}
