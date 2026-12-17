# polska-pesel-with-kotlin

Validate the **National Identification Number (PESEL)** of **Poland** — PESEL (Powszechny Elektroniczny System Ewidencji Ludności) (Polska) — in Kotlin.

- No runtime dependencies.
- One function to check a value, one type to carry a checked value.
- Every error names the rule that failed.
- Rules and worked examples are written down in a [specification](spec/index.md).
- The Kotlin twin of the Rust crate [`polska-pesel`](https://github.com/publicprojects-io/polska-pesel/tree/main/implementations/rust): same rules, same results.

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

Gradle (Kotlin DSL):

```kotlin
implementation("io.publicprojects:polska-pesel-with-kotlin:0.1.0")
```

Maven:

```xml
<dependency>
  <groupId>io.publicprojects</groupId>
  <artifactId>polska-pesel-with-kotlin</artifactId>
  <version>0.1.0</version>
</dependency>
```

The package targets the JVM, Java 17 or later, and its only runtime dependency is the Kotlin standard library. Its Kotlin package is `io.publicprojects.polska_pesel`, so it can be used alongside the other identifier packages of this family. It is usable from Java too: the companion functions are `@JvmStatic`.

## Quick start

```kotlin
import io.publicprojects.polska_pesel.PolskaPesel

// A well-formed value passes.
PolskaPesel.validate("44051401359") // null
PolskaPesel.isValid("44051401359") // true

// A malformed value fails with the rule it broke.
PolskaPesel.validate("\u00a74051401359") // ErrorKind.CHARACTERS
```

## Tutorial

### 1. Validate what the user typed

```kotlin
import io.publicprojects.polska_pesel.PolskaPesel
import io.publicprojects.polska_pesel.ErrorKind
import io.publicprojects.polska_pesel.IdentifierException
import kotlin.test.*

val typed = "44051401359"
if (PolskaPesel.validate(typed) == null) {
    // Accept the value.
}
assertTrue(PolskaPesel.isValid(typed))
```

### 2. Tell the user what is wrong

```kotlin
import io.publicprojects.polska_pesel.PolskaPesel
import io.publicprojects.polska_pesel.ErrorKind
import io.publicprojects.polska_pesel.IdentifierException
import kotlin.test.*

fun message(error: ErrorKind): String = when (error) {
    ErrorKind.CHARACTERS -> "This number contains characters that are not allowed."
    ErrorKind.LENGTH -> "This number has the wrong number of characters."
    ErrorKind.CHECKSUM -> "This number looks mistyped: its check digit does not match."
    ErrorKind.DATE -> "The date of birth in this number is not a real date."
    ErrorKind.STRUCTURE -> "This number does not follow the issuing rules."
}

val error = PolskaPesel.validate("\u00a74051401359")
assertEquals("This number contains characters that are not allowed.", error?.let { message(it) })
```

### 3. Keep the validated value

```kotlin
import io.publicprojects.polska_pesel.PolskaPesel
import io.publicprojects.polska_pesel.ErrorKind
import io.publicprojects.polska_pesel.IdentifierException
import kotlin.test.*

val id = PolskaPesel.parse("44051401359")
assertEquals("44051401359", id.value)
assertEquals("stored 11 characters", "stored ${id.value.length} characters")
```

### 4. Normalize before storing

```kotlin
import io.publicprojects.polska_pesel.PolskaPesel
import io.publicprojects.polska_pesel.ErrorKind
import io.publicprojects.polska_pesel.IdentifierException
import kotlin.test.*

assertEquals("44051401359", PolskaPesel.compact("44051401359"))
```

### 5. Check many values at once

```kotlin
import io.publicprojects.polska_pesel.PolskaPesel
import io.publicprojects.polska_pesel.ErrorKind
import io.publicprojects.polska_pesel.IdentifierException
import kotlin.test.*

val inputs = listOf("44051401359", "\u00a74051401359", "")
val accepted = inputs.filter { PolskaPesel.isValid(it) }
assertEquals(listOf("44051401359"), accepted)

val problems = inputs.mapNotNull { PolskaPesel.validate(it) }
assertEquals(2, problems.size)
```

### 6. Catch an invalid value

```kotlin
import io.publicprojects.polska_pesel.PolskaPesel
import io.publicprojects.polska_pesel.ErrorKind
import io.publicprojects.polska_pesel.IdentifierException
import kotlin.test.*

val thrown = assertFailsWith<IdentifierException> { PolskaPesel.parse("\u00a74051401359") }
assertEquals(ErrorKind.CHARACTERS, thrown.kind)
assertNull(PolskaPesel.parseOrNull("\u00a74051401359"))
```

## Examples

Every row below is a test in this package.

| Input | Result |
|---|---|
| `44051401359` | `null` |
| `44051401358` | `ErrorKind.CHECKSUM` |
| `44131401359` | `ErrorKind.DATE` |
| `4405140135` | `ErrorKind.LENGTH` |
| `4405140135a` | `ErrorKind.CHARACTERS` |
| `99810100006` | `null` |
| `00222900009` | `null` |
| `00610100006` | `null` |
| `00422900009` | `ErrorKind.DATE` |
| `§4051401359` | `ErrorKind.CHARACTERS` |

## Format

11 numeric digits; assigned shortly after birth and unchanged for life.

## Validation rules

Eleven digits: YYMMDD with the month carrying the century (+80 for the 1800s, +20 for the 2000s, +40 for the 2100s, +60 for the 2200s), a serial, and a check digit from weights 1 3 7 9 1 3 7 9 1 3.

The rules run in order, and the first one broken is reported:

| Kind | Meaning for this identifier | Example input |
|---|---|---|
| `ErrorKind.CHARACTERS` | a character outside the identifier's alphabet, such as a letter where only digits belong, a lower-case letter, or a symbol | `4405140135a` |
| `ErrorKind.LENGTH` | too few or too many characters once separators are removed | `4405140135` |
| `ErrorKind.DATE` | the embedded date of birth is not a real calendar date | `44131401359` |
| `ErrorKind.CHECKSUM` | the check digit or check letter does not match the rest of the number, which usually means a typing mistake | `44051401358` |

Nothing is repaired: a value is never trimmed, padded, re-cased or guessed. A value that breaks a
rule is reported, so the person who typed it can correct it.

## API

| Item | Purpose |
|---|---|
| `PolskaPesel.validate(value: String): ErrorKind?` | Check a value; on failure, name the rule it broke (`null` means valid). |
| `PolskaPesel.isValid(value: String): Boolean` | Check a value when only yes or no matters. |
| `PolskaPesel.compact(value: String): String` | The normalized form that is validated and stored. |
| `PolskaPesel` | A validated value: `parse` (throws), `parseOrNull`, `value`, `toString`, `equals`, `hashCode`, `compareTo`. |
| `ErrorKind` | `CHARACTERS`, `LENGTH`, `CHECKSUM`, `DATE`, `STRUCTURE`; `description` gives a fixed description. |
| `IdentifierException` | Thrown by `parse`; `kind` names the rule. Extends `IllegalArgumentException`. |

Parameters are non-null `String`s; a Java caller passing null gets a `NullPointerException`, a programming error rather than invalid data. Full documentation is in the KDoc.

## Design

- **Specification first.** [spec/index.md](spec/index.md) is the contract. A change to a rule
  changes the spec, the code, the KDoc and the tests together.
- **Report, never repair.** Invalid input is reported, not corrected.
- **Total.** Validation returns for every string, including empty strings and any Unicode. A
  test feeds it multi-byte characters at every position.
- **Standalone.** No runtime dependencies, and no code shared with the other identifier
  packages in its family: it carries its own copy of every helper it uses.
- **Strict.** Compiled with all warnings as errors; `PolskaPesel` is a final, immutable class (a plain class rather than a value class, so that Java callers see ordinary, unmangled method names).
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
mvn verify        # compile with all warnings (and -Wextra checks) as errors, then run the tests
```

## References

- [PESEL](https://en.wikipedia.org/wiki/PESEL)
- [Specification](spec/index.md)
- Lily Design System `polska-pesel-input` and `polska-pesel-view` components, whose documented format
  and validator this package follows.

## License

MIT, Apache-2.0, BSD-3-Clause, GPL-2.0-only, GPL-3.0-only, OGL-UK-3.0, CC-BY-SA-4.0; see [LICENSE.md](LICENSE.md).
