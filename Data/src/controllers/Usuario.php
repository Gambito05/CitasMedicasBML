<?php

namespace App\controllers;

use App\Models\User;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use Psr\Container\ContainerInterface;

class Usuario {
    private ContainerInterface $container;

    public function __construct(ContainerInterface $c) {
        $this->container = $c;
    }

    public function cambiarPassword(Request $request, Response $response, array $args): Response {
        $this->container->get('eloquent');
        $user = User::find($args['id'] ?? null);

        if ($user === null) {
            return $this->json($response, ['error' => 'Usuario no encontrado.'], 404);
        }

        $data = $request->getParsedBody();
        $data = is_array($data) ? $data : [];

        $currentPassword = (string) ($data['password_actual'] ?? '');
        $newPassword = (string) ($data['password_nueva'] ?? '');

        if (!password_verify($currentPassword, (string) $user->password)) {
            return $this->json($response, ['error' => 'La contraseña actual es incorrecta.'], 422);
        }

        if (mb_strlen($newPassword) < 8) {
            return $this->json($response, ['error' => 'La nueva contraseña debe tener al menos 8 caracteres.'], 422);
        }

        if ($currentPassword === $newPassword) {
            return $this->json($response, ['error' => 'La nueva contraseña debe ser distinta de la actual.'], 422);
        }

        $user->password = password_hash($newPassword, PASSWORD_DEFAULT);
        $user->save();

        return $this->json($response, ['message' => 'Contraseña actualizada exitosamente.'], 200);
    }

    public function reiniciarPassword(Request $request, Response $response, array $args): Response {
        $this->container->get('eloquent');
        $user = User::find($args['id'] ?? null);

        if ($user === null) {
            return $this->json($response, ['error' => 'Usuario no encontrado.'], 404);
        }

        $data = $request->getParsedBody();
        $data = is_array($data) ? $data : [];
        $newPassword = (string) ($data['password_nueva'] ?? '');

        if (mb_strlen($newPassword) < 8) {
            return $this->json($response, ['error' => 'La contraseña temporal debe tener al menos 8 caracteres.'], 422);
        }

        $user->password = password_hash($newPassword, PASSWORD_DEFAULT);
        $user->save();

        return $this->json($response, ['message' => 'Contraseña reseteada exitosamente.'], 200);
    }

    private function json(Response $response, array $payload, int $status): Response {
        $response->getBody()->write(json_encode(
            $payload,
            JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR
        ));

        return $response
            ->withHeader('Content-Type', 'application/json; charset=utf-8')
            ->withStatus($status);
    }
}