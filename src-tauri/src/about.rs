//! The release notes for the About dialog. The build script takes them from CHANGELOG.md
//! (`build/changelog.rs`); nothing is read or loaded while the application runs.
use serde::{Deserialize, Serialize};

const BUNDLED: &str = include_str!(concat!(env!("OUT_DIR"), "/release-notes.json"));

#[derive(Debug, Deserialize, Serialize)]
pub struct ReleaseNotes {
    #[serde(skip_serializing)]
    version: String,
    date: Option<String>,
    /// `Block` of the build script. The contract of the interface checks them.
    blocks: Vec<serde_json::Value>,
}

/// The bundled notes, if they belong to the version that is running.
pub fn release_notes(running: &str) -> Option<ReleaseNotes> {
    matching(BUNDLED, running)
}
fn matching(bundled: &str, running: &str) -> Option<ReleaseNotes> {
    serde_json::from_str::<Option<ReleaseNotes>>(bundled)
        .ok()
        .flatten()
        .filter(|notes| notes.version == running)
}

#[cfg(test)]
#[path = "../build/changelog.rs"]
mod changelog;

#[cfg(test)]
mod tests {
    use super::{
        changelog::{Block, Mark, Release, Span, product_version, select},
        matching, release_notes,
    };

    /// Four releases without a link for any of them. Every section has a word of its own.
    const CHANGELOG: &str = "\
# Changelog

Introduction.

## [Unreleased]

### Added

- Pending

## [1.10.0] - 2026-12-01

- Newest

## [1.9.0] - 2026-11-02

### Added

- Wanted

### Fixed

- Repaired

## [1.8.0] - 2026-10-03

- Oldest
";

    fn payload(changelog: &str, version: &str) -> String {
        serde_json::to_string(&select(changelog, version).ok()).unwrap()
    }
    fn plain(text: &str) -> Vec<Span> {
        vec![Span {
            text: text.into(),
            marks: vec![],
        }]
    }
    fn paragraph(text: &str) -> Block {
        Block::Paragraph { spans: plain(text) }
    }
    fn section(content: &str) -> Vec<Block> {
        select(&format!("## [1.0.0]\n\n{content}"), "1.0.0")
            .unwrap()
            .blocks
    }

    #[test]
    fn the_running_version_selects_its_own_section() {
        let heading = |text| Block::Heading {
            level: 3,
            spans: plain(text),
        };
        let list = |text| Block::List {
            start: None,
            items: vec![vec![paragraph(text)]],
        };
        assert_eq!(
            select(CHANGELOG, "1.9.0").unwrap(),
            Release {
                version: "1.9.0".into(),
                date: Some("2026-11-02".into()),
                blocks: vec![
                    heading("Added"),
                    list("Wanted"),
                    heading("Fixed"),
                    list("Repaired"),
                ],
            }
        );
        let words = ["Pending", "Newest", "Wanted", "Oldest", "Introduction"];
        for (version, own) in [
            ("1.10.0", "Newest"),
            ("1.9.0", "Wanted"),
            ("1.8.0", "Oldest"),
        ] {
            let payload = payload(CHANGELOG, version);
            for word in words {
                assert_eq!(payload.contains(word), word == own, "{word} in {version}");
            }
        }
    }

    #[test]
    fn nothing_replaces_a_missing_release() {
        for version in [
            "1.9",
            "1.9.1",
            "1.1",
            "11.9.0",
            "v1.9.0",
            "2.0.0",
            "1.9.0-rc.1",
            "",
        ] {
            assert_eq!(payload(CHANGELOG, version), "null", "{version}");
        }
        assert_eq!(payload("", "1.9.0"), "null");
        assert_eq!(payload("# 1.9.0\n\n- First level\n", "1.9.0"), "null");
        assert_eq!(payload("### [1.9.0]\n\n- Third level\n", "1.9.0"), "null");
    }

    #[test]
    fn a_prerelease_and_its_stable_version_are_different() {
        let text =
            "## [2.0.0] - 2027-01-02\n\n- Stable\n\n## [2.0.0-rc.1] - 2027-01-01\n\n- Candidate\n";
        assert!(payload(text, "2.0.0").contains("Stable"));
        assert!(!payload(text, "2.0.0").contains("Candidate"));
        assert!(payload(text, "2.0.0-rc.1").contains("Candidate"));
        assert!(!payload(text, "2.0.0-rc.1").contains("Stable"));
        assert_eq!(payload(text, "2.0.0-rc.2"), "null");
    }

    #[test]
    fn an_unclear_section_gives_no_notes() {
        for (text, reason) in [
            (
                "## [1.0.0]\n\n- One\n\n## [1.0.0] - 2026-01-01\n\n- Two\n",
                "more than one",
            ),
            ("## [1.0.0] - 2026-01-01\n\n## [0.9.0]\n\n- Old\n", "empty"),
            ("## [1.0.0]\n\n### Added\n\n<!-- todo -->\n", "empty"),
            ("## [1.0.0] - soon\n\n- One\n", "date"),
            ("## [1.0.0] - 2026-02-30\n\n- One\n", "date"),
            ("## [1.0.0] 2026-02-03\n\n- One\n", "date"),
            ("## [0.9.0]\n\n- Old\n", "no section"),
        ] {
            let error = select(text, "1.0.0").unwrap_err();
            assert!(error.contains(reason), "{text}: {error}");
        }
    }

