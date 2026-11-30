<?php

declare(strict_types=1);

namespace App\controllers;

use Illuminate\Database\QueryException;
use App\Models\CitasModel;
use Psr\Container\ContainerInterface;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use App\Models\Medico as MedicoModel;
use App\Models\PacienteModel;

class Citas
{
    public function __construct(private ContainerInterface $container)   {  }

    public function read(Request $request, Response $response, array $args): Response {
        $this->container->get('eloquent');
        $cita = CitasModel::query()
            ->select([
                'citas.*',
                'pacientes.nombre_completo as paciente',
                'pacientes.cedula as paciente_cedula',
                'pacientes.usuario_id as paciente_usuario_id',
                'medicos.nombre_completo as medico',
                'medicos.usuario_id as medico_usuario_id',
                'especialidades.nombre as especialidad',
            ])
            ->join('pacientes', 'citas.paciente_id', '=', 'pacientes.id')
            ->join('medicos', 'citas.medico_id', '=', 'medicos.id')
            ->join('especialidades', 'medicos.especialidad_id', '=', 'especialidades.id')
            ->find($args['id'] ?? null);

        if ($cita === null) {
            return $this->json($response, ['error' => 'Cita no encontrada.'], 404);
        }

        return $this->json($response, ['data' => $cita->toArray()], 200);
    }
    
    public function filter(Request $request, Response $response, array $args): Response{
        $this->container->get('eloquent');

        $offset = filter_var($args['offset'] ?? 0, FILTER_VALIDATE_INT);
        $limit = filter_var($args['limit'] ?? 20, FILTER_VALIDATE_INT);

        if ($offset === false || $offset < 0 || $limit === false || $limit < 1 || $limit > 100) {
            return $this->json($response, [
                'error' => 'El offset debe ser mayor o igual a 0 y el límite debe estar entre 1 y 100',
            ], 422);
        }

        $params = $request->getQueryParams();
        $estado = trim((string) ($params['estado'] ?? ''));
        $medicoId = filter_var($params['medico_id'] ?? null, FILTER_VALIDATE_INT);
        $pacienteId = filter_var($params['paciente_id'] ?? null, FILTER_VALIDATE_INT);
        $fechaInicio = trim((string) ($params['fecha_inicio'] ?? ''));
        $fechaFin = trim((string) ($params['fecha_fin'] ?? ''));

        $query = CitasModel::query()
            ->select([
                'citas.id',
                'citas.paciente_id',
                'citas.medico_id',
                'citas.fecha_hora',
                'citas.estado',
                'citas.motivo',
                'pacientes.nombre_completo as paciente',
                'pacientes.cedula as paciente_cedula',
                'medicos.nombre_completo as medico',
                'especialidades.nombre as especialidad',
            ])
            ->join('pacientes', 'citas.paciente_id', '=', 'pacientes.id')
            ->join('medicos', 'citas.medico_id', '=', 'medicos.id')
            ->join('especialidades', 'medicos.especialidad_id', '=', 'especialidades.id');

        if ($estado !== '') {
            $query->where('citas.estado', $estado);
        }
        if ($medicoId !== false && $medicoId !== null && $medicoId > 0) {
            $query->where('citas.medico_id', $medicoId);
        }
        if ($pacienteId !== false && $pacienteId !== null && $pacienteId > 0) {
            $query->where('citas.paciente_id', $pacienteId);
        }
        if ($fechaInicio !== '') {
            $query->where('citas.fecha_hora', '>=', $fechaInicio . ' 00:00:00');
        }
        if ($fechaFin !== '') {
            $query->where('citas.fecha_hora', '<=', $fechaFin . ' 23:59:59');
        }

        $total = (clone $query)->count('citas.id');

        $citas = $query
            ->orderByDesc('citas.fecha_hora')
            ->offset($offset)
            ->limit($limit)
            ->get()
            ->toArray();

        return $this->json($response, [
            'data' => $citas,
            'pagination' => [
                'offset' => $offset,
                'limit' => $limit,
                'total' => $total,
            ],
        ], 200);
    }

