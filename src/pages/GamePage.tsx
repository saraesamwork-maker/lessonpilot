import { useI18n } from '../i18n';
import { PromptBuilder } from '../components/PromptBuilder';
import { GAME_TEMPLATE } from '../lib/prompts';

export function GamePage() {
  const { t, lang } = useI18n();
  return (
    <div className="page">
      <div><h1>{t('game.title')}</h1><p className="lead">{GAME_TEMPLATE.desc[lang]}</p></div>
      <PromptBuilder tpl={GAME_TEMPLATE} extra={<p className="field__hint">{t('game.where')}</p>} />
    </div>
  );
}
