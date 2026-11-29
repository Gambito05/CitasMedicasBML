<?php
declare(strict_types=1);

namespace App\Validators;

use Respect\Validation\ValidatorBuilder as v;

final class UsuarioValidator {
    public function validateCambioPassword(array $data): array {
        $errores = [];

        $actual = $data['password_actual'] ?? null;
        if (!is_string($actual) || trim($actual) === '') {
            $errores['password_actual'] = 'La contraseña actual es obligatoria.';
        }

        $nueva = $data['password_nueva'] ?? null;
        if (v::stringType()->notBlank()->length(v::between(8, 64))->validate($nueva)->hasFailed()) {
            $errores['password_nueva'] = 'La nueva contraseña debe tener entre 8 y 64 caracteres.';
        }

        if (is_string($actual) && is_string($nueva) && $actual !== '' && $actual === $nueva) {
            $errores['password_nueva'] = 'La nueva contraseña debe ser diferente a la actual.';
        }

        return $errores;
    }

    public function validateResetPassword(array $data): array {
        $errores = [];

        $nueva = $data['password_nueva'] ?? null;
        if (v::stringType()->notBlank()->length(v::between(8, 64))->validate($nueva)->hasFailed()) {
            $errores['password_nueva'] = 'La nueva contraseña debe tener entre 8 y 64 caracteres.';
        }

        return $errores;
    }

}