    public function readByUsuario(Request $request, Response $response, array $args): Response {
        $this->container->get('eloquent');
        $rolId = (int) ($args['rolId'] ?? 0);
        $usuarioId = (int) ($args['usuarioId'] ?? 0);

        if ($rolId === 2) {
            $medico = MedicoModel::query()->where('usuario_id', $usuarioId)->first();
            if ($medico === null) {
                return $this->json($response, ['error' => 'Médico no encontrado.'], 404);
            }

            $citas = CitasModel::query()
                ->select([
                    'citas.id',
                    'citas.paciente_id',
                    'citas.medico_id',
                    'citas.fecha_hora',
                    'citas.estado',
                    'citas.motivo',
                    'pacientes.nombre_completo as paciente',
                    'pacientes.cedula as paciente_cedula',
                    'medicos.nombre_completo as medico',
                    'especialidades.nombre as especialidad',
                ])
                ->join('pacientes', 'citas.paciente_id', '=', 'pacientes.id')
                ->join('medicos', 'citas.medico_id', '=', 'medicos.id')
                ->join('especialidades', 'medicos.especialidad_id', '=', 'especialidades.id')
                ->where('citas.medico_id', $medico->id)
                ->orderByDesc('citas.fecha_hora')
                ->get()
                ->toArray();

            return $this->json($response, ['data' => $citas], 200);
        }

        if ($rolId === 3) {
            $paciente = PacienteModel::query()->where('usuario_id', $usuarioId)->first();
            if ($paciente === null) {
                return $this->json($response, ['error' => 'Paciente no encontrado.'], 404);
            }

            $citas = CitasModel::query()
                ->select([
                    'citas.id',
                    'citas.paciente_id',
                    'citas.medico_id',
                    'citas.fecha_hora',
                    'citas.estado',
                    'citas.motivo',
                    'pacientes.nombre_completo as paciente',
                    'medicos.nombre_completo as medico',
                    'especialidades.nombre as especialidad',
                ])
                ->join('pacientes', 'citas.paciente_id', '=', 'pacientes.id')
                ->join('medicos', 'citas.medico_id', '=', 'medicos.id')
                ->join('especialidades', 'medicos.especialidad_id', '=', 'especialidades.id')
                ->where('citas.paciente_id', $paciente->id)
                ->orderByDesc('citas.fecha_hora')
                ->get()
                ->toArray();

            return $this->json($response, ['data' => $citas], 200);
        }

        return $this->json($response, ['error' => 'Operación no permitida para este rol.'], 403);
    }

    public function create(Request $request, Response $response, array $args): Response {
        $eloquent = $this->container->get('eloquent');
        $data = $request->getParsedBody();
        $data = is_array($data) ? $data : [];

        $patientId = $data['paciente_id'] ?? null;
        $doctorId = $data['medico_id'] ?? null;
        $dateTime = trim((string) ($data['fecha_hora'] ?? ''));
        $reason = isset($data['motivo']) ? trim((string) $data['motivo']) : null;
        if ($reason !== null && $reason === '') {
            $reason = null;
        }

        $fechaCita = new \DateTimeImmutable($dateTime);
        $ahora = new \DateTimeImmutable('now');
        if ($fechaCita <= $ahora) {
            return $this->json($response, [
                'error' => 'La fecha y hora de la cita deben ser posteriores a la fecha actual.',
            ], 422);
        }

        try {
            $eloquent->connection()->statement(
                'CALL sp_crear_cita(?, ?, ?, ?, @resultado)',
                [$patientId, $doctorId, $dateTime, $reason]
            );
            $result = $eloquent->connection()->selectOne('SELECT @resultado AS resultado');
            $message = (string) ($result->resultado ?? '');
        } catch (QueryException $exception) {
            if ($this->esDuplicado($exception)) {
                return $this->json($response, ['error' => 'El médico ya tiene una cita programada en ese horario.'], 409);
            }
            return $this->json($response, [
                'error' => 'No fue posible agendar la cita. Verifique que el paciente y el médico existan.',
            ], 422);
        }

        if (str_starts_with($message, 'Error:')) {
            return $this->json($response, ['error' => $message], 409);
        }

        return $this->json($response, ['message' => $message], 201);
    }

    public function readPaciente(Request $request, Response $response, array $args): Response {
        $patientId = $args['id'] ?? $request->getQueryParams()['paciente_id'] ?? null;

        $eloquent = $this->container->get('eloquent');
        $paciente = PacienteModel::find($patientId);
        if ($paciente === null) {
            return $this->json($response, ['error' => 'Paciente no encontrado.'], 404);
        }

        $citas = $eloquent->connection()->select(
            'CALL sp_obtener_citas_paciente(?)',
            [$patientId]
        );
        return $this->json($response, [
            'data' => $citas,
            'usuario_id' => $paciente->usuario_id
            ], 200);
    }

    public function readMedico(Request $request, Response $response, array $args): Response {
        $doctorId = $args['id'] ?? $request->getQueryParams()['medico_id'] ?? null;

        $eloquent = $this->container->get('eloquent');
        $medico = MedicoModel::find($doctorId);
        if ($medico === null) {
            return $this->json($response, ['error' => 'Médico no encontrado.'], 404);
        }

        $citas = $eloquent->connection()->select(
            'CALL sp_obtener_citas_medico(?)',
            [$doctorId]
        );
        return $this->json($response, [
            'data' => $citas,
            'usuario_id' => $medico->usuario_id
            ], 200);
    }

