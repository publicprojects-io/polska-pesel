# polska-pesel-with-go

Validate the **National Identification Number (PESEL)** of **Poland** — PESEL (Powszechny Elektroniczny System Ewidencji Ludności) (Polska) — in Go.

- No runtime dependencies.
- One function to check a value, one type to carry a checked value.
- Every error names the rule that failed.
- Rules and worked examples are written down in a [specification](spec/index.md).
- The Go twin of the Rust crate [`polska-pesel`](https://github.com/publicprojects-io/polska-pesel/tree/main/implementations/rust): same rules, same results.

## Introduction

Eleven numeric digits in the form YYMMDDSSSSC: the date of birth (with month offset +20 for the 2000s, +40 for the 2100s, +60 for the 2200s, −20 for the 1800s), four serial digits (the penultimate digit encodes sex — odd male, even female), and a weighted Modulus-10 check digit. The PESEL is assigned shortly after birth and is permanent.

**Where to find it:** Polish ID card (dowód osobisty), passport, driving licence, birth certificate, and the obywatel.gov.pl portal.

| | |
|---|---|
| Country | Poland (Polska), ISO 3166 code `PL` |
| Identifier | National Identification Number (PESEL) |
| Native name | PESEL (Powszechny Elektroniczny System Ewidencji Ludności) |
| Check digit | yes, verified by this package |

People mistype identifiers. A check digit, where the scheme has one, catches most single-digit
mistakes and swapped neighbours; format and date rules catch much of the rest. Validating at
the point of entry turns a silent data-quality problem into an immediate, specific message.

Validation is not verification. A valid value is well formed; only the issuing authority can say
whether it was issued, and to whom.

## Installation

```sh
go get github.com/publicprojects-io/polska-pesel/implementations/go
```

The module needs Go 1.22 or later. Import it as `polska_pesel "github.com/publicprojects-io/polska-pesel/implementations/go"`.

## Quick start

```go
// A well-formed value passes.
polska_pesel.Validate("44051401359") // nil
polska_pesel.IsValid("44051401359") // true

// A malformed value fails with the rule it broke.
errors.Is(polska_pesel.Validate("§4051401359"), polska_pesel.Characters) // true
```

## Tutorial

### 1. Validate what the user typed

```go
package main

import (
	"fmt"

	polska_pesel "github.com/publicprojects-io/polska-pesel/implementations/go"
)

func main() {
	typed := "44051401359"
	if err := polska_pesel.Validate(typed); err == nil {
		// Accept the value.
		fmt.Println("accepted")
	}
	// Output:
	// accepted
}
```

### 2. Tell the user what is wrong

```go
package main

import (
	"errors"
	"fmt"

	polska_pesel "github.com/publicprojects-io/polska-pesel/implementations/go"
)

func main() {
	message := func(err error) string {
		switch {
		case errors.Is(err, polska_pesel.Characters):
			return "This number contains characters that are not allowed."
		case errors.Is(err, polska_pesel.Length):
			return "This number has the wrong number of characters."
		case errors.Is(err, polska_pesel.Checksum):
			return "This number looks mistyped: its check digit does not match."
		case errors.Is(err, polska_pesel.Date):
			return "The date of birth in this number is not a real date."
		case errors.Is(err, polska_pesel.Structure):
			return "This number does not follow the issuing rules."
		}
		return "This number is not valid."
	}

	fmt.Println(message(polska_pesel.Validate("§4051401359")))
	// Output:
	// This number contains characters that are not allowed.
}
```

### 3. Keep the validated value

```go
package main

import (
	"fmt"

	polska_pesel "github.com/publicprojects-io/polska-pesel/implementations/go"
)

func main() {
	id, err := polska_pesel.Parse("44051401359")
	if err != nil {
		panic(err)
	}
	fmt.Println(id)
	fmt.Printf("stored %d characters\n", len(id.String()))
	// Output:
	// 44051401359
	// stored 11 characters
}
```

### 4. Normalize before storing

```go
package main

import (
	"fmt"

	polska_pesel "github.com/publicprojects-io/polska-pesel/implementations/go"
)

func main() {
	fmt.Println(polska_pesel.Compact("44051401359"))
	// Output:
	// 44051401359
}
```

### 5. Check many values at once

```go
package main

import (
	"fmt"

	polska_pesel "github.com/publicprojects-io/polska-pesel/implementations/go"
)

func main() {
	inputs := []string{"44051401359", "§4051401359", ""}
	var accepted []string
	problems := 0
	for _, value := range inputs {
		if polska_pesel.IsValid(value) {
			accepted = append(accepted, value)
		} else {
			problems++
		}
	}
	fmt.Println(len(accepted), problems)
	// Output:
	// 1 2
}
```

### 6. Catch an invalid value

```go
package main

import (
	"errors"
	"fmt"

	polska_pesel "github.com/publicprojects-io/polska-pesel/implementations/go"
)

func main() {
	_, err := polska_pesel.Parse("§4051401359")
	var kind polska_pesel.ErrorKind
	fmt.Println(errors.As(err, &kind), kind == polska_pesel.Characters)
	fmt.Println(err)
	// Output:
	// true true
	// characters that cannot appear in this identifier
}
```

## Examples

Every row below is a test in this package.

| Input | Result |
|---|---|
| `44051401359` | `nil` |
| `44051401358` | `polska_pesel.Checksum` |
| `44131401359` | `polska_pesel.Date` |
| `4405140135` | `polska_pesel.Length` |
| `4405140135a` | `polska_pesel.Characters` |
| `99810100006` | `nil` |
| `00222900009` | `nil` |
| `00610100006` | `nil` |
| `00422900009` | `polska_pesel.Date` |
| `§4051401359` | `polska_pesel.Characters` |

## Format

11 numeric digits; assigned shortly after birth and unchanged for life.

## Validation rules

Eleven digits: YYMMDD with the month carrying the century (+80 for the 1800s, +20 for the 2000s, +40 for the 2100s, +60 for the 2200s), a serial, and a check digit from weights 1 3 7 9 1 3 7 9 1 3.

The rules run in order, and the first one broken is reported:

| Kind | Meaning for this identifier | Example input |
|---|---|---|
| `Characters` | a character outside the identifier's alphabet, such as a letter where only digits belong, a lower-case letter, or a symbol | `4405140135a` |
| `Length` | too few or too many characters once separators are removed | `4405140135` |
| `Date` | the embedded date of birth is not a real calendar date | `44131401359` |
| `Checksum` | the check digit or check letter does not match the rest of the number, which usually means a typing mistake | `44051401358` |

Nothing is repaired: a value is never trimmed, padded, re-cased or guessed. A value that breaks a
rule is reported, so the person who typed it can correct it.

## API

| Item | Purpose |
|---|---|
| `Validate(value string) error` | Check a value; on failure, return the `ErrorKind` of the rule it broke. |
| `IsValid(value string) bool` | Check a value when only yes or no matters. |
| `Compact(value string) string` | The normalized form that is validated and stored. |
| `PolskaPesel` | A validated value: `Parse` (returns an error), `String`, `MarshalText`, `UnmarshalText`; comparable with `==`. |
| `ErrorKind` | `Characters`, `Length`, `Checksum`, `Date`, `Structure`; implements `error`, so `errors.Is` and `errors.As` work. |

Every exported function is total over strings: none panics. Full documentation is in the Go doc comments (`go doc`).

## Design

- **Specification first.** [spec/index.md](spec/index.md) is the contract. A change to a rule
  changes the spec, the code, the Go doc comments and the tests together.
- **Report, never repair.** Invalid input is reported, not corrected.
- **Total.** Validation returns for every string, including empty strings and any Unicode. A
  test feeds it multi-byte characters at every position.
- **Standalone.** No runtime dependencies, and no code shared with the other identifier
  packages in its family: it carries its own copy of every helper it uses.
- **Strict.** `go vet` clean; byte-level ASCII tests, as the Rust crate's.
- **Same as Rust.** Results match the Rust crate `polska-pesel` for every input.

## Privacy and security

A national identifier is personal data, and in many countries a sensitive one. Validate it where
it is entered; store it only where it is needed; keep it out of logs, URLs, analytics and error
messages. This package never logs, stores or transmits anything, and its errors carry no part
of the input.

## Limitations

- A valid value is well formed, not necessarily issued, current or belonging to the person who
  presents it. Only the issuing authority can confirm that.
- Only published rules are applied. The check digit is verified.
- Rules follow the scheme as documented in the references below; issuing practice can change.

## Development

```sh
go test ./...   # unit tests, worked examples and the README examples
go vet ./...
```

## References

- [PESEL](https://en.wikipedia.org/wiki/PESEL)
- [Specification](spec/index.md)
- Lily Design System `polska-pesel-input` and `polska-pesel-view` components, whose documented format
  and validator this package follows.

## License

MIT, Apache-2.0, BSD-3-Clause, GPL-2.0-only, GPL-3.0-only, OGL-UK-3.0, CC-BY-SA-4.0; see [LICENSE.md](LICENSE.md).
