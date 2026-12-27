//! Takes the notes of one release out of CHANGELOG.md. The build script bundles the result, so the
//! application contains the notes of its own version and nothing else from the file.
use pulldown_cmark::{Event, HeadingLevel, Options, Parser, Tag, TagEnd};
use serde::Serialize;
use std::iter::Peekable;

#[derive(Debug, PartialEq, Serialize)]
pub struct Release {
    pub version: String,
    /// `YYYY-MM-DD`
    pub date: Option<String>,
    pub blocks: Vec<Block>,
}
#[derive(Debug, PartialEq, Serialize)]
#[serde(tag = "type", rename_all = "camelCase")]
pub enum Block {
    Heading {
        level: u8,
        spans: Vec<Span>,
    },
    Paragraph {
        spans: Vec<Span>,
    },
    List {
        start: Option<u64>,
        items: Vec<Vec<Block>>,
    },
    Quote {
        blocks: Vec<Block>,
    },
    Code {
        text: String,
    },
    Rule,
}
/// A piece of text. Links and images leave only their text, HTML leaves nothing.
#[derive(Debug, PartialEq, Serialize)]
pub struct Span {
    pub text: String,
    pub marks: Vec<Mark>,
}
#[derive(Clone, Copy, Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Mark {
    Strong,
    Emphasis,
    Strikethrough,
    Code,
}

/// The version in a configuration of Tauri.
pub fn product_version(config: &str) -> Option<String> {
    let config: serde_json::Value = serde_json::from_str(config).ok()?;
    Some(config.get("version")?.as_str()?.to_owned())
}

/// The release whose heading names exactly this version. Another one never takes its place: without
/// one clear match there are no notes, and the error says why.
pub fn select(changelog: &str, version: &str) -> Result<Release, String> {
    let events: Vec<_> = Parser::new_ext(changelog, Options::ENABLE_STRIKETHROUGH).collect();
    let sections = sections(&events);
    let mut matches = sections.iter().filter_map(|(heading, content)| {
        let (name, rest) = release(heading);
        (name == version).then_some((rest, *content))
    });
    let (rest, content) = matches
        .next()
        .ok_or_else(|| format!("CHANGELOG.md has no section for {version}"))?;
    if matches.next().is_some() {
        return Err(format!(
            "CHANGELOG.md has more than one section for {version}"
        ));
    }
    let date = match rest {
        "" => None,
        rest => Some(
            rest.strip_prefix("- ")
                .filter(|date| is_date(date))
                .ok_or_else(|| format!("The heading of {version} does not end with a date"))?
                .to_owned(),
        ),
    };
    let blocks = blocks(&mut content.iter().cloned().peekable());
    if blocks
        .iter()
        .all(|block| matches!(block, Block::Heading { .. } | Block::Rule))
    {
        return Err(format!("The section for {version} is empty"));
    }
    Ok(Release {
        version: version.to_owned(),
        date,
        blocks,
    })
}

/// The text of every second-level heading with what follows it, up to the next heading of the first
/// or second level. Headings inside of quotes and lists belong to the text around them.
fn sections<'a, 'b>(events: &'b [Event<'a>]) -> Vec<(String, &'b [Event<'a>])> {
    let mut headings = Vec::new();
    let mut depth = 0;
    for (index, event) in events.iter().enumerate() {
        match event {
            Event::Start(Tag::Heading { level, .. })
                if depth == 0 && *level <= HeadingLevel::H2 =>
            {
                headings.push((index, *level));
                depth += 1;
            }
            Event::Start(_) => depth += 1,
            Event::End(_) => depth -= 1,
            _ => {}
        }
    }
    let ends = headings.iter().skip(1).map(|(index, _)| *index);
    headings
        .iter()
        .zip(ends.chain([events.len()]))
        .filter(|((_, level), _)| *level == HeadingLevel::H2)
        .map(|((start, _), end)| {
            let section = &events[start + 1..end];
            let close = section
                .iter()
                .position(|event| matches!(event, Event::End(TagEnd::Heading(_))))
                .unwrap_or(0);
            let title = section[..close].iter().filter_map(|event| match event {
                Event::Text(text) | Event::Code(text) => Some(text.as_ref()),
                _ => None,
            });
            (title.collect(), &section[close + 1..])
        })
        .collect()
}

