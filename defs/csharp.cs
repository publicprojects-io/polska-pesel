// ==== polska-pesel
private static E? ValidateCompact(string s)
{
    // Only digits (else Characters), exactly eleven (else Length).
    if (CheckDigits(s, 11) is { } shape)
    {
        return shape;
    }
    // Digit values: d[0..6] date, d[6..10] serial (d[9] even for women), d[10] check digit.
    var d = DigitsOf(s);
    // Positions 1-2 are the year within the century.
    var yy = Field(s[0..2]);
    // Positions 3-4 are the month plus a century offset (01-12, 21-32, 41-52, 61-72, 81-92).
    var monthField = Field(s[2..4]);
    // Positions 5-6 are the day.
    var dd = Field(s[4..6]);
    // Each block of twenty month values belongs to one century: +0 for the 1900s, +20 for the
    // 2000s, +40 for the 2100s, +60 for the 2200s, +80 for the 1800s. 100 and above cannot
    // encode any century, so it is a Date error.
    int century;
    switch (monthField / 20)
    {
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
            return E.Date;
    }
    // With the century known, the real month is the remainder and the full date must exist
    // (leap years included); otherwise Date.
    if (!IsCalendarDate(century + yy, monthField % 20, dd))
    {
        return E.Date;
    }
    // Weights 1 3 7 9 repeat over the first ten digits. The check digit is what brings the
    // weighted sum up to a multiple of 10: 10 minus the last digit of the sum, with 10 -> 0.
    var check = (10 - WeightedSum(d, [1, 3, 7, 9, 1, 3, 7, 9, 1, 3]) % 10) % 10;
    // The eleventh digit must equal it; otherwise Checksum.
    return check == d[10] ? null : E.Checksum;
}
// TESTS
/// <summary>Checks century offsets and leap years.</summary>
[Fact]
public void ChecksCenturyOffsetsAndLeapYears()
{
    Assert.Null(Id.Validate("99810100006"));
    Assert.Null(Id.Validate("00222900009"));
    Assert.Null(Id.Validate("00610100006"));
    Assert.Equal(E.Date, Id.Validate("00422900009"));
    Assert.Equal(E.Checksum, Id.Validate("44051401358"));
}
