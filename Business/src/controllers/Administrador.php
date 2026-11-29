<?php
declare(strict_types=1);

namespace App\controllers;

use App\Services\DataService;
use App\Validators\AdministradorValidator;
use GuzzleHttp\Exception\ConnectException;
use GuzzleHttp\Exception\RequestException;
use Psr\Container\ContainerInterface;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

final class Administrador {
    public function __construct(private ContainerInterface $container) {}

    public function read(Request $request, Response $response, array $args): Response {
        if (!$this->esAdmin($request)) {
            return $this->json($response, ['error' => 'Acceso denegado.'], 403);
        }

        try {
            $dataService = $this->container->get(DataService::class);
            $path = 'administradores';
            if (isset($args['id'])) {
                $path = 'administradores/' . rawurlencode($args['id']);
            }

            $upstream = $dataService->get($path);
            return $this->proxy($response, $upstream);
        } catch (ConnectException) {
            return $this->json($response, ['error' => 'El servicio de datos no está disponible.'], 502);
        } catch (RequestException) {
            return $this->json($response, ['error' => 'No se pudo consultar el servicio de datos.'], 502);
        }
    }

    public function filter(Request $request, Response $response, array $args): Response {
        if (!$this->esAdmin($request)) {
            return $this->json($response, ['error' => 'Acceso denegado.'], 403);
        }

        try {
            $dataService = $this->container->get(DataService::class);
            $path = 'administradores/filter/' . rawurlencode($args['offset']) . '/' . rawurlencode($args['limit']);

            $upstream = $dataService->get($path, $request->getQueryParams());
            return $this->proxy($response, $upstream);
        } catch (ConnectException) {
            return $this->json($response, ['error' => 'El servicio de datos no está disponible.'], 502);
        } catch (RequestException) {
            return $this->json($response, ['error' => 'No se pudo consultar el servicio de datos.'], 502);
        }
    }

    public function create(Request $request, Response $response, array $args): Response {
        if (!$this->esAdmin($request)) {
            return $this->json($response, ['error' => 'Acceso denegado.'], 403);
        }

        try {
            $request->getBody()->rewind();
            $body = (string) $request->getBody();
            $data = json_decode($body, true);

            if (!is_array($data) || json_last_error() !== JSON_ERROR_NONE) {
                return $this->json($response, ['errors' => ['body' => 'Debe enviar un objeto JSON válido.']], 422);
            }

            $errors = (new AdministradorValidator())->validate($data);
            if ($errors !== []) {
                return $this->json($response, ['errors' => $errors], 422);
            }

            $dataService = $this->container->get(DataService::class);
            $upstream = $dataService->post('administradores', json_encode($data, JSON_THROW_ON_ERROR));
            return $this->proxy($response, $upstream);
        } catch (ConnectException) {
            return $this->json($response, ['error' => 'El servicio de datos no está disponible.'], 502);
        } catch (RequestException) {
            return $this->json($response, ['error' => 'No se pudo consultar el servicio de datos.'], 502);
        }
    }

    public function update(Request $request, Response $response, array $args): Response {
        if (!$this->esAdmin($request)) {
            return $this->json($response, ['error' => 'Acceso denegado.'], 403);
        }

        try {
            $request->getBody()->rewind();
            $body = (string) $request->getBody();
            $data = json_decode($body, true);

            if (!is_array($data) || json_last_error() !== JSON_ERROR_NONE) {
                return $this->json($response, ['errors' => ['body' => 'Debe enviar un objeto JSON válido.']], 422);
            }

            $errors = (new AdministradorValidator())->validateUpdate($data);
            if ($errors !== []) {
                return $this->json($response, ['errors' => $errors], 422);
            }

            $dataService = $this->container->get(DataService::class);
            $upstream = $dataService->put('administradores/' . rawurlencode($args['id']), json_encode($data, JSON_THROW_ON_ERROR));
            return $this->proxy($response, $upstream);
        } catch (ConnectException) {
            return $this->json($response, ['error' => 'El servicio de datos no está disponible.'], 502);
        } catch (RequestException) {
            return $this->json($response, ['error' => 'No se pudo consultar el servicio de datos.'], 502);
        }
    }

    public function delete(Request $request, Response $response, array $args): Response {
        if (!$this->esAdmin($request)) {
            return $this->json($response, ['error' => 'Acceso denegado.'], 403);
        }

        try {
            $token = $request->getAttribute('token');
            $currentUserId = 0;
            if (is_object($token) && isset($token->sub)) {
                $currentUserId = (int) $token->sub;
            } elseif (is_array($token) && isset($token['sub'])) {
                $currentUserId = (int) $token['sub'];
            }

            $dataService = $this->container->get(DataService::class);
            $path = 'administradores/' . rawurlencode($args['id']) . '?current_user_id=' . $currentUserId;
            $upstream = $dataService->delete($path);
            return $this->proxy($response, $upstream);
        } catch (ConnectException) {
            return $this->json($response, ['error' => 'El servicio de datos no está disponible.'], 502);
        } catch (RequestException) {
            return $this->json($response, ['error' => 'No se pudo consultar el servicio de datos.'], 502);
        }
    }

    private function esAdmin(Request $request): bool {
        $token = $request->getAttribute('token');
        $rolId = 0;
        if (is_object($token) && isset($token->rol_id)) {
            $rolId = (int) $token->rol_id;
        } elseif (is_array($token) && isset($token['rol_id'])) {
            $rolId = (int) $token['rol_id'];
        }

        return $rolId === 1;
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