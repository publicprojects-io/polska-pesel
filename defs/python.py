# ==== polska-pesel
def _validate_compact(s: str) -> ErrorKind | None:
    # Only digits (else Characters), exactly eleven (else Length).
    shape = _check_digits(s, 11)
    if shape is not None:
        return shape
    # Digit values: d[0:6] date, d[6:10] serial (d[9] even for women), d[10] check digit.
    d = _digits_of(s)
    # Positions 1-2 are the year within the century.
    yy = _field(s[0:2])
    # Positions 3-4 are the month plus a century offset (01-12, 21-32, 41-52, 61-72, 81-92).
    month_field = _field(s[2:4])
    # Positions 5-6 are the day.
    dd = _field(s[4:6])
    # Each block of twenty month values belongs to one century: +0 for the 1900s, +20 for the
    # 2000s, +40 for the 2100s, +60 for the 2200s, +80 for the 1800s. 100 and above cannot
    # encode any century, so it is a Date error.
    block = month_field // 20
    if block == 0:
        century = 1900
    elif block == 1:
        century = 2000
    elif block == 2:
        century = 2100
    elif block == 3:
        century = 2200
    elif block == 4:
        century = 1800
    else:
        return ErrorKind.DATE
    # With the century known, the real month is the remainder and the full date must exist
    # (leap years included); otherwise Date.
    if not _is_calendar_date(century + yy, month_field % 20, dd):
        return ErrorKind.DATE
    # Weights 1 3 7 9 repeat over the first ten digits. The check digit is what brings the
    # weighted sum up to a multiple of 10: 10 minus the last digit of the sum, with 10 -> 0.
    check = (10 - _weighted_sum(d, [1, 3, 7, 9, 1, 3, 7, 9, 1, 3]) % 10) % 10
    # The eleventh digit must equal it; otherwise Checksum.
    return None if check == d[10] else ErrorKind.CHECKSUM
# TESTS
def test_checks_century_offsets_and_leap_years() -> None:
    expect("99810100006", None)
    expect("00222900009", None)
    expect("00610100006", None)
    expect("00422900009", ErrorKind.DATE)
    expect("44051401358", ErrorKind.CHECKSUM)
