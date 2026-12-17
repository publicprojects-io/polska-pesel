// Package polska_pesel validates the National Identification Number (PESEL) of Poland (PESEL
// (Powszechny Elektroniczny System Ewidencji Ludności)).
//
// Eleven numeric digits in the form YYMMDDSSSSC: the date of birth (with month offset +20 for the
// 2000s, +40 for the 2100s, +60 for the 2200s, −20 for the 1800s), four serial digits (the
// penultimate digit encodes sex — odd male, even female), and a weighted Modulus-10 check digit.
// The PESEL is assigned shortly after birth and is permanent.
//
// Eleven digits: YYMMDD with the month carrying the century (+80 for the 1800s, +20 for the 2000s,
// +40 for the 2100s, +60 for the 2200s), a serial, and a check digit from weights 1 3 7 9 1 3 7 9 1
// 3.
//
// The rules are tried in order and the first one broken is reported:
//
//   - Characters: a character outside the identifier's alphabet, such as a letter where only digits belong, a lower-case letter, or a symbol.
//   - Length: too few or too many characters once separators are removed.
//   - Date: the embedded date of birth is not a real calendar date.
//   - Checksum: the check digit or check letter does not match the rest of the number, which usually means a typing mistake.
//
// Nothing is repaired: a value is never trimmed to length, padded, re-cased or guessed. A value
// that passes is well formed; it does not prove that the identifier was issued.
//
// This module is the Go twin of the Rust crate polska-pesel: same rules, same error kinds, same
// worked examples. The contract is in spec/index.md.
package polska_pesel

// ErrorKind is why an identifier failed validation: which rule it broke. It implements error,
// and its message never contains any part of the input, so it is safe to log. The kinds are the
// same in every identifier module of this family, and match the Rust crates' Error variants.
type ErrorKind int

// none is the internal "no rule broken" result of the validator; Validate turns it into nil.
const none ErrorKind = -1

const (
	// Characters: Characters that cannot appear in this identifier. For this identifier: a character
	// outside the identifier's alphabet, such as a letter where only digits belong, a lower-case
	// letter, or a symbol.
	Characters ErrorKind = iota

	// Length: The wrong number of characters. For this identifier: too few or too many characters once
	// separators are removed.
	Length

	// Checksum: The check digit or check letter does not match. For this identifier: the check digit
	// or check letter does not match the rest of the number, which usually means a typing mistake.
	Checksum

	// Date: An embedded date of birth that is not a real calendar date. For this identifier: the
	// embedded date of birth is not a real calendar date.
	Date

	// Structure: Another structural rule of the scheme (an unassigned prefix, a reserved block, an
	// impossible serial). Never reported by this identifier; it exists so that every identifier
	// package has the same error kinds.
	Structure
)

// Error returns a short lower-case description of the rule, the same text as the Rust crate's
// Display. It never contains any part of the input.
func (k ErrorKind) Error() string {
	switch k {
	case Characters:
		return "characters that cannot appear in this identifier"
	case Length:
		return "the wrong number of characters"
	case Checksum:
		return "the check digit or check letter does not match"
	case Date:
		return "an embedded date that is not a real calendar date"
	case Structure:
		return "a structural rule of the scheme is broken"
	}
	return "unknown error kind"
}

// String returns the kind's name, such as "Checksum".
func (k ErrorKind) String() string {
	switch k {
	case Characters:
		return "Characters"
	case Length:
		return "Length"
	case Checksum:
		return "Checksum"
	case Date:
		return "Date"
	case Structure:
		return "Structure"
	}
	return "ErrorKind(?)"
}

// Validate validates a National Identification Number (PESEL) (Poland). The value is first reduced
// to its Compact form; the rules then run in order and the first one broken is returned as an
// ErrorKind. It returns nil when every rule passes. A passing value is well formed; it is not proof
// that the identifier was issued.
func Validate(value string) error {
	// Separators are removed first, then the identifier's own rules run on what remains.
	if k := validateCompact(compactUnchecked(value)); k != none {
		return k
	}
	return nil
}

// IsValid reports whether Validate accepts the identifier.
func IsValid(value string) bool {
	return Validate(value) == nil
}

// Compact returns the form that is validated and stored. The identifier with its separators (space,
// dot, dash, slash) removed; nothing else is touched. It never fails: validation, not
// normalization, decides whether a value is acceptable. Applying it twice gives the same result as
// applying it once.
func Compact(value string) string {
	return compactUnchecked(value)
}

// PolskaPesel is a National Identification Number (PESEL) (Poland) that has passed Validate, held
// in its Compact form. Make one with Parse; two spellings of one identifier give equal values. The
// zero value holds an empty string and was never validated.
type PolskaPesel struct {
	value string
}

// Parse validates the identifier and keeps its Compact form. The error, when not nil, is the
// ErrorKind of the first rule broken.
func Parse(value string) (PolskaPesel, error) {
	normalized := compactUnchecked(value)
	if k := validateCompact(normalized); k != none {
		return PolskaPesel{}, k
	}
	return PolskaPesel{value: normalized}, nil
}

// String returns the Compact form, without separators.
func (id PolskaPesel) String() string {
	return id.value
}

// MarshalText returns the Compact form, so encoding/json writes the identifier as a string.
func (id PolskaPesel) MarshalText() ([]byte, error) {
	return []byte(id.value), nil
}

