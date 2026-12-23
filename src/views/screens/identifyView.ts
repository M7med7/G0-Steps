import logoUrl from '../../assets/logo.webp';
import { UI } from '../../i18n/copy';
import { MAX_CARD_CODE_LENGTH } from '../../models/pilgrimCards';
import { staffHeading } from '../components/heading';
import type { ViewContext } from '../context';
import { ICONS } from '../icons';

function cardError(ctx: ViewContext): string {
  const { cardError: error } = ctx.state;
  if (!error) return '';
  return `<p class="error-message" id="card-error" role="alert">${ctx.staffText(error === 'empty' ? UI.cardEmpty : UI.cardUnknown)}</p>`;
}

/**
 * Step 1, for the volunteer. A barcode scanner types into the field and presses Enter, so the field has focus
 * whenever this screen opens.
 */
export function renderIdentify(ctx: ViewContext): string {
  const error = cardError(ctx);
  return `<section class="screen screen-centered identify">
      <img class="identify-logo" src="${logoUrl}" alt="" width="72" height="76">
      ${staffHeading(ctx, UI.identifyTitle)}
      <p class="lede">${ctx.staffText(UI.identifyLede)}</p>
      <form class="card-form" data-action="card-scan" autocomplete="off">
        <div class="card-field">
          ${ICONS.card}
          <input name="card" type="text" maxlength="${MAX_CARD_CODE_LENGTH}" aria-label="${ctx.staffText(UI.cardField)}" placeholder="${ctx.staffText(UI.cardField)}"${error ? ' aria-invalid="true" aria-describedby="card-error"' : ''} autofocus autocapitalize="characters" spellcheck="false">
          <button type="submit" class="button button-primary">${ctx.staffText(UI.lookUp)}</button>
        </div>
        ${error}
      </form>
      <div class="identify-links">
        <button type="button" class="link-button" data-key="open-pilgrims" data-action="open-sheet" data-sheet="pilgrims">${ctx.staffText(UI.choosePilgrim)}</button>
        <button type="button" class="link-button" data-action="no-card">${ctx.staffText(UI.noCard)}</button>
      </div>
    </section>`;
}
