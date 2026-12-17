// ==== polska-pesel
// EXAMPLE: "44051401359"
/// Eleven digits: YYMMDD with the month carrying the century (+80 for the 1800s, +20 for the
/// 2000s, +40 for the 2100s, +60 for the 2200s), a serial, and a check digit from weights
/// 1 3 7 9 1 3 7 9 1 3.
fn validate_compact(s: &str) -> Result<(), E> {
    // Only digits (else Characters), exactly eleven (else Length).
    check_digits(s, &[11])?;
    // Digit values: d[0..6] date, d[6..10] serial (d[9] even for women), d[10] check digit.
    let d = digits_of(s);
    // Positions 1-2 are the year within the century.
    let yy = field(&s[0..2]);
    // Positions 3-4 are the month plus a century offset (01-12, 21-32, 41-52, 61-72, 81-92).
    let month_field = field(&s[2..4]);
    // Positions 5-6 are the day.
    let dd = field(&s[4..6]);
    // Each block of twenty month values belongs to one century: +0 for the 1900s, +20 for the
    // 2000s, +40 for the 2100s, +60 for the 2200s, +80 for the 1800s. 100 and above cannot
    // encode any century, so it is a Date error.
    let century = match month_field / 20 {
        0 => 1900,
        1 => 2000,
        2 => 2100,
        3 => 2200,
        4 => 1800,
        _ => return Err(E::Date),
    };
    // With the century known, the real month is the remainder and the full date must exist
    // (leap years included); otherwise Date.
    if !is_calendar_date(century + yy, month_field % 20, dd) {
        return Err(E::Date);
    }
    // Weights 1 3 7 9 repeat over the first ten digits. The check digit is what brings the
    // weighted sum up to a multiple of 10: 10 minus the last digit of the sum, with 10 -> 0.
    let check = (10 - weighted_sum(&d, &[1, 3, 7, 9, 1, 3, 7, 9, 1, 3]) % 10) % 10;
    // The eleventh digit must equal it; otherwise Checksum.
    if check == d[10] { Ok(()) } else { Err(E::Checksum) }
}
// TESTS
#[test]
fn checks_century_offsets_and_leap_years() {
    assert_eq!(validate("99810100006"), Ok(()));
    assert_eq!(validate("00222900009"), Ok(()));
    assert_eq!(validate("00610100006"), Ok(()));
    assert_eq!(validate("00422900009"), Err(E::Date));
    assert_eq!(validate("44051401358"), Err(E::Checksum));
}
