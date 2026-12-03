// The README's code examples, run as tests so that the README cannot drift from the code.
// Generated from the same snippets as the README.
package io.publicprojects.polska_pesel;

import static org.junit.jupiter.api.Assertions.*;

import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class PolskaPeselReadmeTest {
    /** README: 1. Validate what the user typed */
    @Test
    void tutorial1() {
        String typed = "44051401359";
        if (PolskaPesel.validate(typed).isEmpty()) {
            // Accept the value.
        }
        assertTrue(PolskaPesel.isValid(typed));
    }

    /** README: 2. Tell the user what is wrong */
    @Test
    void tutorial2() {
        java.util.function.Function<ErrorKind, String> message = error -> switch (error) {
                case CHARACTERS -> "This number contains characters that are not allowed.";
                case LENGTH -> "This number has the wrong number of characters.";
                case CHECKSUM -> "This number looks mistyped: its check digit does not match.";
                case DATE -> "The date of birth in this number is not a real date.";
                case STRUCTURE -> "This number does not follow the issuing rules.";
        };

        Optional<ErrorKind> error = PolskaPesel.validate("\u00a74051401359");
        assertEquals("This number contains characters that are not allowed.", error.map(message).orElse(""));
    }

    /** README: 3. Keep the validated value */
    @Test
    void tutorial3() {
        PolskaPesel id = PolskaPesel.parse("44051401359");
        assertEquals("44051401359", id.value());
        assertEquals("stored 11 characters", "stored " + id.value().length() + " characters");
    }

    /** README: 4. Normalize before storing */
    @Test
    void tutorial4() {
        assertEquals("44051401359", PolskaPesel.compact("44051401359"));
    }

    /** README: 5. Check many values at once */
    @Test
    void tutorial5() {
        List<String> inputs = List.of("44051401359", "\u00a74051401359", "");
        List<String> accepted = inputs.stream().filter(PolskaPesel::isValid).toList();
        assertEquals(List.of("44051401359"), accepted);

        long problems = inputs.stream().map(PolskaPesel::validate).filter(Optional::isPresent).count();
        assertEquals(2, problems);
    }

    /** README: 6. Catch an invalid value */
    @Test
    void tutorial6() {
        IdentifierException thrown = assertThrows(IdentifierException.class, () -> PolskaPesel.parse("\u00a74051401359"));
        assertEquals(ErrorKind.CHARACTERS, thrown.kind());
        assertTrue(PolskaPesel.tryParse("\u00a74051401359").isEmpty());
    }
}