// UnmarshalText validates the text as Parse does.
func (id *PolskaPesel) UnmarshalText(text []byte) error {
	parsed, err := Parse(string(text))
	if err != nil {
		return err
	}
	*id = parsed
	return nil
}

// ---------------------------------------------------------------------------------------------
// The validator. It receives the compact form and applies the scheme's rules in order,
// returning the first rule broken, or none when every rule passes. It returns exactly what the
// Rust crate's validator returns for the same input.

func validateCompact(s string) ErrorKind {
	// Only digits (else Characters), exactly eleven (else Length).
	if e := checkDigits(s, 11); e != none {
		return e
	}
	// Digit values: d[0..6] date, d[6..10] serial (d[9] even for women), d[10] check digit.
	d := digitsOf(s)
	// Positions 1-2 are the year within the century.
	yy := field(s[0:2])
	// Positions 3-4 are the month plus a century offset (01-12, 21-32, 41-52, 61-72, 81-92).
	monthField := field(s[2:4])
	// Positions 5-6 are the day.
	dd := field(s[4:6])
	// Each block of twenty month values belongs to one century: +0 for the 1900s, +20 for the
	// 2000s, +40 for the 2100s, +60 for the 2200s, +80 for the 1800s. 100 and above cannot
	// encode any century, so it is a Date error.
	var century int
	switch monthField / 20 {
	case 0:
		century = 1900
	case 1:
		century = 2000
	case 2:
		century = 2100
	case 3:
		century = 2200
	case 4:
		century = 1800
	default:
		return Date
	}
	// With the century known, the real month is the remainder and the full date must exist
	// (leap years included); otherwise Date.
	if !isCalendarDate(century+yy, monthField%20, dd) {
		return Date
	}
	// Weights 1 3 7 9 repeat over the first ten digits. The check digit is what brings the
	// weighted sum up to a multiple of 10: 10 minus the last digit of the sum, with 10 -> 0.
	check := (10 - weightedSum(d, []int{1, 3, 7, 9, 1, 3, 7, 9, 1, 3})%10) % 10
	// The eleventh digit must equal it; otherwise Checksum.
	if check == d[10] {
		return none
	}
	return Checksum
}

// compactUnchecked removes separators; see Compact.
func compactUnchecked(value string) string {
	return stripSeparators(value)
}

// ---------------------------------------------------------------------------------------------
// Private helpers. Each identifier module carries its own copy of the helpers it uses, so the
// modules share no code and have no dependencies.

// stripSeparators returns the identifier with its separators (space, dot, dash, slash)
// removed; nothing else is touched.
func stripSeparators(value string) string {
	out := make([]byte, 0, len(value))
	for i := 0; i < len(value); i++ {
		switch value[i] {
		case ' ', '.', '-', '/':
		default:
			out = append(out, value[i])
		}
	}
	return string(out)
}

// isDigits reports whether s is non-empty and every byte is an ASCII digit.
func isDigits(s string) bool {
	if len(s) == 0 {
		return false
	}
	for i := 0; i < len(s); i++ {
		if s[i] < '0' || s[i] > '9' {
			return false
		}
	}
	return true
}

// checkDigits requires every byte to be a digit (else Characters) and the length to be one of
// the allowed lengths (else Length); it returns none when both hold.
func checkDigits(s string, lengths ...int) ErrorKind {
	if !isDigits(s) {
		return Characters
	}
	for _, length := range lengths {
		if len(s) == length {
			return none
		}
	}
	return Length
}

// digitsOf returns the value of each byte of an all-digit string.
func digitsOf(s string) []int {
	digits := make([]int, len(s))
	for i := 0; i < len(s); i++ {
		digits[i] = int(s[i]) - '0'
	}
	return digits
}

// number returns the decimal value of an all-digit string; a value too large saturates at MaxUint64.
func number(s string) uint64 {
	const maxUint64 = ^uint64(0)
	var n uint64
	for i := 0; i < len(s); i++ {
		d := uint64(s[i] - '0')
		if n > (maxUint64-d)/10 {
			n = maxUint64
		} else {
			n = n*10 + d
		}
	}
	return n
}

// field returns the decimal value of a short all-digit field (a day, a month, a year); saturates at MaxInt32.
func field(s string) int {
	const maxInt32 = 1<<31 - 1
	n := number(s)
	if n > maxInt32 {
		return maxInt32
	}
	return int(n)
}

// weightedSum returns the sum of each digit times its weight, over as many digits as both
// slices have.
func weightedSum(digits []int, weights []int) int {
	sum := 0
	for i := 0; i < len(digits) && i < len(weights); i++ {
		sum += digits[i] * weights[i]
	}
	return sum
}

// isCalendarDate reports whether year, month (1 to 12) and day name a real calendar day; the
// year is a full year.
func isCalendarDate(year, month, day int) bool {
	leap := (year%4 == 0 && year%100 != 0) || year%400 == 0
	last := 0
	switch month {
	case 1, 3, 5, 7, 8, 10, 12:
		last = 31
	case 4, 6, 9, 11:
		last = 30
	case 2:
		if leap {
			last = 29
		} else {
			last = 28
		}
	}
	return day >= 1 && day <= last
}
