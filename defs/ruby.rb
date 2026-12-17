# ==== polska-pesel
def validate_compact(s)
  # Only digits (else Characters), exactly eleven (else Length).
  shape = check_digits(s, 11)
  return shape if shape

  # Digit values: d[0..6] date, d[6..10] serial (d[9] even for women), d[10] check digit.
  d = digits_of(s)
  # Positions 1-2 are the year within the century.
  yy = field(s[0...2])
  # Positions 3-4 are the month plus a century offset (01-12, 21-32, 41-52, 61-72, 81-92).
  month_field = field(s[2...4])
  # Positions 5-6 are the day.
  dd = field(s[4...6])
  # Each block of twenty month values belongs to one century: +0 for the 1900s, +20 for the
  # 2000s, +40 for the 2100s, +60 for the 2200s, +80 for the 1800s. 100 and above cannot
  # encode any century, so it is a Date error.
  century =
    case month_field / 20
    when 0 then 1900
    when 1 then 2000
    when 2 then 2100
    when 3 then 2200
    when 4 then 1800
    else return :date
    end
  # With the century known, the real month is the remainder and the full date must exist
  # (leap years included); otherwise Date.
  return :date unless is_calendar_date(century + yy, month_field % 20, dd)

  # Weights 1 3 7 9 repeat over the first ten digits. The check digit is what brings the
  # weighted sum up to a multiple of 10: 10 minus the last digit of the sum, with 10 -> 0.
  check = (10 - (weighted_sum(d, [1, 3, 7, 9, 1, 3, 7, 9, 1, 3]) % 10)) % 10
  # The eleventh digit must equal it; otherwise Checksum.
  check == d[10] ? nil : :checksum
end
# TESTS
def test_checks_century_offsets_and_leap_years
  assert_kind "99810100006", nil
  assert_kind "00222900009", nil
  assert_kind "00610100006", nil
  assert_kind "00422900009", :date
  assert_kind "44051401358", :checksum
end