    #[test]
    fn a_missing_date_or_other_line_ends_change_nothing_else() {
        let release = select("## [1.0.0]\n\n- One\n", "1.0.0").unwrap();
        assert_eq!(release.date, None);
        assert_eq!(release.blocks.len(), 1);
        let windows = CHANGELOG.replace('\n', "\r\n");
        for version in ["1.10.0", "1.9.0", "1.8.0"] {
            assert_eq!(select(&windows, version), select(CHANGELOG, version));
        }
    }

    #[test]
    fn only_a_real_heading_ends_the_section() {
        let text = "- One\n\n```md\n## [0.9.0]\n\n  code\n```\n\n> ## [0.8.0]\n> quoted\n\nLast\n\n# End\n\n- Behind\n";
        let blocks = section(text);
        assert_eq!(
            blocks[1..],
            [
                Block::Code {
                    text: "## [0.9.0]\n\n  code".into()
                },
                Block::Quote {
                    blocks: vec![
                        Block::Heading {
                            level: 2,
                            spans: plain("[0.8.0]")
                        },
                        paragraph("quoted"),
                    ]
                },
                paragraph("Last"),
            ]
        );
        assert_eq!(
            payload(&format!("## [1.0.0]\n\n{text}"), "0.9.0"),
            "null",
            "a heading in a code block is no release"
        );
    }

    #[test]
    fn lists_keep_their_nesting_and_their_lines() {
        assert_eq!(
            section(
                "3. One\n   goes on\n\n   Second paragraph\n   - Inner\n     - Innermost\n4. Two\n"
            ),
            [Block::List {
                start: Some(3),
                items: vec![
                    vec![
                        paragraph("One goes on"),
                        paragraph("Second paragraph"),
                        Block::List {
                            start: None,
                            items: vec![vec![
                                paragraph("Inner"),
                                Block::List {
                                    start: None,
                                    items: vec![vec![paragraph("Innermost")]],
                                },
                            ]],
                        },
                    ],
                    vec![paragraph("Two")],
                ],
            }]
        );
    }

    #[test]
    fn formatting_stays_and_links_images_and_html_lose_everything_but_text() {
        let span = |text: &str, marks: &[Mark]| Span {
            text: text.into(),
            marks: marks.to_vec(),
        };
        assert_eq!(
            section("**Bold *both*** and `code`, ~~gone~~.  \nNext\n"),
            [Block::Paragraph {
                spans: vec![
                    span("Bold ", &[Mark::Strong]),
                    span("both", &[Mark::Strong, Mark::Emphasis]),
                    span(" and ", &[]),
                    span("code", &[Mark::Code]),
                    span(", ", &[]),
                    span("gone", &[Mark::Strikethrough]),
                    span(".\nNext", &[]),
                ]
            }]
        );
        assert_eq!(
            section(
                "See [the *guide*](https://private.example/a), [this][ref] and ![a picture](https://private.example/b.png).\n\n<script>alert(1)</script>\n\nA <b onclick=\"x()\">word</b><!-- marker -->\n\n[ref]: https://private.example/c\n"
            ),
            [
                Block::Paragraph {
                    spans: vec![
                        span("See the ", &[]),
                        span("guide", &[Mark::Emphasis]),
                        span(", this and a picture.", &[]),
                    ]
                },
                paragraph("A word"),
            ]
        );
    }

    #[test]
    fn a_comparison_footer_never_reaches_the_payload() {
        let linked = format!(
            "{CHANGELOG}\n[Unreleased]: https://private.example/compare/v1.10.0...HEAD\n[1.10.0]: https://private.example/compare/v1.9.0...v1.10.0\n[1.9.0]: https://private.example/compare/v1.8.0...v1.9.0\n[1.8.0]: https://private.example/releases/v1.8.0\n"
        );
        for version in ["1.10.0", "1.9.0", "1.8.0"] {
            assert_eq!(payload(&linked, version), payload(CHANGELOG, version));
        }
    }

    #[test]
    fn the_payload_counts_only_for_its_own_version() {
        let bundled = payload(CHANGELOG, "1.9.0");
        let notes = matching(&bundled, "1.9.0").unwrap();
        assert_eq!(notes.date.as_deref(), Some("2026-11-02"));
        assert_eq!(notes.blocks.len(), 4);
        for (bundled, running) in [
            (bundled.as_str(), "1.10.0"),
            (bundled.as_str(), "1.9.0-rc.1"),
            ("null", "1.9.0"),
            ("", "1.9.0"),
            ("{\"version\":\"1.9.0\"}", "1.9.0"),
        ] {
            assert!(
                matching(bundled, running).is_none(),
                "{bundled} for {running}"
            );
        }
    }

    #[test]
    fn the_build_took_the_notes_of_the_configured_version() {
        let version = product_version(include_str!("../tauri.conf.json")).unwrap();
        let expected = select(include_str!("../../CHANGELOG.md"), &version).ok();
        assert_eq!(release_notes(&version).is_some(), expected.is_some());
        assert!(release_notes("0.0.0").is_none());
        assert_eq!(product_version("{}"), None);
    }
}
