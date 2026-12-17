# frozen_string_literal: true

require_relative "lib/publicprojects/polska_pesel/version"

Gem::Specification.new do |spec|
  spec.name = "publicprojects-polska-pesel"
  spec.version = PublicProjects::PolskaPesel::VERSION
  spec.authors = ["Joel Parker Henderson"]
  spec.email = ["joel@joelparkerhenderson.com"]
  spec.summary = "Validate the National Identification Number (PESEL) of Poland: format, embedded date and check digit where published."
  spec.description = "The Ruby twin of the Rust crate polska-pesel: validate the National Identification Number (PESEL) of Poland (PESEL (Powszechny Elektroniczny System Ewidencji Ludności)) with the same rules, error kinds and worked examples. No dependencies."
  spec.homepage = "https://github.com/publicprojects-io/polska-pesel/tree/main/implementations/ruby"
  spec.licenses = ["MIT", "Apache-2.0", "BSD-3-Clause", "GPL-2.0-only", "GPL-3.0-only", "OGL-UK-3.0", "CC-BY-SA-4.0"]
  spec.required_ruby_version = ">= 3.0"
  spec.metadata = {
    "source_code_uri" => "https://github.com/publicprojects-io/polska-pesel/tree/main/implementations/ruby",
    "documentation_uri" => "https://github.com/publicprojects-io/polska-pesel/blob/main/implementations/ruby/spec/index.md",
    "rubygems_mfa_required" => "true"
  }
  spec.files = Dir.glob(["lib/**/*.rb", "README.md", "LICENSE.md", "LICENSES/**/*", "spec/index.md"], base: __dir__)
  spec.require_paths = ["lib"]
end
