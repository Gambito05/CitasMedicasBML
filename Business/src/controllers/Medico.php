<?php
namespace App\controllers;

use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use Psr\Container\ContainerInterface;
use App\Services\DataService;
use GuzzleHttp\Exception\ConnectException;
use GuzzleHttp\Exception\RequestException;
use App\Validators\MedicoValidator;


class Medico {

    public function __construct(private ContainerInterface $container) {}

    public function read(Request $request, Response $response, array $args): Response {
        try {
            $dataService = $this->container->get(DataService::class);
            $path = isset($args['id']) ? 'medicos/' . rawurlencode($args['id']) : 'medicos';

            $upstream = $dataService->get($path);
            $response->getBody()->write((string) $upstream->getBody());
            return $response
                ->withHeader(
                    'Content-Type', $upstream->getHeaderLine('Content-Type') ?: 'application/json; charset=utf-8')
                ->withStatus($upstream->getStatusCode());
        } catch (ConnectException){
            return $this->json($response, ['error' => 'El servicio de datos no está disponible'], 502);
        }
        catch (RequestException){
            return $this->json($response, ['error' => 'No se pudo consultar el servicio de datos'], 502);
        }
    }

    public function filter(Request $request, Response $response, array $args): Response {
        try {
            $dataService = $this->container->get(DataService::class);
            $path = 'medicos/filter/' . rawurlencode($args['offset']) . '/' . rawurlencode($args['limit']);

            $upstream = $dataService->get($path, $request->getQueryParams());
            $response->getBody()->write((string) $upstream->getBody());
            return $response
                ->withHeader(
                    'Content-Type', $upstream->getHeaderLine('Content-Type') ?: 'application/json; charset=utf-8')
                ->withStatus($upstream->getStatusCode());
        } catch (ConnectException){
            return $this->json($response, ['error' => 'El servicio de datos no está disponible'], 502);
        }
        catch (RequestException){
            return $this->json($response, ['error' => 'No se pudo consultar el servicio de datos'], 502);
        }     
    }

    public function create(Request $request, Response $response, array $args): Response {
        $claims = $this->getClaims($request);
        if ($claims['rol_id'] !== 1) {
            return $this->json($response, ['error' => 'Solo un administrador puede registrar médicos.'], 403);
        }
        try {
            $request->getBody()->rewind();
            $body = (string) $request->getBody();

            $data = json_decode($body, true);

            if (!is_array($data) || json_last_error() !== JSON_ERROR_NONE) {
                return $this->json($response, ['errors' => ['body' => 'Debe enviar un objeto JSON válido']], 422);
            }
            $errors = (new MedicoValidator())->validate($data);
            if ($errors !== []) {
                return $this->json($response, ['errors' => $errors], 422);
            }
            $dataService = $this->container->get(DataService::class);
            
            $upstream = $dataService->post('medicos', json_encode($data, JSON_THROW_ON_ERROR));
            return $this->proxy($response, $upstream);

        } catch (ConnectException){
            return $this->json($response, ['error' => 'El servicio de datos no está disponible'], 502);
        }
        catch (RequestException){
            return $this->json($response, ['error' => 'No se pudo consultar el servicio de datos'], 502);
        }
    }

    public function update(Request $request, Response $response, array $args): Response {
        $claims = $this->getClaims($request);
        if ($claims['rol_id'] === 3) {
            return $this->json($response, ['error' => 'Acceso denegado.'], 403);
        }

        try {
            $dataService = $this->container->get(DataService::class);

            if ($claims['rol_id'] === 2) {
                $medicoActual = $dataService->get('medicos/' . rawurlencode($args['id']));
                $datosMedico = json_decode((string) $medicoActual->getBody(), true);
                if (!is_array($datosMedico) || (int) ($datosMedico['usuario_id'] ?? 0) !== $claims['sub']) {
                    return $this->json($response, ['error' => 'Solo puede modificar su propio perfil.'], 403);
                }
            }

            $request->getBody()->rewind();
            $body = (string) $request->getBody();
            $data = json_decode($body, true);

            if (!is_array($data) || json_last_error() !== JSON_ERROR_NONE) {
                return $this->json($response, ['errors' => ['body' => 'Debe enviar un objeto JSON válido']], 422);
            }

            $errors = (new MedicoValidator())->validateUpdate($data);
            if ($errors !== []) {
                return $this->json($response, ['errors' => $errors], 422);
            }

            $upstream = $dataService->put('medicos/' . rawurlencode($args['id']), json_encode($data, JSON_THROW_ON_ERROR));

            return $this->proxy($response, $upstream);

        } catch (ConnectException){
            return $this->json($response, ['error' => 'El servicio de datos no está disponible'], 502);
        }
        catch (RequestException){
            return $this->json($response, ['error' => 'No se pudo consultar el servicio de datos'], 502);
        }
    }

    public function delete(Request $request, Response $response, array $args): Response {
        $claims = $this->getClaims($request);
        if ($claims['rol_id'] !== 1) {
            return $this->json($response, ['error' => 'Solo un administrador puede eliminar médicos.'], 403);
        }

        try {
            $dataService = $this->container->get(DataService::class);
            
            $upstream = $dataService->delete('medicos/' . rawurlencode($args['id']));

            return $this->proxy($response, $upstream);

        } catch (ConnectException){
            return $this->json($response, ['error' => 'El servicio de datos no está disponible'], 502);
        }
        catch (RequestException){
            return $this->json($response, ['error' => 'No se pudo consultar el servicio de datos'], 502);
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
        // Reenvía la respuesta de la capa de datos tal cual (aunque no sea JSON válido)
        $response->getBody()->write((string) $upstream->getBody());
        return $response
            ->withHeader('Content-Type', $upstream->getHeaderLine('Content-Type') ?: 'application/json; charset=utf-8')
            ->withStatus($upstream->getStatusCode());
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