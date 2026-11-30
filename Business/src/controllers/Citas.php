<?php

declare(strict_types=1);

namespace App\controllers;

use App\Services\DataService;
use App\Validators\CitasValidator;
use GuzzleHttp\Exception\ConnectException;
use GuzzleHttp\Exception\RequestException;
use Psr\Container\ContainerInterface;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

final class Citas {
    public function __construct(private ContainerInterface $container) {}

    public function readPaciente(Request $request, Response $response, array $args): Response {
       $claims = $this->getClaims($request);
        if ($claims['rol_id'] === 2) {
            return $this->json($response, ['error' => 'Acceso denegado.'], 403);
        }
        return $this->readById($request, $response, $args['id'] ?? null, 'paciente_id', 'citas/paciente/', 3);
    }

    public function readMedico(Request $request, Response $response, array $args): Response {
        $claims = $this->getClaims($request);
        if ($claims['rol_id'] === 3) {
            return $this->json($response, ['error' => 'Acceso denegado.'], 403);
        }
        return $this->readById($request, $response, $args['id'] ?? null, 'medico_id', 'citas/medico/', 2);
    }

    public function read(Request $request, Response $response, array $args): Response {
        return $this->readById($request, $response, $args['id'] ?? null, 'id', 'citas/');
    }

    public function filter(Request $request, Response $response, array $args): Response {
        if ($this->getClaims($request)['rol_id'] !== 1) {
            return $this->json($response, ['error' => 'Solo un administrador puede listar todas las citas.'], 403);
        }    

        try {
            $dataService = $this->container->get(DataService::class);
            $path = 'citas/filter/' . rawurlencode($args['offset']) . '/' . rawurlencode($args['limit']);

            $upstream = $dataService->get($path, $request->getQueryParams());
            return $this->proxyResponse($response, $upstream);
        } catch (ConnectException) {
            return $this->json($response, ['error' => 'El servicio de datos no está disponible.'], 502);
        } catch (RequestException) {
            return $this->json($response, ['error' => 'No se pudo consultar el servicio de datos.'], 502);
        }
    }

    public function create(Request $request, Response $response, array $args): Response {
        if ($this->getClaims($request)['rol_id'] !== 1) {
            return $this->json($response, ['error' => 'Solo un administrador puede realizar esta acción.'], 403);
        }

        $body = $this->readBody($request);
        $data = json_decode($body, true);
        if (!is_array($data) || json_last_error() !== JSON_ERROR_NONE) {
            return $this->json($response, ['errors' => ['body' => 'Debe enviar un objeto JSON válido.']], 422);
        }

        $errors = (new CitasValidator())->validateCreate($data);
        if ($errors !== []) {
            return $this->json($response, ['errors' => $errors], 422);
        }
        $body = json_encode($this->normalize($data), JSON_THROW_ON_ERROR);

        try {
            $upstream = $this->container->get(DataService::class)->post('citas', $body);
            return $this->proxyResponse($response, $upstream);
        } catch (ConnectException) {
            return $this->json($response, ['error' => 'El servicio de datos no está disponible.'], 502);
        } catch (RequestException) {
            return $this->json($response, ['error' => 'No se pudo consultar el servicio de datos.'], 502);
        }
    }

    public function update(Request $request, Response $response, array $args): Response {
        if ($this->getClaims($request)['rol_id'] !== 1) {
            return $this->json($response, ['error' => 'Solo un administrador puede realizar esta acción.'], 403);
        }

        $validator = new CitasValidator();
        $id = $args['id'] ?? null;
        $idErrors = $validator->validateId($id);
        if ($idErrors !== []) {
            return $this->json($response, ['errors' => $idErrors], 422);
        }

        $body = $this->readBody($request);
        $data = json_decode($body, true);
        if (!is_array($data) || json_last_error() !== JSON_ERROR_NONE) {
            return $this->json($response, ['errors' => ['body' => 'Debe enviar un objeto JSON válido.']], 422);
        }

        $errors = $validator->validateUpdate($data);
        if ($errors !== []) {
            return $this->json($response, ['errors' => $errors], 422);
        }
        $body = json_encode($this->normalize($data), JSON_THROW_ON_ERROR);

        try {
            $upstream = $this->container->get(DataService::class)->put('citas/' . rawurlencode((string) $id), $body);
            return $this->proxyResponse($response, $upstream);
        } catch (ConnectException) {
            return $this->json($response, ['error' => 'El servicio de datos no está disponible.'], 502);
        } catch (RequestException) {
            return $this->json($response, ['error' => 'No se pudo consultar el servicio de datos.'], 502);
        }
    }

