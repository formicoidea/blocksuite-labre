# Security policy

## Reporting a vulnerability

Report it in private: open the **Security** tab of this repository and choose
[**Report a vulnerability**](https://github.com/formicoidea/blocksuite-labre/security/advisories/new).
Only the maintainers and you can read the report.

Please do not open a public issue, discussion or pull request about it, and
keep it private until a fixed version is published.

A useful report says:

- which package and which version, and which browser if it matters;
- what an attacker needs, and what they gain;
- the steps to reproduce it, with the smallest document, html file or code that
  shows it. Use made-up data, never somebody's real content.

## Supported versions

Only the latest published minor version is supported. A fix ships in a new
version of every package, since they share one version number. Earlier versions
receive none.

## Scope

Covered: the packages published from this repository on npm as
`@formicoidea/labre-*`.

Not covered:

- the playground, the tests and the build scripts;
- an application that uses the packages: its server, its access rights and its
  own code. Report those to whoever runs it;
- a limit already described in [an ADR](docs/adr/README.md), such as the two
  known leaks of a mini app's frame
  ([ADR 0067](docs/adr/0067-mini-app-and-dashboard-packages.md)). A way past
  what the ADR describes is worth a report.
