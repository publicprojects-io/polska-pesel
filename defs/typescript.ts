// ==== polska-pesel
function validateCompact(s: string): ErrorKind | null {
    // Only digits (else Characters), exactly eleven (else Length).
    const e = checkDigits(s, [11]);
    if (e) return e;
    // Digit values: d[0..6] date, d[6..10] serial (d[9] even for women), d[10] check digit.
    const d = digitsOf(s);
    // Positions 1-2 are the year within the century.
    const yy = field(s.slice(0, 2));
    // Positions 3-4 are the month plus a century offset (01-12, 21-32, 41-52, 61-72, 81-92).
    const monthField = field(s.slice(2, 4));
    // Positions 5-6 are the day.
    const dd = field(s.slice(4, 6));
    // Each block of twenty month values belongs to one century: +0 for the 1900s, +20 for the
    // 2000s, +40 for the 2100s, +60 for the 2200s, +80 for the 1800s. 100 and above cannot
    // encode any century, so it is a Date error.
    let century: number;
    switch (Math.floor(monthField / 20)) {
        case 0:
            century = 1900;
            break;
        case 1:
            century = 2000;
            break;
        case 2:
            century = 2100;
            break;
        case 3:
            century = 2200;
            break;
        case 4:
            century = 1800;
            break;
        default:
            return "Date";
    }
    // With the century known, the real month is the remainder and the full date must exist
    // (leap years included); otherwise Date.
    if (!isCalendarDate(century + yy, monthField % 20, dd)) return "Date";
    // Weights 1 3 7 9 repeat over the first ten digits. The check digit is what brings the
    // weighted sum up to a multiple of 10: 10 minus the last digit of the sum, with 10 -> 0.
    const check = (10 - (weightedSum(d, [1, 3, 7, 9, 1, 3, 7, 9, 1, 3]) % 10)) % 10;
    // The eleventh digit must equal it; otherwise Checksum.
    return check === d[10] ? null : "Checksum";
}
// TESTS
test("checks century offsets and leap years", () => {
    expect(validate("99810100006")).toEqual({ valid: true });
    expect(validate("00222900009")).toEqual({ valid: true });
    expect(validate("00610100006")).toEqual({ valid: true });
    expect(validate("00422900009")).toEqual({ valid: false, error: "Date" });
    expect(validate("44051401358")).toEqual({ valid: false, error: "Checksum" });
});
