# polska-pesel-with-c

Validate the **National Identification Number (PESEL)** of **Poland** — PESEL (Powszechny Elektroniczny System Ewidencji Ludności) (Polska) — in C.

- No runtime dependencies.
- One function to check a value, one type to carry a checked value.
- Every error names the rule that failed.
- Rules and worked examples are written down in a [specification](spec/index.md).
- The C twin of the Rust crate [`polska-pesel`](https://github.com/publicprojects-io/polska-pesel/tree/main/implementations/rust): same rules, same results.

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

Copy `include/polska_pesel.h` and `src/polska_pesel.c` into your project, or build the static library:

```sh
make            # build/libpolska_pesel.a
make test       # unit tests, worked examples, README examples, and a sanitizer run
```

or with CMake:

```sh
cmake -S . -B build/cmake && cmake --build build/cmake && ctest --test-dir build/cmake
```

The library needs a C11 compiler and nothing else: no allocation in the common case, no global state, no locale. Include it as `#include "polska_pesel.h"`.

## Quick start

```c
#include "polska_pesel.h"

/* A well-formed value passes. */
polska_pesel_validate("44051401359"); /* POLSKA_PESEL_OK */
polska_pesel_is_valid("44051401359"); /* true */

/* A malformed value fails with the rule it broke. */
polska_pesel_validate("§4051401359"); /* POLSKA_PESEL_CHARACTERS */
```

## Tutorial

### 1. Validate what the user typed

```c
#include <assert.h>
#include "polska_pesel.h"

void example_validate(void) {
    const char *typed = "44051401359";
    if (polska_pesel_validate(typed) == POLSKA_PESEL_OK) {
        /* Accept the value. */
    }
    assert(polska_pesel_is_valid(typed));
}
```

### 2. Tell the user what is wrong

```c
#include <assert.h>
#include <string.h>
#include "polska_pesel.h"

static const char *message(polska_pesel_result result) {
    switch (result) {
    case POLSKA_PESEL_OK:
        return "";
    case POLSKA_PESEL_CHARACTERS:
        return "This number contains characters that are not allowed.";
    case POLSKA_PESEL_LENGTH:
        return "This number has the wrong number of characters.";
    case POLSKA_PESEL_CHECKSUM:
        return "This number looks mistyped: its check digit does not match.";
    case POLSKA_PESEL_DATE:
        return "The date of birth in this number is not a real date.";
    case POLSKA_PESEL_STRUCTURE:
        return "This number does not follow the issuing rules.";
    }
    return "This number is not valid.";
}

void example_message(void) {
    assert(strcmp(message(polska_pesel_validate("§4051401359")), "This number contains characters that are not allowed.") == 0);
}
```

### 3. Keep the validated value

```c
#include <assert.h>
#include <string.h>
#include "polska_pesel.h"

void example_parse(void) {
    polska_pesel_value id;
    if (polska_pesel_parse("44051401359", &id) == POLSKA_PESEL_OK) {
        /* id.compact holds the compact form, ready to store. */
        assert(strcmp(id.compact, "44051401359") == 0);
    }
}
```

### 4. Normalize before storing

```c
#include <assert.h>
#include <string.h>
#include "polska_pesel.h"

void example_compact(void) {
    char out[64];
    /* Returns the length the compact form needs, like snprintf. */
    size_t needed = polska_pesel_compact("44051401359", out, sizeof out);
    assert(needed < sizeof out);
    assert(strcmp(out, "44051401359") == 0);
}
```

### 5. Check many values at once

```c
#include <assert.h>
#include "polska_pesel.h"

void example_many(void) {
    const char *inputs[] = {"44051401359", "§4051401359", ""};
    size_t accepted = 0;
    size_t problems = 0;
    for (size_t i = 0; i < sizeof inputs / sizeof inputs[0]; i++) {
        if (polska_pesel_is_valid(inputs[i])) {
            accepted++;
        } else {
            problems++;
        }
    }
    assert(accepted == 1 && problems == 2);
}
```

### 6. Describe an invalid value

```c
#include <assert.h>
#include <string.h>
#include "polska_pesel.h"

void example_describe(void) {
    polska_pesel_result result = polska_pesel_validate("§4051401359");
    assert(result == POLSKA_PESEL_CHARACTERS);
    /* The description names the rule; it never contains any part of the input. */
    assert(strcmp(polska_pesel_describe(result), "characters that cannot appear in this identifier") == 0);
}
```

## Examples

Every row below is a test in this package.

| Input | Result |
|---|---|
| `44051401359` | `POLSKA_PESEL_OK` |
| `44051401358` | `POLSKA_PESEL_CHECKSUM` |
| `44131401359` | `POLSKA_PESEL_DATE` |
| `4405140135` | `POLSKA_PESEL_LENGTH` |
| `4405140135a` | `POLSKA_PESEL_CHARACTERS` |
| `99810100006` | `POLSKA_PESEL_OK` |
| `00222900009` | `POLSKA_PESEL_OK` |
| `00610100006` | `POLSKA_PESEL_OK` |
| `00422900009` | `POLSKA_PESEL_DATE` |
| `§4051401359` | `POLSKA_PESEL_CHARACTERS` |

## Format

11 numeric digits; assigned shortly after birth and unchanged for life.

## Validation rules

Eleven digits: YYMMDD with the month carrying the century (+80 for the 1800s, +20 for the 2000s, +40 for the 2100s, +60 for the 2200s), a serial, and a check digit from weights 1 3 7 9 1 3 7 9 1 3.

The rules run in order, and the first one broken is reported:

| Kind | Meaning for this identifier | Example input |
|---|---|---|
| `POLSKA_PESEL_CHARACTERS` | a character outside the identifier's alphabet, such as a letter where only digits belong, a lower-case letter, or a symbol | `4405140135a` |
| `POLSKA_PESEL_LENGTH` | too few or too many characters once separators are removed | `4405140135` |
| `POLSKA_PESEL_DATE` | the embedded date of birth is not a real calendar date | `44131401359` |
| `POLSKA_PESEL_CHECKSUM` | the check digit or check letter does not match the rest of the number, which usually means a typing mistake | `44051401358` |

Nothing is repaired: a value is never trimmed, padded, re-cased or guessed. A value that breaks a
rule is reported, so the person who typed it can correct it.

## API

| Item | Purpose |
|---|---|
| `polska_pesel_result polska_pesel_validate(const char *value)` | Check a value: `POLSKA_PESEL_OK`, or the kind of the first rule it broke. |
| `bool polska_pesel_is_valid(const char *value)` | Check a value when only yes or no matters. |
| `size_t polska_pesel_compact(const char *value, char *out, size_t out_size)` | Write the normalized form that is validated and stored; returns the length it needs, like `snprintf`. |
| `polska_pesel_validate_n`, `polska_pesel_is_valid_n`, `polska_pesel_compact_n` | The same, for a string given by pointer and length (which may hold NUL bytes). |
| `polska_pesel_result polska_pesel_parse(const char *value, polska_pesel_value *out)` | Validate and keep the compact form in a `polska_pesel_value`. |
| `const char *polska_pesel_describe(polska_pesel_result result)` | A short description of the rule, which never contains any part of the input. |
| `polska_pesel_result` | `POLSKA_PESEL_OK` (0), `POLSKA_PESEL_CHARACTERS`, `POLSKA_PESEL_LENGTH`, `POLSKA_PESEL_CHECKSUM`, `POLSKA_PESEL_DATE`, `POLSKA_PESEL_STRUCTURE`. |

Every function is total over NUL-terminated strings, of any length and any bytes, and never reads or writes out of bounds. A `NULL` value is rejected as `POLSKA_PESEL_CHARACTERS` (and compacts to the empty string). Every public symbol starts with `polska_pesel_` or `POLSKA_PESEL_`, so this library links together with the other libraries of its family. Full documentation is in the Doxygen comments of `include/polska_pesel.h`.

## Design

- **Specification first.** [spec/index.md](spec/index.md) is the contract. A change to a rule
  changes the spec, the code, the Doxygen comments and the tests together.
- **Report, never repair.** Invalid input is reported, not corrected.
- **Total.** Validation returns for every string, including empty strings and any Unicode. A
  test feeds it multi-byte characters at every position.
- **Standalone.** No runtime dependencies, and no code shared with the other identifier
  packages in its family: it carries its own copy of every helper it uses.
- **Strict.** Built with `-std=c11 -Wall -Wextra -Wpedantic -Werror -Wconversion -Wsign-conversion`, and tested under AddressSanitizer and UndefinedBehaviorSanitizer; byte-level ASCII tests, as the Rust crate's.
- **No allocation in the common case.** The compact form is built in a 256-byte stack buffer; only a compact form longer than that (far beyond any identifier) is built on the heap, so even a very long string gets exactly the Rust crate's answer.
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
make test    # unit tests, worked examples, README examples, sanitizer run
make clean
```

## References

- [PESEL](https://en.wikipedia.org/wiki/PESEL)
- [Specification](spec/index.md)
- Lily Design System `polska-pesel-input` and `polska-pesel-view` components, whose documented format
  and validator this package follows.

## License

MIT, Apache-2.0, BSD-3-Clause, GPL-2.0-only, GPL-3.0-only, OGL-UK-3.0, CC-BY-SA-4.0; see [LICENSE.md](LICENSE.md).