    public function readByUsuario(Request $request, Response $response, array $args): Response {
        $rolId = $args['rolId'] ?? null;
        $usuarioId = $args['usuarioId'] ?? null;

        $validator = new CitasValidator();
        $rolErrors = $validator->validateId($rolId, 'rol_id');
        if ($rolErrors !== []) {
            return $this->json($response, ['errors' => $rolErrors], 422);
        }
        $userErrors = $validator->validateId($usuarioId, 'usuario_id');
        if ($userErrors !== []) {
            return $this->json($response, ['errors' => $userErrors], 422);
        }

        $claims = $this->getClaims($request);
        if ($claims['rol_id'] !== 1 && ($claims['rol_id'] !== (int) $rolId || $claims['sub'] !== (int) $usuarioId)) {
            return $this->json($response, ['error' => 'Solo puede consultar sus propias citas.'], 403);
        }

        try {
            $path = 'citas/usuario/' . rawurlencode((string) $rolId) . '/' . rawurlencode((string) $usuarioId);
            $upstream = $this->container->get(DataService::class)->get($path);
            return $this->proxyResponse($response, $upstream);
        } catch (ConnectException) {
            return $this->json($response, ['error' => 'El servicio de datos no está disponible.'], 502);
        } catch (RequestException) {
            return $this->json($response, ['error' => 'No se pudo consultar el servicio de datos.'], 502);
        }
    }

    public function cancel(Request $request, Response $response, array $args): Response
    {
        $validator = new CitasValidator();
        $id = $args['id'] ?? null;
        $idErrors = $validator->validateId($id);
        if ($idErrors !== []) {
            return $this->json($response, ['errors' => $idErrors], 422);
        }

        $claims = $this->getClaims($request);
        if ($claims['rol_id'] === 2) {
            return $this->json($response, ['error' => 'Un médico no puede cancelar citas por esta vía.'], 403);
        }

        try {
            $dataService = $this->container->get(DataService::class);
            $citaResp = $dataService->get('citas/' . rawurlencode((string) $id));
            if ($citaResp->getStatusCode() !== 200) {
                return $this->proxyResponse($response, $citaResp);
            }

            $rawCita = json_decode((string) $citaResp->getBody(), true);
            $cita = is_array($rawCita) ? ($rawCita['data'] ?? $rawCita) : null;
            if (!is_array($cita)) {
                return $this->json($response, ['error' => 'No se pudo leer la información de la cita.'], 502);
            }

            if ($claims['rol_id'] === 3) {
                $pacienteResp = $dataService->get('pacientes/' . (int) ($cita['paciente_id'] ?? 0));
                $rawPaciente = json_decode((string) $pacienteResp->getBody(), true);
                $paciente = is_array($rawPaciente) ? ($rawPaciente['data'] ?? $rawPaciente) : null;
                if (!is_array($paciente) || (int) ($paciente['usuario_id'] ?? 0) !== $claims['sub']) {
                    return $this->json($response, ['error' => 'Solo puede cancelar sus propias citas.'], 403);
                }

                $horasMin = $this->container->get('config')->horas_min_cancelacion;
                $fechaCita = new \DateTimeImmutable((string) $cita['fecha_hora']);
                $ahora = new \DateTimeImmutable('now');
                $segundosRestantes = $fechaCita->getTimestamp() - $ahora->getTimestamp();

                if ($segundosRestantes < ($horasMin * 3600)) {
                    return $this->json($response, [
                        'error' => 'Las citas solo pueden cancelarse con al menos ' . $horasMin . ' horas de anticipación.'
                    ], 422);
                }
            }

            $upstream = $dataService->patch('citas/cancel/' . rawurlencode((string) $id));
            return $this->proxyResponse($response, $upstream);
        } catch (ConnectException) {
            return $this->json($response, ['error' => 'El servicio de datos no está disponible.'], 502);
        } catch (RequestException) {
            return $this->json($response, ['error' => 'No se pudo consultar el servicio de datos.'], 502);
        }
    }

    public function updateEstado(Request $request, Response $response, array $args): Response
    {
        $claims = $this->getClaims($request);
        if ($claims['rol_id'] === 3) {
            return $this->json($response, ['error' => 'Un paciente no puede cambiar el estado de la cita.'], 403);
        }

        $validator = new CitasValidator();
        $id = $args['id'] ?? null;
        $idErrors = $validator->validateId($id);
        if ($idErrors !== []) {
            return $this->json($response, ['errors' => $idErrors], 422);
        }

        $body = $this->readBody($request);
        $data = json_decode($body, true);
        if (!is_array($data) || json_last_error() !== JSON_ERROR_NONE) {
            return $this->json($response, ['errors' => ['body' => 'Debe enviar un objeto JSON válido.']], 422);
        }

        $errors = $validator->validateEstado($data);
        if ($errors !== []) {
            return $this->json($response, ['errors' => $errors], 422);
        }

        if ($claims['rol_id'] === 2) {
            if (($data['estado'] ?? '') !== 'Completada') {
                return $this->json($response, ['error' => 'Un médico solo puede marcar citas como Completada.'], 403);
            }
            $citaResp = $this->container->get(DataService::class)->get('citas/' . rawurlencode((string) $id));
            if ($citaResp->getStatusCode() !== 200) {
                return $this->proxyResponse($response, $citaResp);
            }
            $rawCita = json_decode((string) $citaResp->getBody(), true);
            $cita = is_array($rawCita) ? ($rawCita['data'] ?? $rawCita) : null;
            if (!is_array($cita) || (int) ($cita['medico_usuario_id'] ?? 0) !== $claims['sub']) {
                return $this->json($response, ['error' => 'Solo puede marcar como atendidas sus propias citas.'], 403);
            }
        }

        try {
            $dataService = $this->container->get(DataService::class);
            $upstream = $dataService->patch('citas/estado/' . rawurlencode((string) $id), json_encode($data, JSON_THROW_ON_ERROR));
            return $this->proxyResponse($response, $upstream);
        } catch (ConnectException) {
            return $this->json($response, ['error' => 'El servicio de datos no está disponible.'], 502);
        } catch (RequestException) {
            return $this->json($response, ['error' => 'No se pudo consultar el servicio de datos.'], 502);
        }
    }

