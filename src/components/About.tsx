import {
  createElement,
  Fragment,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useState,
} from 'react';
import { api } from '../lib/bridge';
import type { AppStatus, NoteBlock, NoteSpan, ReleaseNotes } from '../lib/contracts';
import { useI18n } from '../store/language';
import { Modal } from './Modal';

const tags = { strong: 'strong', emphasis: 'em', strikethrough: 's', code: 'code' } as const;
/** Release notes never change while they are shown, so their parts need no keys. */
const together = (parts: ReactNode[]) => createElement(Fragment, null, ...parts);
const inline = (spans: NoteSpan[]) =>
  together(
    spans.map(({ text, marks }) =>
      marks.reduceRight<ReactNode>((inner, mark) => createElement(tags[mark], null, inner), text),
    ),
  );
function block(part: NoteBlock): ReactNode {
  switch (part.type) {
    case 'heading':
      // The dialog has the second level and the title of the notes the third one.
      return createElement(`h${Math.min(part.level + 1, 6)}`, null, inline(part.spans));
    case 'paragraph':
      return <p>{inline(part.spans)}</p>;
    case 'list': {
      const items = part.items.map((item) => createElement('li', null, ...item.map(block)));
      return part.start === null ? (
        <ul>{together(items)}</ul>
      ) : (
        <ol start={part.start}>{together(items)}</ol>
      );
    }
    case 'quote':
      return <blockquote>{together(part.blocks.map(block))}</blockquote>;
    case 'code':
      return (
        <pre>
          <code>{part.text}</code>
        </pre>
      );
    case 'rule':
      return <hr />;
  }
}
/** Up and down scroll the notes. At their end the dialog moves the focus, as a remote needs it. */
function scrollFirst(event: KeyboardEvent<HTMLElement>) {
  const { scrollTop, scrollHeight, clientHeight } = event.currentTarget;
  const room =
    event.key === 'ArrowUp'
      ? scrollTop
      : event.key === 'ArrowDown'
        ? scrollHeight - clientHeight - scrollTop
        : 0;
  // A key that is held down stops at the end.
  if (room >= 1 || event.repeat) event.stopPropagation();
}

export function About({ status, onClose }: { status: AppStatus; onClose: () => void }) {
  const { t, date } = useI18n();
  const titleId = useId();
  const [notes, setNotes] = useState<ReleaseNotes>();
  useEffect(() => {
    let active = true;
    void api
      .releaseNotes()
      .catch(() => null)
      .then((notes) => {
        if (active) setNotes(notes);
      });
    return () => {
      active = false;
    };
  }, []);
  return (
    <Modal title={t('menu.about')} className="about" onClose={onClose}>
      <div className="about-product">
        <img className="about-icon" src="/icon.png" alt="" />
        <div>
          <strong>{status.name}</strong>
          <p>{t('about.version', { version: status.version })}</p>
        </div>
      </div>
      <div className="about-heading">
        <h3 id={titleId}>{t('about.notes')}</h3>
        {notes?.date && (
          <time dateTime={notes.date}>
            {date(Date.parse(notes.date) / 1000, { dateStyle: 'long', timeZone: 'UTC' })}
          </time>
        )}
      </div>
      <section
        className="about-notes"
        data-focus
        // biome-ignore lint/a11y/noNoninteractiveTabindex: the keyboard scrolls only what has the focus.
        tabIndex={0}
        aria-labelledby={titleId}
        aria-busy={notes === undefined}
        onKeyDown={scrollFirst}
      >
        {notes ? (
          // The changelog is written in English.
          <div lang="en" dir="ltr">
            {together(notes.blocks.map(block))}
          </div>
        ) : (
          notes === null && <p className="muted">{t('about.empty')}</p>
        )}
      </section>
    </Modal>
  );
}