/// Splits `[1.2.3] - 2027-01-31`. The parser removes the brackets if the file defines a link for them.
fn release(heading: &str) -> (&str, &str) {
    let heading = heading.trim();
    let (name, rest) = heading
        .split_once(char::is_whitespace)
        .unwrap_or((heading, ""));
    let inner = name
        .strip_prefix('[')
        .and_then(|name| name.strip_suffix(']'));
    (inner.unwrap_or(name), rest.trim())
}

fn is_date(text: &str) -> bool {
    let digits = |part: &str| part.bytes().all(|byte| byte.is_ascii_digit());
    let parts: Vec<_> = text.split('-').collect();
    let [year, month, day] = parts[..] else {
        return false;
    };
    if [year.len(), month.len(), day.len()] != [4, 2, 2] || !parts.iter().all(|part| digits(part)) {
        return false;
    }
    let month = month.parse::<u8>().ok().and_then(|m| m.try_into().ok());
    match (year.parse(), month, day.parse()) {
        (Ok(year), Some(month), Ok(day)) => {
            time::Date::from_calendar_date(year, month, day).is_ok()
        }
        _ => false,
    }
}

/// Reads up to the end of the element that surrounds the blocks, and that end as well.
fn blocks<'a>(events: &mut Peekable<impl Iterator<Item = Event<'a>>>) -> Vec<Block> {
    let mut blocks = Vec::new();
    loop {
        // The items of a tight list hold their text without a paragraph around it.
        let text = spans(events);
        if !text.is_empty() {
            blocks.push(Block::Paragraph { spans: text });
        }
        match events.next() {
            Some(Event::Start(Tag::Paragraph)) => {
                let spans = spans(events);
                events.next();
                if !spans.is_empty() {
                    blocks.push(Block::Paragraph { spans });
                }
            }
            Some(Event::Start(Tag::Heading { level, .. })) => {
                let spans = spans(events);
                events.next();
                blocks.push(Block::Heading {
                    level: level as u8,
                    spans,
                });
            }
            Some(Event::Start(Tag::List(start))) => {
                let mut items = Vec::new();
                while let Some(Event::Start(_)) = events.next() {
                    items.push(self::blocks(events));
                }
                blocks.push(Block::List { start, items });
            }
            Some(Event::Start(Tag::BlockQuote(_))) => blocks.push(Block::Quote {
                blocks: self::blocks(events),
            }),
            Some(Event::Start(Tag::CodeBlock(_))) => {
                let mut code = String::new();
                while let Some(Event::Text(text)) = events.next() {
                    code.push_str(&text);
                }
                blocks.push(Block::Code {
                    text: code.trim_end().to_owned(),
                });
            }
            Some(Event::Start(Tag::HtmlBlock)) => {
                events
                    .by_ref()
                    .find(|event| matches!(event, Event::End(TagEnd::HtmlBlock)));
            }
            Some(Event::Rule) => blocks.push(Block::Rule),
            _ => return blocks,
        }
    }
}

/// Reads the text up to the next event that belongs to a block.
fn spans<'a>(events: &mut Peekable<impl Iterator<Item = Event<'a>>>) -> Vec<Span> {
    let mut spans: Vec<Span> = Vec::new();
    let mut marks = Vec::new();
    let mut add = |text: &str, marks: Vec<Mark>| match spans.last_mut() {
        Some(last) if last.marks == marks => last.text.push_str(text),
        _ => spans.push(Span {
            text: text.to_owned(),
            marks,
        }),
    };
    while let Some(event) = events.peek() {
        match event {
            Event::Text(text) => add(text, marks.clone()),
            Event::Code(text) => add(text, [&marks[..], &[Mark::Code]].concat()),
            Event::SoftBreak => add(" ", marks.clone()),
            Event::HardBreak => add("\n", marks.clone()),
            Event::Start(Tag::Strong) => marks.push(Mark::Strong),
            Event::Start(Tag::Emphasis) => marks.push(Mark::Emphasis),
            Event::Start(Tag::Strikethrough) => marks.push(Mark::Strikethrough),
            Event::End(TagEnd::Strong | TagEnd::Emphasis | TagEnd::Strikethrough) => {
                marks.pop();
            }
            Event::Start(Tag::Link { .. } | Tag::Image { .. })
            | Event::End(TagEnd::Link | TagEnd::Image)
            | Event::InlineHtml(_) => {}
            _ => break,
        }
        events.next();
    }
    spans
}
