<?php
declare(strict_types=1);

namespace App\Tests\Validators;

use App\Validators\UsuarioValidator;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

final class UsuarioValidatorTest extends TestCase {
    private UsuarioValidator $validator;

    protected function setUp(): void {
        $this->validator = new UsuarioValidator();
    }

    public function testAcceptsValidPasswordChange(): void {
        self::assertSame([], $this->validator->validateCambioPassword([
            'password_actual' => 'ClaveVieja1#',
            'password_nueva' => 'ClaveNueva1#',
        ]));
    }

    #[DataProvider('invalidChangeProvider')]
    public function testRejectsInvalidPasswordChange(string $expectedField, array $payload): void {
        self::assertArrayHasKey($expectedField, $this->validator->validateCambioPassword($payload));
    }

    public static function invalidChangeProvider(): array {
        return [
            'missing current password' => ['password_actual', ['password_nueva' => 'ClaveNueva1#']],
            'short new password' => ['password_nueva', ['password_actual' => 'ClaveVieja1#', 'password_nueva' => '12345']],
            'same password' => ['password_nueva', ['password_actual' => 'ClaveVieja1#', 'password_nueva' => 'ClaveVieja1#']],
        ];
    }

    public function testAcceptsValidPasswordReset(): void {
        self::assertSame([], $this->validator->validateResetPassword([
            'password_nueva' => 'Temporal1#',
        ]));
    }

    public function testRejectsShortPasswordReset(): void {
        self::assertArrayHasKey('password_nueva', $this->validator->validateResetPassword([
            'password_nueva' => '1234',
        ]));
    }
}