    public function update(Request $request, Response $response, array $args): Response {
        $eloquent = $this->container->get('eloquent');
        $cita = CitasModel::find($args['id'] ?? null);
        if ($cita === null) {
            return $this->json($response, ['error' => 'Cita no encontrada.'], 404);
        }

        if ($cita->estado !== 'Programada') {
            return $this->json($response, ['error' => 'Solo se pueden modificar citas Programadas.'], 409);
        }

        $data = $request->getParsedBody();
        $data = is_array($data) ? $data : [];
        $changes = array_intersect_key($data, array_flip(['paciente_id', 'medico_id', 'fecha_hora', 'motivo']));

        $updatedDoctorId = $changes['medico_id'] ?? $cita->medico_id;
        $updatedPatientId = $changes['paciente_id'] ?? $cita->paciente_id;
        $updatedDateTime = $changes['fecha_hora'] ?? $cita->fecha_hora;

        $fechaCita = new \DateTimeImmutable((string) $updatedDateTime);
        $ahora = new \DateTimeImmutable('now');
        if ($fechaCita <= $ahora) {
            return $this->json($response, [
                'error' => 'La fecha y hora de la cita deben ser posteriores a la fecha actual.',
            ], 422);
        }

        if (
            CitasModel::query()
                ->where('medico_id', $updatedDoctorId)
                ->where('fecha_hora', $updatedDateTime)
                ->where('estado', 'Programada')
                ->where('id', '<>', $cita->id)
                ->exists()
        ) {
            return $this->json($response, ['error' => 'El médico ya tiene una cita programada en ese horario.'], 409);
        }

        if (
            CitasModel::query()
                ->where('paciente_id', $updatedPatientId)
                ->where('fecha_hora', $updatedDateTime)
                ->where('estado', 'Programada')
                ->where('id', '<>', $cita->id)
                ->exists()
        ) {
            return $this->json($response, ['error' => 'El paciente ya tiene una cita programada en ese horario.'], 409);
        }

        try {
            $cita->fill($changes);
            $cita->save();
        } catch (QueryException $exception) {
            if ($this->esDuplicado($exception)) {
                return $this->json($response, ['error' => 'El médico ya tiene una cita programada en ese horario.'], 409);
            }
            return $this->json($response, [
                'error' => 'No fue posible actualizar la cita. Verifique que el paciente y el médico existan.',
            ], 422);
        }

        return $this->json($response, ['data' => $cita->toArray()], 200);
    }

    public function cancel(Request $request, Response $response, array $args): Response {
        $this->container->get('eloquent');
        $cita = CitasModel::find($args['id'] ?? null);
        if ($cita === null) {
            return $this->json($response, ['error' => 'Cita no encontrada.'], 404);
        }

        if ($cita->estado !== 'Programada') {
            return $this->json($response, ['error' => 'Solo las citas en estado Programada se pueden cancelar.'], 409);
        }

        $cita->estado = 'Cancelada';
        $cita->save();

        return $this->json($response, ['data' => $cita->toArray(), 'message' => 'Cita cancelada exitosamente.'], 200);
    }

    public function updateEstado(Request $request, Response $response, array $args): Response {
        $this->container->get('eloquent');
        $cita = CitasModel::find($args['id'] ?? null);
        if ($cita === null) {
            return $this->json($response, ['error' => 'Cita no encontrada.'], 404);
        }

        if ($cita->estado !== 'Programada') {
            return $this->json($response, ['error' => 'Una cita Cancelada o Completada no cambia de estado.'], 409);
        }
        $data = $request->getParsedBody();
        $data = is_array($data) ? $data : [];
        $nuevoEstado = trim((string) ($data['estado'] ?? ''));

        if (!in_array($nuevoEstado, ['Completada', 'Cancelada'], true)) {
            return $this->json($response, ['error' => 'Estado invalido.'], 422);
        }

        if ($nuevoEstado === 'Completada') {
            $fechaCita = new \DateTimeImmutable((string) $cita->fecha_hora);
            $ahora = new \DateTimeImmutable('now');
            if ($fechaCita > $ahora) {
                return $this->json($response, ['error' => 'No se puede marcar una cita como atentidad antes de fecha y hora.'], 422);
            }
        }

        $cita->estado = $nuevoEstado;
        $cita->save();

        return $this->json($response, ['data' => $cita->toArray(), 'message' => 'Estado actualizado exitosamente.'], 200);
    }

    public function delete(Request $request, Response $response, array $args): Response {
        $this->container->get('eloquent');
        $cita = CitasModel::find($args['id'] ?? null);
        if ($cita === null) {
            return $this->json($response, ['error' => 'Cita no encontrada.'], 404);
        }

        if ($cita->estado !== 'Cancelada') {
            return $this->json($response, ['error' => 'Solo se pueden eliminar citas en estado Cancelada.'], 409);
        }

        $cita->delete();

        return $this->json($response, ['message' => 'Cita eliminada exitosamente'], 200);
    }

    // 1062 = violación de índice único (uq_cita_medico_horario)
    private function esDuplicado(QueryException $exception): bool {
        return (int) ($exception->errorInfo[1] ?? 0) === 1062;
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