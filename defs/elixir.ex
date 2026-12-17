# ==== polska-pesel
defp validate_compact(s) do
  # Only digits (else Characters), exactly eleven (else Length).
  with :ok <- check_digits(s, [11]) do
    # Digit values: d[0..6] date, d[6..10] serial (d[9] even for women), d[10] check digit.
    d = digits_of(s)
    # Positions 1-2 are the year within the century.
    yy = field(binary_part(s, 0, 2))
    # Positions 3-4 are the month plus a century offset (01-12, 21-32, 41-52, 61-72, 81-92).
    month_field = field(binary_part(s, 2, 2))
    # Positions 5-6 are the day.
    dd = field(binary_part(s, 4, 2))
    # Each block of twenty month values belongs to one century: +0 for the 1900s, +20 for the
    # 2000s, +40 for the 2100s, +60 for the 2200s, +80 for the 1800s. 100 and above cannot
    # encode any century, so it is a Date error.
    century =
      case div(month_field, 20) do
        0 -> 1900
        1 -> 2000
        2 -> 2100
        3 -> 2200
        4 -> 1800
        _ -> nil
      end

    cond do
      century == nil ->
        {:error, :date}

      # With the century known, the real month is the remainder and the full date must exist
      # (leap years included); otherwise Date.
      not is_calendar_date(century + yy, rem(month_field, 20), dd) ->
        {:error, :date}

      true ->
        # Weights 1 3 7 9 repeat over the first ten digits. The check digit is what brings the
        # weighted sum up to a multiple of 10: 10 minus the last digit of the sum, with 10 -> 0.
        check = rem(10 - rem(weighted_sum(d, [1, 3, 7, 9, 1, 3, 7, 9, 1, 3]), 10), 10)
        # The eleventh digit must equal it; otherwise Checksum.
        if check == Enum.at(d, 10), do: :ok, else: {:error, :checksum}
    end
  end
end
# TESTS
test "checks century offsets and leap years" do
  expect("99810100006", :ok)
  expect("00222900009", :ok)
  expect("00610100006", :ok)
  expect("00422900009", :date)
  expect("44051401358", :checksum)
end
