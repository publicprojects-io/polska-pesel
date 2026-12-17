## Steps

The input `s` is the compact form of the value (see [Normalization](format.md#normalization)).

1. **Characters and length.** Every character of `s` must be an ASCII digit, else report
   `Characters`; `len(s)` must be 11, else report `Length`. This is `check_digits(s, [11])`.
2. **Fields.** `d = digits_of(s)`, `yy = field(s[0..2])`, `month_field = field(s[2..4])`,
   `dd = field(s[4..6])`.
3. **Century.** By `month_field div 20` (integer division): 0 gives 1900, 1 gives 2000,
   2 gives 2100, 3 gives 2200, 4 gives 1800; any other value would report `Date` (it cannot
   occur, since a two-digit field is at most 99).
4. **Date.** `is_calendar_date(century + yy, month_field mod 20, dd)` must hold, else report
   `Date`.
5. **Check digit.** `check = (10 - weighted_sum(d, [1, 3, 7, 9, 1, 3, 7, 9, 1, 3]) mod 10) mod 10`
   over `d[0]` to `d[9]`; it must equal `d[10]`, else report `Checksum`.
6. Accept.

## Pseudocode

```text
function validate_compact(s):
    check_digits(s, [11])                                      # Characters, Length
    d = digits_of(s)
    yy = field(s[0..2])
    month_field = field(s[2..4])
    dd = field(s[4..6])
    q = month_field div 20
    if q == 0: century = 1900
    else if q == 1: century = 2000
    else if q == 2: century = 2100
    else if q == 3: century = 2200
    else if q == 4: century = 1800
    else: report Date                                          # Date (unreachable)
    if not is_calendar_date(century + yy, month_field mod 20, dd):
        report Date                                            # Date
    check = (10 - weighted_sum(d, [1, 3, 7, 9, 1, 3, 7, 9, 1, 3]) mod 10) mod 10
    if check != d[10]:
        report Checksum                                        # Checksum
    accept
```

## Notes

- Month field to century: 01-12 the 1900s, 21-32 the 2000s, 41-52 the 2100s, 61-72 the
  2200s, 81-92 the 1800s. Any other month field (00, 13-20, 33-40, ...) leaves a month of 0
  or 13 to 19 and is `Date`.
- Non-ASCII input fails step 1, so it is always `Characters`; so is the empty string.
- `d[9]` is even for women; this is not checked.
