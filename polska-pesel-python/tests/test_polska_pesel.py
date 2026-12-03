"""
Tests for publicprojects_polska_pesel.

The contract in spec/index.md, the worked examples, and the scheme's own cases.
"""

from __future__ import annotations

import copy
import pickle

import pytest

from publicprojects_polska_pesel import (
    ErrorKind,
    IdentifierError,
    PolskaPesel,
    compact,
    is_valid,
    validate,
)

# Every worked example in spec/index.md, with its documented result (None when valid).
WORKED: list[tuple[str, ErrorKind | None]] = [
    ("44051401359", None),
    ("44051401358", ErrorKind.CHECKSUM),
    ("44131401359", ErrorKind.DATE),
    ("4405140135", ErrorKind.LENGTH),
    ("4405140135a", ErrorKind.CHARACTERS),
    ("99810100006", None),
    ("00222900009", None),
    ("00610100006", None),
    ("00422900009", ErrorKind.DATE),
    ("\u00a74051401359", ErrorKind.CHARACTERS),
]


def expect(value: str, expected: ErrorKind | None) -> None:
    """Assert the result of validate for one value; None means valid."""
    assert validate(value) is expected, value


def test_example_is_valid_and_every_constructor_agrees() -> None:
    expect("44051401359", None)
    assert is_valid("44051401359")
    number = PolskaPesel.parse("44051401359")
    assert number.value == compact("44051401359") == "44051401359"
    assert str(number) == number.value
    assert PolskaPesel("44051401359") == number
    assert PolskaPesel.try_parse("44051401359") == number
    assert hash(PolskaPesel.parse(compact("44051401359"))) == hash(number)
    assert not number < PolskaPesel.parse("44051401359")
    assert {number, PolskaPesel.parse("44051401359")} == {number}
    assert repr(number) == f"PolskaPesel({number.value!r})"


def test_values_are_immutable_and_copyable() -> None:
    number = PolskaPesel.parse("44051401359")
    with pytest.raises(AttributeError):
        number.value = "0"  # type: ignore[misc]
    with pytest.raises(AttributeError):
        del number._value
    assert pickle.loads(pickle.dumps(number)) == number
    assert copy.deepcopy(number) == number
    error = IdentifierError(ErrorKind.CHECKSUM)
    assert pickle.loads(pickle.dumps(error)).kind is ErrorKind.CHECKSUM


@pytest.mark.parametrize(("value", "expected"), WORKED)
def test_worked_examples(value: str, expected: ErrorKind | None) -> None:
    expect(value, expected)
    assert is_valid(value) == (expected is None)
    if expected is None:
        assert PolskaPesel.parse(value).value == compact(value)
    else:
        with pytest.raises(IdentifierError) as raised:
            PolskaPesel.parse(value)
        assert raised.value.kind is expected
        assert PolskaPesel.try_parse(value) is None


@pytest.mark.parametrize(("value", "expected"), WORKED)
def test_compact_is_idempotent(value: str, expected: ErrorKind | None) -> None:
    once = compact(value)
    assert compact(once) == once
    expect(once, expected)


def test_validation_is_total() -> None:
    chars = list("44051401359")
    for i in range(len(chars)):
        for replacement in ["\u00e9", "\u20ac", "\U0001d7d8", "\x00", "a", "Z", "-", " "]:
            value = "".join([*chars[:i], replacement, *chars[i + 1 :]])
            assert validate(value) in (None, *ErrorKind)
            assert isinstance(compact(value), str)
    for i in range(len(chars) - 1):
        for replacement in ["\u00e9", "\u00df", "\u00d1", "\U0001d7d8"]:
            value = "".join([*chars[:i], replacement, *chars[i + 2 :]])
            assert validate(value) in (None, *ErrorKind)
    for n in range(40):
        for c in ["0", "9", "A", "\u00e9", "\u20ac", "\u00a7"]:
            assert validate(c * n) in (None, *ErrorKind)
    # Lone surrogates are str values too.
    assert validate("\ud800\udfff") in (None, *ErrorKind)


def test_non_strings_are_programming_errors() -> None:
    for wrong in [None, 9434765919, b"bytes", ["list"]]:
        with pytest.raises(TypeError):
            validate(wrong)  # type: ignore[arg-type]
        with pytest.raises(TypeError):
            is_valid(wrong)  # type: ignore[arg-type]
        with pytest.raises(TypeError):
            compact(wrong)  # type: ignore[arg-type]
        with pytest.raises(TypeError):
            PolskaPesel.parse(wrong)  # type: ignore[arg-type]
        with pytest.raises(TypeError):
            PolskaPesel.try_parse(wrong)  # type: ignore[arg-type]


def test_errors_name_the_rule_and_never_echo_the_input() -> None:
    expect("\u00a74051401359", ErrorKind.CHARACTERS)
    with pytest.raises(IdentifierError) as raised:
        PolskaPesel.parse("\u00a74051401359")
    assert raised.value.kind is ErrorKind.CHARACTERS
    assert str(raised.value) == ErrorKind.CHARACTERS.description
    assert "\u00a7" not in str(raised.value)
    assert "\u00a7" not in repr(raised.value)
    assert isinstance(raised.value, ValueError)
    assert ErrorKind.CHECKSUM.description == "the check digit or check letter does not match"
    assert list(ErrorKind) == [
        ErrorKind.CHARACTERS,
        ErrorKind.LENGTH,
        ErrorKind.CHECKSUM,
        ErrorKind.DATE,
        ErrorKind.STRUCTURE,
    ]
    assert [kind.value for kind in ErrorKind] == [
        "Characters",
        "Length",
        "Checksum",
        "Date",
        "Structure",
    ]


# Scheme-specific cases, ported from the Rust crate's tests.


def test_checks_century_offsets_and_leap_years() -> None:
    expect("99810100006", None)
    expect("00222900009", None)
    expect("00610100006", None)
    expect("00422900009", ErrorKind.DATE)
    expect("44051401358", ErrorKind.CHECKSUM)
