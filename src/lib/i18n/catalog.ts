import type { en } from './en.ts';
import type { nativeMessages } from './native.ts';

/** One text per plural category of the language; `count` selects it. */
export type PluralMessage = { readonly other: string } & {
  readonly [category in Intl.LDMLPluralRule]?: string;
};
export type Message = string | PluralMessage;
export type MessageKey = keyof typeof en.messages;
export type NativeMessage = (typeof nativeMessages)[number];
export type Params = Readonly<Record<string, string | number>>;

export interface Translation {
  readonly messages: Readonly<Record<MessageKey, Message>>;
  /** Errors of the Rust core, by the English text that it sends. */
  readonly native: Readonly<Record<NativeMessage, string>>;
}
/** A text that is translated when it is shown, so that it follows a change of the language. */
export type Text = { key: MessageKey; params?: Params } | { native: string };
