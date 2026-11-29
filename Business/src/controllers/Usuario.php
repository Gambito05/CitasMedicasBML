<?php
declare(strict_types=1);

namespace App\controllers;

use App\Services\DataService;
use App\Validators\UsuarioValidator;
use GuzzleHttp\Exception\ConnectException;
use GuzzleHttp\Exception\RequestException;
use Psr\Container\ContainerInterface;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

final class Usuario {
    public function __construct(private ContainerInterface $container) {}

    public function cambiarPassword(Request $request, Response $response, array $args): Response {
        $claims = $this->getClaims($request);
        $targetId = isset($args['id']) ? (int) $args['id'] : $claims['sub'];

        if ($targetId < 1 || $claims['sub'] !== $targetId) {
            return $this->json($response, ['error' => 'Solo puede cambiar su propia contraseña.'], 403);
        }

        try {
            $request->getBody()->rewind();
            $body = (string) $request->getBody();
            $data = json_decode($body, true);

            if (!is_array($data) || json_last_error() !== JSON_ERROR_NONE) {
                return $this->json($response, ['errors' => ['body' => 'Debe enviar un objeto JSON válido.']], 422);
            }

            $errors = (new UsuarioValidator())->validateCambioPassword($data);
            if ($errors !== []) {
                return $this->json($response, ['errors' => $errors], 422);
            }

            $dataService = $this->container->get(DataService::class);
            $upstream = $dataService->patch('usuarios/password/' . $targetId, json_encode($data, JSON_THROW_ON_ERROR));
            return $this->proxy($response, $upstream);
        } catch (ConnectException) {
            return $this->json($response, ['error' => 'El servicio de datos no está disponible.'], 502);
        } catch (RequestException) {
            return $this->json($response, ['error' => 'No se pudo consultar el servicio de datos.'], 502);
        }
    }

    public function reiniciarPassword(Request $request, Response $response, array $args): Response {
        $claims = $this->getClaims($request);
        if ($claims['rol_id'] !== 1) {
            return $this->json($response, ['error' => 'Solo un administrador puede reiniciar contraseñas.'], 403);
        }

        $targetId = (int) ($args['id'] ?? 0);
        if ($targetId < 1) {
            return $this->json($response, ['errors' => ['id' => 'El ID de usuario debe ser un entero positivo.']], 422);
        }

        try {
            $request->getBody()->rewind();
            $body = (string) $request->getBody();
            $data = json_decode($body, true);

            if (!is_array($data) || json_last_error() !== JSON_ERROR_NONE) {
                return $this->json($response, ['errors' => ['body' => 'Debe enviar un objeto JSON válido.']], 422);
            }

            $errors = (new UsuarioValidator())->validateResetPassword($data);
            if ($errors !== []) {
                return $this->json($response, ['errors' => $errors], 422);
            }

            $dataService = $this->container->get(DataService::class);
            $upstream = $dataService->patch('usuarios/reset-password/' . $targetId, json_encode($data, JSON_THROW_ON_ERROR));
            return $this->proxy($response, $upstream);
        } catch (ConnectException) {
            return $this->json($response, ['error' => 'El servicio de datos no está disponible.'], 502);
        } catch (RequestException) {
            return $this->json($response, ['error' => 'No se pudo consultar el servicio de datos.'], 502);
        }
    }

    private function getClaims(Request $request): array {
        $token = $request->getAttribute('token');
        $sub = 0;
        $rolId = 0;

        if (is_object($token)) {
            $sub = (int) ($token->sub ?? 0);
            $rolId = (int) ($token->rol_id ?? 0);
        } elseif (is_array($token)) {
            $sub = (int) ($token['sub'] ?? 0);
            $rolId = (int) ($token['rol_id'] ?? 0);
        }

        return ['sub' => $sub, 'rol_id' => $rolId];
    }

    private function proxy(Response $response, Response $upstream): Response {
        $response->getBody()->write((string) $upstream->getBody());
        $contentType = $upstream->getHeaderLine('Content-Type');
        if ($contentType === '') {
            $contentType = 'application/json; charset=utf-8';
        }

        return $response
            ->withHeader('Content-Type', $contentType)
            ->withStatus($upstream->getStatusCode());
    }

    private function json(Response $response, array $payload, int $status): Response {
        $response->getBody()->write(json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR));
        return $response
            ->withHeader('Content-Type', 'application/json; charset=utf-8')
            ->withStatus($status);
    }
}