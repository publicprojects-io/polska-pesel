// ==== polska-pesel
/// The longest compact form a valid value can have.
const max_compact_length: usize = 11;

fn validateCompact(s: []const u8) ?ErrorKind {
    // Only digits (else Characters), exactly eleven (else Length).
    if (checkDigits(s, &.{11})) |e| return e;
    // Digit values: d[0..6] date, d[6..10] serial (d[9] even for women), d[10] check digit.
    var buf: [11]i64 = undefined;
    const d = digitsOf(s, &buf);
    // Positions 1-2 are the year within the century.
    const yy = field(s[0..2]);
    // Positions 3-4 are the month plus a century offset (01-12, 21-32, 41-52, 61-72, 81-92).
    const month_field = field(s[2..4]);
    // Positions 5-6 are the day.
    const dd = field(s[4..6]);
    // Each block of twenty month values belongs to one century: +0 for the 1900s, +20 for the
    // 2000s, +40 for the 2100s, +60 for the 2200s, +80 for the 1800s. 100 and above cannot
    // encode any century, so it is a Date error.
    const century: i64 = switch (@divTrunc(month_field, 20)) {
        0 => 1900,
        1 => 2000,
        2 => 2100,
        3 => 2200,
        4 => 1800,
        else => return .date,
    };
    // With the century known, the real month is the remainder and the full date must exist
    // (leap years included); otherwise Date.
    if (!isCalendarDate(century + yy, @mod(month_field, 20), dd)) return .date;
    // Weights 1 3 7 9 repeat over the first ten digits. The check digit is what brings the
    // weighted sum up to a multiple of 10: 10 minus the last digit of the sum, with 10 -> 0.
    const check = @mod(10 - @mod(weightedSum(d, &.{ 1, 3, 7, 9, 1, 3, 7, 9, 1, 3 }), 10), 10);
    // The eleventh digit must equal it; otherwise Checksum.
    if (check == d[10]) return null;
    return .checksum;
}
// TESTS
test "checks_century_offsets_and_leap_years" {
    try expect("99810100006", null);
    try expect("00222900009", null);
    try expect("00610100006", null);
    try expect("00422900009", .date);
    try expect("44051401358", .checksum);
}
