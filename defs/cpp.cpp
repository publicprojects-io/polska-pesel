// ==== polska-pesel
inline std::optional<error_kind> validate_compact(std::string_view s) {
    // Only digits (else Characters), exactly eleven (else Length).
    if (auto e = check_digits(s, {11})) {
        return e;
    }
    // Digit values: d[0..6] date, d[6..10] serial (d[9] even for women), d[10] check digit.
    const auto d = digits_of(s);
    // Positions 1-2 are the year within the century.
    const long long yy = field(s.substr(0, 2));
    // Positions 3-4 are the month plus a century offset (01-12, 21-32, 41-52, 61-72, 81-92).
    const long long month_field = field(s.substr(2, 2));
    // Positions 5-6 are the day.
    const long long dd = field(s.substr(4, 2));
    // Each block of twenty month values belongs to one century: +0 for the 1900s, +20 for the
    // 2000s, +40 for the 2100s, +60 for the 2200s, +80 for the 1800s. 100 and above cannot
    // encode any century, so it is a Date error.
    long long century = 0;
    switch (month_field / 20) {
    case 0: century = 1900; break;
    case 1: century = 2000; break;
    case 2: century = 2100; break;
    case 3: century = 2200; break;
    case 4: century = 1800; break;
    default: return error_kind::date;
    }
    // With the century known, the real month is the remainder and the full date must exist
    // (leap years included); otherwise Date.
    if (!is_calendar_date(century + yy, month_field % 20, dd)) {
        return error_kind::date;
    }
    // Weights 1 3 7 9 repeat over the first ten digits. The check digit is what brings the
    // weighted sum up to a multiple of 10: 10 minus the last digit of the sum, with 10 -> 0.
    const long long check = (10 - weighted_sum(d, {1, 3, 7, 9, 1, 3, 7, 9, 1, 3}) % 10) % 10;
    // The eleventh digit must equal it; otherwise Checksum.
    if (check == d[10]) {
        return std::nullopt;
    }
    return error_kind::checksum;
}
// TESTS
void test_checks_century_offsets_and_leap_years() {
    expect("99810100006", std::nullopt);
    expect("00222900009", std::nullopt);
    expect("00610100006", std::nullopt);
    expect("00422900009", error_kind::date);
    expect("44051401358", error_kind::checksum);
}
