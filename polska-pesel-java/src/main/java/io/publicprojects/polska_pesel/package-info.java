/**
 * Validate the National Identification Number (PESEL) of Poland (PESEL (Powszechny Elektroniczny System Ewidencji Ludności)).
 *
 * <p>Eleven numeric digits in the form YYMMDDSSSSC: the date of birth (with month offset +20 for the
 * 2000s, +40 for the 2100s, +60 for the 2200s, −20 for the 1800s), four serial digits (the
 * penultimate digit encodes sex — odd male, even female), and a weighted Modulus-10 check digit.
 * The PESEL is assigned shortly after birth and is permanent.
 *
 * <p>Eleven digits: YYMMDD with the month carrying the century (+80 for the 1800s, +20 for the 2000s,
 * +40 for the 2100s, +60 for the 2200s), a serial, and a check digit from weights 1 3 7 9 1 3 7 9 1
 * 3.
 *
 * <p>The rules are tried in order and the first one broken is reported:
 *
 * <ul>
 *   <li>{@link ErrorKind#CHARACTERS}: a character outside the identifier's alphabet, such as a letter where only digits belong, a lower-case letter, or a symbol.</li>
 *   <li>{@link ErrorKind#LENGTH}: too few or too many characters once separators are removed.</li>
 *   <li>{@link ErrorKind#DATE}: the embedded date of birth is not a real calendar date.</li>
 *   <li>{@link ErrorKind#CHECKSUM}: the check digit or check letter does not match the rest of the number, which usually means a typing mistake.</li>
 * </ul>
 *
 * <p>Nothing is repaired: a value is never trimmed to length, padded, re-cased or guessed. A
 * value that passes is well formed; it does not prove that the identifier was issued.
 *
 * <p>This package is the Java twin of the Rust crate {@code polska-pesel}: same rules, same error
 * kinds, same worked examples. The contract is in {@code spec/index.md}.
 */
package io.publicprojects.polska_pesel;
