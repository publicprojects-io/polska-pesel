// ==== polska-pesel
private fun validateCompact(s: String): ErrorKind? {
    // Only digits (else CHARACTERS), exactly eleven (else LENGTH).
    checkDigits(s, 11)?.let { return it }
    // Digit values: d[0..6] date, d[6..10] serial (d[9] even for women), d[10] check digit.
    val d = digitsOf(s)
    // Positions 1-2 are the year within the century.
    val yy = field(s.substring(0, 2))
    // Positions 3-4 are the month plus a century offset (01-12, 21-32, 41-52, 61-72, 81-92).
    val monthField = field(s.substring(2, 4))
    // Positions 5-6 are the day.
    val dd = field(s.substring(4, 6))
    // Each block of twenty month values belongs to one century: +0 for the 1900s, +20 for the
    // 2000s, +40 for the 2100s, +60 for the 2200s, +80 for the 1800s. 100 and above cannot
    // encode any century, so it is a DATE error.
    val century = when (monthField / 20) {
        0 -> 1900
        1 -> 2000
        2 -> 2100
        3 -> 2200
        4 -> 1800
        else -> return ErrorKind.DATE
    }
    // With the century known, the real month is the remainder and the full date must exist
    // (leap years included); otherwise DATE.
    if (!isCalendarDate(century + yy, monthField % 20, dd)) {
        return ErrorKind.DATE
    }
    // Weights 1 3 7 9 repeat over the first ten digits. The check digit is what brings the
    // weighted sum up to a multiple of 10: 10 minus the last digit of the sum, with 10 -> 0.
    val check = (10 - weightedSum(d, intArrayOf(1, 3, 7, 9, 1, 3, 7, 9, 1, 3)) % 10) % 10
    // The eleventh digit must equal it; otherwise CHECKSUM.
    return if (check == d[10]) null else ErrorKind.CHECKSUM
}
// TESTS
@Test
fun checksCenturyOffsetsAndLeapYears() {
    expect("99810100006", null)
    expect("00222900009", null)
    expect("00610100006", null)
    expect("00422900009", ErrorKind.DATE)
    expect("44051401358", ErrorKind.CHECKSUM)
}
