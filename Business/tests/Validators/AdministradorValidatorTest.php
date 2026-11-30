<?php
declare(strict_types=1);

namespace App\Tests\Validators;

use App\Validators\AdministradorValidator;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

final class AdministradorValidatorTest extends TestCase {
    private AdministradorValidator $validator;

    protected function setUp(): void {
        $this->validator = new AdministradorValidator();
    }

    public function testAcceptsAValidAdministrator(): void {
        self::assertSame([], $this->validator->validate($this->validAdmin()));
    }

    #[DataProvider('invalidFieldProvider')]
    public function testRejectsInvalidFields(string $field, mixed $value): void {
        $admin = $this->validAdmin();
        $admin[$field] = $value;

        self::assertArrayHasKey($field, $this->validator->validate($admin));
    }

    public static function invalidFieldProvider(): array {
        return [
            'short full name' => ['nombre_completo', 'Ana'],
            'invalid username characters' => ['username', 'admin_01'],
            'short username' => ['username', 'admin'],
            'password without symbol' => ['password', 'Clave123'],
            'short password' => ['password', 'Cla1#'],
        ];
    }

    public function testAcceptsValidUpdate(): void {
        self::assertSame([], $this->validator->validateUpdate(['nombre_completo' => 'Carlos Alberto Mora']));
    }

    public function testRejectsInvalidUpdate(): void {
        self::assertArrayHasKey('nombre_completo', $this->validator->validateUpdate([]));
        self::assertArrayHasKey('nombre_completo', $this->validator->validateUpdate(['nombre_completo' => 'Ana']));
    }

    private function validAdmin(): array {
        return [
            'nombre_completo' => 'Carlos Alberto Mora',
            'username' => 'admin1234',
            'password' => 'Clave123#',
        ];
    }
}