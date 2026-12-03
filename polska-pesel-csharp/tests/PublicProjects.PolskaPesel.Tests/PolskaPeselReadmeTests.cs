// The README's code examples, run as tests so that the README cannot drift from the code.
// Generated from the same snippets as the README.
using System.Linq;
using Xunit;

namespace PublicProjects.Tests;

public class PolskaPeselReadmeTests
{
    /// <summary>README: 1. Validate what the user typed</summary>
    [Fact]
    public void Tutorial1()
    {
        var typed = "44051401359";
        if (PolskaPesel.Validate(typed) is null)
        {
            // Accept the value.
        }
        Assert.True(PolskaPesel.IsValid(typed));
    }

    /// <summary>README: 2. Tell the user what is wrong</summary>
    [Fact]
    public void Tutorial2()
    {
        static string Message(PolskaPeselError error) => error switch
        {
                PolskaPeselError.Characters => "This number contains characters that are not allowed.",
                PolskaPeselError.Length => "This number has the wrong number of characters.",
                PolskaPeselError.Checksum => "This number looks mistyped: its check digit does not match.",
                PolskaPeselError.Date => "The date of birth in this number is not a real date.",
                PolskaPeselError.Structure => "This number does not follow the issuing rules.",
            _ => "This number is not valid.",
        };

        var error = PolskaPesel.Validate("\u00a74051401359");
        Assert.Equal("This number contains characters that are not allowed.", error is { } e ? Message(e) : "");
    }

    /// <summary>README: 3. Keep the validated value</summary>
    [Fact]
    public void Tutorial3()
    {
        static string Record(PolskaPesel id) => $"stored {id.Value.Length} characters";

        var id = PolskaPesel.Parse("44051401359");
        Assert.Equal("44051401359", id.Value);
        Assert.Equal("stored 11 characters", Record(id));
    }

    /// <summary>README: 4. Normalize before storing</summary>
    [Fact]
    public void Tutorial4()
    {
        Assert.Equal("44051401359", PolskaPesel.Compact("44051401359"));
    }

    /// <summary>README: 5. Check many values at once</summary>
    [Fact]
    public void Tutorial5()
    {
        string[] inputs = ["44051401359", "\u00a74051401359", ""];
        var accepted = inputs.Where(PolskaPesel.IsValid).ToArray();
        Assert.Equal(new[] { "44051401359" }, accepted);

        var problems = inputs.Select(PolskaPesel.Validate).Where(error => error is not null).ToArray();
        Assert.Equal(2, problems.Length);
    }

    /// <summary>README: 6. Catch an invalid value</summary>
    [Fact]
    public void Tutorial6()
    {
        var thrown = Assert.Throws<PolskaPeselException>(() => PolskaPesel.Parse("\u00a74051401359"));
        Assert.Equal(PolskaPeselError.Characters, thrown.Error);
        Assert.False(PolskaPesel.TryParse("\u00a74051401359", out _));
    }
}