    public function delete(Request $request, Response $response, array $args): Response
    {
        $claims = $this->getClaims($request);
        if ($claims['rol_id'] !== 1) {
            return $this->json($response, ['error' => 'Solo un administrador puede eliminar citas.'], 403);
        }

        $validator = new CitasValidator();
        $id = $args['id'] ?? null;
        $idErrors = $validator->validateId($id);
        if ($idErrors !== []) {
            return $this->json($response, ['errors' => $idErrors], 422);
        }

        try {
            $dataService = $this->container->get(DataService::class);
            $upstream = $dataService->delete('citas/' . rawurlencode((string) $id));
            return $this->proxyResponse($response, $upstream);
        } catch (ConnectException) {
            return $this->json($response, ['error' => 'El servicio de datos no está disponible.'], 502);
        } catch (RequestException) {
            return $this->json($response, ['error' => 'No se pudo consultar el servicio de datos.'], 502);
        }
    }

    public function misCitas(Request $request, Response $response, array $args): Response {
        $claims = $this->getClaims($request);
        if (!in_array($claims['rol_id'], [2, 3], true)) {
            return $this->json($response, ['error' => 'Solo médicos o pacientes pueden consultar sus citas por esta ruta.'], 403);
        }

        try {
            $path = 'citas/usuario/' . $claims['rol_id'] . '/' . $claims['sub'];
            $upstream = $this->container->get(DataService::class)->get($path);
            return $this->proxyResponse($response, $upstream);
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

    private function readById(Request $request, Response $response, mixed $id, string $field, string $path, ?int $rolPropietario = null): Response {
        $errors = (new CitasValidator())->validateId($id, $field);
        if ($errors !== []) {
            return $this->json($response, ['errors' => $errors], 422);
        }

        try {
            $upstream = $this->container->get(DataService::class)->get($path . rawurlencode((string) $id));
            $claims = $this->getClaims($request);

            if ($rolPropietario !== null && $claims['rol_id'] === $rolPropietario && $upstream->getStatusCode() === 200) {
                $rawBody = json_decode((string) $upstream->getBody(), true);
                $body = is_array($rawBody) ? ($rawBody['data'] ?? $rawBody) : null;
                if (!is_array($body) || (int) ($body['usuario_id'] ?? 0) !== $claims['sub']) {
                    return $this->json($response, ['error' => 'Solo puede consultar sus propias citas.'], 403);
                }
                return $this->json($response, $body, 200);
            }

            return $this->proxyResponse($response, $upstream);
        } catch (ConnectException) {
            return $this->json($response, ['error' => 'El servicio de datos no está disponible.'], 502);
        } catch (RequestException) {
            return $this->json($response, ['error' => 'No se pudo consultar el servicio de datos.'], 502);
        }
    }

    private function readBody(Request $request): string {
        $request->getBody()->rewind();
        return (string) $request->getBody();
    }

    private function normalize(array $data): array {
        foreach (['paciente_id', 'medico_id'] as $field) {
            if (array_key_exists($field, $data)) {
                $data[$field] = (int) $data[$field];
            }
        }

        if (array_key_exists('fecha_hora', $data)) {
            $data['fecha_hora'] = trim($data['fecha_hora']);
        }
        if (isset($data['motivo'])) {
            $data['motivo'] = trim($data['motivo']);
            if ($data['motivo'] === '') {
                $data['motivo'] = null;
            }
        }

        return $data;
    }

    private function proxyResponse(Response $response, Response $upstream): Response {
        $response->getBody()->write((string) $upstream->getBody());
        return $response
            ->withHeader('Content-Type', $upstream->getHeaderLine('Content-Type') ?: 'application/json; charset=utf-8')
            ->withStatus($upstream->getStatusCode());
    }

    private function json(Response $response, array $payload, int $status): Response {
        $response->getBody()->write(json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR));
        return $response
            ->withHeader('Content-Type', 'application/json; charset=utf-8')
            ->withStatus($status);
    }
}