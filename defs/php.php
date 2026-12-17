// ==== polska-pesel
private static function validateCompact(string $s): ?ErrorKind
{
    // Only digits (else Characters), exactly eleven (else Length).
    $e = self::checkDigits($s, [11]);
    if ($e !== null) {
        return $e;
    }
    // Digit values: d[0..6] date, d[6..10] serial (d[9] even for women), d[10] check digit.
    $d = self::digitsOf($s);
    // Positions 1-2 are the year within the century.
    $yy = self::field(substr($s, 0, 2));
    // Positions 3-4 are the month plus a century offset (01-12, 21-32, 41-52, 61-72, 81-92).
    $monthField = self::field(substr($s, 2, 2));
    // Positions 5-6 are the day.
    $dd = self::field(substr($s, 4, 2));
    // Each block of twenty month values belongs to one century: +0 for the 1900s, +20 for the
    // 2000s, +40 for the 2100s, +60 for the 2200s, +80 for the 1800s. 100 and above cannot
    // encode any century, so it is a Date error.
    $century = match (intdiv($monthField, 20)) {
        0 => 1900,
        1 => 2000,
        2 => 2100,
        3 => 2200,
        4 => 1800,
        default => 0,
    };
    if ($century === 0) {
        return ErrorKind::Date;
    }
    // With the century known, the real month is the remainder and the full date must exist
    // (leap years included); otherwise Date.
    if (!self::isCalendarDate($century + $yy, $monthField % 20, $dd)) {
        return ErrorKind::Date;
    }
    // Weights 1 3 7 9 repeat over the first ten digits. The check digit is what brings the
    // weighted sum up to a multiple of 10: 10 minus the last digit of the sum, with 10 -> 0.
    $check = (10 - self::weightedSum($d, [1, 3, 7, 9, 1, 3, 7, 9, 1, 3]) % 10) % 10;
    // The eleventh digit must equal it; otherwise Checksum.
    return $check === $d[10] ? null : ErrorKind::Checksum;
}
// TESTS
public function testChecksCenturyOffsetsAndLeapYears(): void
{
    $this->expect('99810100006', null);
    $this->expect('00222900009', null);
    $this->expect('00610100006', null);
    $this->expect('00422900009', ErrorKind::Date);
    $this->expect('44051401358', ErrorKind::Checksum);
}
