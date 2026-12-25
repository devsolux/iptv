import { useStore } from 'zustand';
import { version } from '../../package.json';
import { languageInfo, languages } from '../lib/i18n/languages';
import { languageStore, useI18n } from '../store/language';
import { ErrorNotice } from './Feedback';
import { Modal } from './Modal';

export function Settings({ onClose }: { onClose: () => void }) {
  const { t, preference, language: active } = useI18n();
  const saveFailed = useStore(languageStore, (state) => state.saveFailed);
  const choose = languageStore.getState().choose;
  // The native names stay the same in every language, so that everyone finds their own.
  const options = [
    { id: null, name: t('settings.automatic'), lang: undefined, dir: undefined },
    ...languages.map(({ id, name, dir }) => ({ id, name, lang: id, dir })),
  ];
  return (
    <Modal title={t('settings.title')} onClose={onClose}>
      {saveFailed && (
        <ErrorNotice
          message={{ key: 'settings.saveFailed' }}
          onRetry={() => void choose(preference)}
        />
      )}
      <fieldset className="language-options" aria-describedby="language-hint">
        <legend>{t('settings.language')}</legend>
        {options.map(({ id, name, lang, dir }) => (
          <label key={id ?? 'auto'} className="language-option">
            <input
              className="language-check"
              data-focus
              type="radio"
              name="language"
              value={id ?? 'auto'}
              checked={preference === id}
              onChange={() => void choose(id)}
              onKeyDown={(event) => {
                // The OK button of a remote is Enter, which selects no radio button by itself.
                if (event.key === 'Enter') void choose(id);
              }}
            />
            <span>
              <span lang={lang} dir={dir}>
                {name}
              </span>
              {id === null && preference === null && (
                <small>{t('settings.current', { language: languageInfo(active).name })}</small>
              )}
            </span>
          </label>
        ))}
      </fieldset>
      <p className="field-help" id="language-hint">
        {t('settings.hint')}
      </p>
      <p className="app-version">IPTV {version}</p>
    </Modal>
  );
}
