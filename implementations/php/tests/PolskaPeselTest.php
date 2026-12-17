<?php

declare(strict_types=1);

namespace PublicProjects\PolskaPesel\Tests;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use PublicProjects\PolskaPesel\ErrorKind;
use PublicProjects\PolskaPesel\IdentifierException;
use PublicProjects\PolskaPesel\PolskaPesel;

final class PolskaPeselTest extends TestCase
{
    /**
     * Every worked example in spec/index.md, with its documented result (null when valid).
     *
     * @return list<array{string, ?ErrorKind}>
     */
    public static function worked(): array
    {
        return [
            ['44051401359', null],
            ['44051401358', ErrorKind::Checksum],
            ['44131401359', ErrorKind::Date],
            ['4405140135', ErrorKind::Length],
            ['4405140135a', ErrorKind::Characters],
            ['99810100006', null],
            ['00222900009', null],
            ['00610100006', null],
            ['00422900009', ErrorKind::Date],
            ['§4051401359', ErrorKind::Characters],
        ];
    }

    /**
     * Asserts the result of validate for one value; a null expected kind means valid.
     */
    private function expect(string $value, ?ErrorKind $expected): void
    {
        self::assertSame($expected, PolskaPesel::validate($value), $value);
    }

    public function testExampleIsValidAndEveryConstructorAgrees(): void
    {
        $this->expect('44051401359', null);
        self::assertTrue(PolskaPesel::isValid('44051401359'));
        $id = PolskaPesel::parse('44051401359');
        self::assertSame(PolskaPesel::compact('44051401359'), $id->value());
        self::assertSame('44051401359', $id->value());
        self::assertSame($id->value(), (string) $id);
        $again = PolskaPesel::tryParse('44051401359');
        self::assertNotNull($again);
        self::assertTrue($id->equals($again));
        self::assertTrue($id->equals(PolskaPesel::parse(PolskaPesel::compact('44051401359'))));
        self::assertFalse($id->equals($id->value()));
        self::assertSame('"44051401359"', json_encode($id, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
    }

    #[DataProvider('worked')]
    public function testWorkedExamples(string $value, ?ErrorKind $expected): void
    {
        $this->expect($value, $expected);
        self::assertSame($expected === null, PolskaPesel::isValid($value));
        if ($expected === null) {
            self::assertSame(PolskaPesel::compact($value), PolskaPesel::parse($value)->value());
        } else {
            try {
                PolskaPesel::parse($value);
                self::fail('parse accepted an invalid value');
            } catch (IdentifierException $e) {
                self::assertSame($expected, $e->kind());
            }
            self::assertNull(PolskaPesel::tryParse($value));
        }
    }

    #[DataProvider('worked')]
    public function testCompactIsIdempotent(string $value, ?ErrorKind $expected): void
    {
        $once = PolskaPesel::compact($value);
        self::assertSame($once, PolskaPesel::compact($once));
        $this->expect($once, $expected);
    }

    public function testValidationIsTotal(): void
    {
        $chars = preg_split('//u', '44051401359', -1, PREG_SPLIT_NO_EMPTY);
        self::assertIsArray($chars);
        $n = count($chars);
        $values = [];
        for ($i = 0; $i < $n; $i++) {
            foreach (['é', '€', '𝟘', "\0", 'a', 'Z', '-', ' '] as $replacement) {
                $copy = $chars;
                $copy[$i] = $replacement;
                $values[] = implode('', $copy);
            }
        }
        for ($i = 0; $i + 1 < $n; $i++) {
            foreach (['é', 'ß', 'Ñ', '𝟘'] as $replacement) {
                $values[] = implode('', array_slice($chars, 0, $i)) . $replacement . implode('', array_slice($chars, $i + 2));
            }
        }
        for ($k = 0; $k < 40; $k++) {
            foreach (['0', '9', 'A', 'é', '€', '§'] as $c) {
                $values[] = str_repeat($c, $k);
            }
        }
        // Invalid UTF-8 is a PHP string too.
        $values[] = "\xff\xfe";
        foreach ($values as $value) {
            $result = PolskaPesel::validate($value);
            self::assertSame($result === null, PolskaPesel::isValid($value));
            $once = PolskaPesel::compact($value);
            self::assertSame($once, PolskaPesel::compact($once));
            self::assertSame($result, PolskaPesel::validate($once));
        }
    }

    public function testErrorsNameTheRuleAndNeverEchoTheInput(): void
    {
        $this->expect('§4051401359', ErrorKind::Characters);
        try {
            PolskaPesel::parse('§4051401359');
            self::fail('parse accepted an invalid value');
        } catch (IdentifierException $e) {
            self::assertSame(ErrorKind::Characters, $e->kind());
            self::assertSame(ErrorKind::Characters->description(), $e->getMessage());
            self::assertStringNotContainsString('§', $e->getMessage());
        }
        self::assertSame('the check digit or check letter does not match', ErrorKind::Checksum->description());
        self::assertSame(
            [ErrorKind::Characters, ErrorKind::Length, ErrorKind::Checksum, ErrorKind::Date, ErrorKind::Structure],
            ErrorKind::cases(),
        );
        foreach (ErrorKind::cases() as $kind) {
            self::assertSame($kind->name, $kind->value);
        }
    }

    // Scheme-specific cases, ported from the Rust crate's tests.

    public function testChecksCenturyOffsetsAndLeapYears(): void
    {
        $this->expect('99810100006', null);
        $this->expect('00222900009', null);
        $this->expect('00610100006', null);
        $this->expect('00422900009', ErrorKind::Date);
        $this->expect('44051401358', ErrorKind::Checksum);
    }
}
