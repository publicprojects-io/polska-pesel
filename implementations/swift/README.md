# polska-pesel-with-swift

Validate the **National Identification Number (PESEL)** of **Poland** — PESEL (Powszechny Elektroniczny System Ewidencji Ludności) (Polska) — in Swift.

- No runtime dependencies.
- One function to check a value, one type to carry a checked value.
- Every error names the rule that failed.
- Rules and worked examples are written down in a [specification](spec/index.md).
- The Swift twin of the Rust crate [`polska-pesel`](https://github.com/publicprojects-io/polska-pesel/tree/main/implementations/rust): same rules, same results.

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

Swift Package Manager, in `Package.swift`:

```swift
dependencies: [
    .package(url: "https://github.com/publicprojects-io/polska-pesel.git", from: "0.1.1"),
],
targets: [
    .target(name: "MyApp", dependencies: [
        .product(name: "PublicProjectsPolskaPesel", package: "polska-pesel-with-swift"),
    ]),
]
```

The package needs Swift 5.9 or later and imports nothing, not even Foundation, so it builds on macOS 10.15+, iOS 13+, tvOS 13+, watchOS 6+, Linux and Windows. Import it as `import PublicProjectsPolskaPesel`; the module is named `PublicProjectsPolskaPesel` and the type `PolskaPesel`, so they never shadow each other, and it can be used alongside the other identifier packages of this family.

## Quick start

```swift
import PublicProjectsPolskaPesel

// A well-formed value passes.
PolskaPesel.validate("44051401359") // nil
PolskaPesel.isValid("44051401359") // true

// A malformed value fails with the rule it broke.
PolskaPesel.validate("§4051401359") == .characters // true
```

## Tutorial

### 1. Validate what the user typed

```swift
import PublicProjectsPolskaPesel

let typed = "44051401359"
if PolskaPesel.validate(typed) == nil {
    // Accept the value.
    print("accepted")
}
// Prints:
// accepted
```

### 2. Tell the user what is wrong

```swift
import PublicProjectsPolskaPesel

func message(_ error: ErrorKind) -> String {
    switch error {
    case .characters:
        return "This number contains characters that are not allowed."
    case .length:
        return "This number has the wrong number of characters."
    case .checksum:
        return "This number looks mistyped: its check digit does not match."
    case .date:
        return "The date of birth in this number is not a real date."
    case .structure:
        return "This number does not follow the issuing rules."
    }
}

if let error = PolskaPesel.validate("§4051401359") {
    print(message(error))
}
// Prints:
// This number contains characters that are not allowed.
```

### 3. Keep the validated value

```swift
import PublicProjectsPolskaPesel

let id = try PolskaPesel.parse("44051401359")
print(id)
print("stored \(id.value.count) characters")
// Prints:
// 44051401359
// stored 11 characters
```

### 4. Normalize before storing

```swift
import PublicProjectsPolskaPesel

print(PolskaPesel.compact("44051401359"))
// Prints:
// 44051401359
```

### 5. Check many values at once

```swift
import PublicProjectsPolskaPesel

let inputs = ["44051401359", "§4051401359", ""]
let accepted = inputs.filter { PolskaPesel.isValid($0) }
print(accepted.count, inputs.count - accepted.count)
// Prints:
// 1 2
```

### 6. Catch an invalid value

```swift
import PublicProjectsPolskaPesel

do {
    _ = try PolskaPesel.parse("§4051401359")
} catch {
    print(error as? ErrorKind == .characters)
    print(error)
}
// Prints:
// true
// characters that cannot appear in this identifier
```

## Examples

Every row below is a test in this package.

| Input | Result |
|---|---|
| `44051401359` | `nil` |
| `44051401358` | `.checksum` |
| `44131401359` | `.date` |
| `4405140135` | `.length` |
| `4405140135a` | `.characters` |
| `99810100006` | `nil` |
| `00222900009` | `nil` |
| `00610100006` | `nil` |
| `00422900009` | `.date` |
| `§4051401359` | `.characters` |

## Format

11 numeric digits; assigned shortly after birth and unchanged for life.

## Validation rules

Eleven digits: YYMMDD with the month carrying the century (+80 for the 1800s, +20 for the 2000s, +40 for the 2100s, +60 for the 2200s), a serial, and a check digit from weights 1 3 7 9 1 3 7 9 1 3.

The rules run in order, and the first one broken is reported:

| Kind | Meaning for this identifier | Example input |
|---|---|---|
| `.characters` | a character outside the identifier's alphabet, such as a letter where only digits belong, a lower-case letter, or a symbol | `4405140135a` |
| `.length` | too few or too many characters once separators are removed | `4405140135` |
| `.date` | the embedded date of birth is not a real calendar date | `44131401359` |
| `.checksum` | the check digit or check letter does not match the rest of the number, which usually means a typing mistake | `44051401358` |

Nothing is repaired: a value is never trimmed, padded, re-cased or guessed. A value that breaks a
rule is reported, so the person who typed it can correct it.

## API

| Item | Purpose |
|---|---|
| `PolskaPesel.validate(_ value: String) -> ErrorKind?` | Check a value; `nil` when valid, otherwise the rule it broke. |
| `PolskaPesel.isValid(_ value: String) -> Bool` | Check a value when only yes or no matters. |
| `PolskaPesel.compact(_ value: String) -> String` | The normalized form that is validated and stored. |
| `PolskaPesel.parse(_ value: String) throws -> PolskaPesel` | Validate and keep the value; throws the `ErrorKind`. |
| `PolskaPesel.init?(_ description: String)` | Validate and keep the value, or `nil` (`LosslessStringConvertible`). |
| `PolskaPesel` | A validated value: `value` and `description` give the compact form; `Hashable`, `Comparable`, `Sendable`, `Codable` (a single string, validated when decoded). |
| `ErrorKind` | `.characters`, `.length`, `.checksum`, `.date`, `.structure`; an `Error`, `CaseIterable` and `Sendable` enum whose `rawValue` is the Rust variant name and whose `description` is the fixed message. |

Every function is total over strings: none traps or throws anything but an `ErrorKind`. Full documentation is in the Swift doc comments (Quick Help, DocC).

## Design

- **Specification first.** [spec/index.md](spec/index.md) is the contract. A change to a rule
  changes the spec, the code, the Swift doc comments and the tests together.
- **Report, never repair.** Invalid input is reported, not corrected.
- **Total.** Validation returns for every string, including empty strings and any Unicode. A
  test feeds it multi-byte characters at every position.
- **Standalone.** No runtime dependencies, and no code shared with the other identifier
  packages in its family: it carries its own copy of every helper it uses.
- **Strict.** Builds with `-warnings-as-errors`; no Foundation, no dependencies.
- **Bytes, not grapheme clusters.** Rules run on the UTF-8 bytes of the string, exactly as the Rust crate's do, so canonical equivalence and grapheme clustering never change a result; equality, hashing and ordering of values compare bytes too.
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
swift build -Xswiftc -warnings-as-errors
swift test   # unit tests, worked examples and the README examples
```

## References

- [PESEL](https://en.wikipedia.org/wiki/PESEL)
- [Specification](spec/index.md)
- Lily Design System `polska-pesel-input` and `polska-pesel-view` components, whose documented format
  and validator this package follows.

## License

MIT, Apache-2.0, BSD-3-Clause, GPL-2.0-only, GPL-3.0-only, OGL-UK-3.0, CC-BY-SA-4.0; see [LICENSE.md](LICENSE.md).
