# polska-pesel-with-java

Validate the **National Identification Number (PESEL)** of **Poland** — PESEL (Powszechny Elektroniczny System Ewidencji Ludności) (Polska) — in Java.

- No runtime dependencies.
- One function to check a value, one type to carry a checked value.
- Every error names the rule that failed.
- Rules and worked examples are written down in a [specification](spec/index.md).
- The Java twin of the Rust crate [`polska-pesel`](https://github.com/publicprojects-io/polska-pesel/tree/main/implementations/rust): same rules, same results.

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

Maven:

```xml
<dependency>
  <groupId>io.publicprojects</groupId>
  <artifactId>polska-pesel-with-java</artifactId>
  <version>0.1.1</version>
</dependency>
```

Gradle:

```kotlin
implementation("io.publicprojects:polska-pesel-with-java:0.1.1")
```

The package needs Java 17 or later. Its Java package is `io.publicprojects.polska_pesel` (the JPMS module has the same name), so it can be used alongside the other identifier packages of this family.

## Quick start

```java
import io.publicprojects.polska_pesel.PolskaPesel;

// A well-formed value passes.
PolskaPesel.validate("44051401359"); // Optional.empty
PolskaPesel.isValid("44051401359"); // true

// A malformed value fails with the rule it broke.
PolskaPesel.validate("\u00a74051401359"); // Optional[CHARACTERS]
```

## Tutorial

### 1. Validate what the user typed

```java
import io.publicprojects.polska_pesel.PolskaPesel;
import io.publicprojects.polska_pesel.ErrorKind;
import io.publicprojects.polska_pesel.IdentifierException;
import java.util.List;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;

String typed = "44051401359";
if (PolskaPesel.validate(typed).isEmpty()) {
    // Accept the value.
}
assertTrue(PolskaPesel.isValid(typed));
```

### 2. Tell the user what is wrong

```java
import io.publicprojects.polska_pesel.PolskaPesel;
import io.publicprojects.polska_pesel.ErrorKind;
import io.publicprojects.polska_pesel.IdentifierException;
import java.util.List;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;

java.util.function.Function<ErrorKind, String> message = error -> switch (error) {
        case CHARACTERS -> "This number contains characters that are not allowed.";
        case LENGTH -> "This number has the wrong number of characters.";
        case CHECKSUM -> "This number looks mistyped: its check digit does not match.";
        case DATE -> "The date of birth in this number is not a real date.";
        case STRUCTURE -> "This number does not follow the issuing rules.";
};

Optional<ErrorKind> error = PolskaPesel.validate("\u00a74051401359");
assertEquals("This number contains characters that are not allowed.", error.map(message).orElse(""));
```

### 3. Keep the validated value

```java
import io.publicprojects.polska_pesel.PolskaPesel;
import io.publicprojects.polska_pesel.ErrorKind;
import io.publicprojects.polska_pesel.IdentifierException;
import java.util.List;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;

PolskaPesel id = PolskaPesel.parse("44051401359");
assertEquals("44051401359", id.value());
assertEquals("stored 11 characters", "stored " + id.value().length() + " characters");
```

### 4. Normalize before storing

```java
import io.publicprojects.polska_pesel.PolskaPesel;
import io.publicprojects.polska_pesel.ErrorKind;
import io.publicprojects.polska_pesel.IdentifierException;
import java.util.List;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;

assertEquals("44051401359", PolskaPesel.compact("44051401359"));
```

### 5. Check many values at once

```java
import io.publicprojects.polska_pesel.PolskaPesel;
import io.publicprojects.polska_pesel.ErrorKind;
import io.publicprojects.polska_pesel.IdentifierException;
import java.util.List;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;

List<String> inputs = List.of("44051401359", "\u00a74051401359", "");
List<String> accepted = inputs.stream().filter(PolskaPesel::isValid).toList();
assertEquals(List.of("44051401359"), accepted);

long problems = inputs.stream().map(PolskaPesel::validate).filter(Optional::isPresent).count();
assertEquals(2, problems);
```

### 6. Catch an invalid value

```java
import io.publicprojects.polska_pesel.PolskaPesel;
import io.publicprojects.polska_pesel.ErrorKind;
import io.publicprojects.polska_pesel.IdentifierException;
import java.util.List;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;

IdentifierException thrown = assertThrows(IdentifierException.class, () -> PolskaPesel.parse("\u00a74051401359"));
assertEquals(ErrorKind.CHARACTERS, thrown.kind());
assertTrue(PolskaPesel.tryParse("\u00a74051401359").isEmpty());
```

## Examples

Every row below is a test in this package.

| Input | Result |
|---|---|
| `44051401359` | `Optional.empty()` |
| `44051401358` | `Optional.of(ErrorKind.CHECKSUM)` |
| `44131401359` | `Optional.of(ErrorKind.DATE)` |
| `4405140135` | `Optional.of(ErrorKind.LENGTH)` |
| `4405140135a` | `Optional.of(ErrorKind.CHARACTERS)` |
| `99810100006` | `Optional.empty()` |
| `00222900009` | `Optional.empty()` |
| `00610100006` | `Optional.empty()` |
| `00422900009` | `Optional.of(ErrorKind.DATE)` |
| `§4051401359` | `Optional.of(ErrorKind.CHARACTERS)` |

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
| `PolskaPesel.validate(String) : Optional<ErrorKind>` | Check a value; on failure, name the rule it broke. |
| `PolskaPesel.isValid(String) : boolean` | Check a value when only yes or no matters. |
| `PolskaPesel.compact(String) : String` | The normalized form that is validated and stored. |
| `PolskaPesel` | A validated value: `parse` (throws), `tryParse` (returns `Optional`), `value`, `toString`, `equals`, `hashCode`, `compareTo`. |
| `ErrorKind` | `CHARACTERS`, `LENGTH`, `CHECKSUM`, `DATE`, `STRUCTURE`; `description()` gives a fixed description. |
| `IdentifierException` | Thrown by `parse`; `kind()` names the rule. Extends `IllegalArgumentException`. |

A null string is a programming error, not invalid data: every method throws `NullPointerException` for it. Full documentation is in the Javadoc.

## Design

- **Specification first.** [spec/index.md](spec/index.md) is the contract. A change to a rule
  changes the spec, the code, the Javadoc and the tests together.
- **Report, never repair.** Invalid input is reported, not corrected.
- **Total.** Validation returns for every string, including empty strings and any Unicode. A
  test feeds it multi-byte characters at every position.
- **Standalone.** No runtime dependencies, and no code shared with the other identifier
  packages in its family: it carries its own copy of every helper it uses.
- **Strict.** Compiled with `-Xlint:all -Werror`; the class is final and immutable.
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
mvn verify        # compile with all lint warnings as errors, then run the tests
mvn javadoc:javadoc
```

## References

- [PESEL](https://en.wikipedia.org/wiki/PESEL)
- [Specification](spec/index.md)
- Lily Design System `polska-pesel-input` and `polska-pesel-view` components, whose documented format
  and validator this package follows.

## License

MIT, Apache-2.0, BSD-3-Clause, GPL-2.0-only, GPL-3.0-only, OGL-UK-3.0, CC-BY-SA-4.0; see [LICENSE.md](LICENSE.md).
