/** Creator, credited in the footer, page metadata and docs. */
export const AUTHOR = 'Kwangyoul Sagong';
export const AUTHOR_URL = 'https://github.com/kwangyoulsagong';
/** Creator's LinkedIn profile URL; the footer shows the LinkedIn link only when this is set. */
export const AUTHOR_LINKEDIN = 'https://www.linkedin.com/in/%EA%B4%91%EC%97%B4-%EC%82%AC%EA%B3%B5-8626281b4';

/** Outbound links in one place. */
export const REPO = 'https://github.com/kwangyoulsagong/aquila-agents';
export const RELEASES = `${REPO}/releases`;
export const LATEST = `${REPO}/releases/latest`;

/** The version the download buttons hand out. Bump with each release. Assets are uploaded under the names latest-mac.yml expects (hyphen, not space). */
export const VERSION = '1.7.0';
export const DOWNLOAD_DMG = `${REPO}/releases/download/v${VERSION}/Aquila-Agents-${VERSION}-arm64.dmg`;

/** Path under the deploy base (SITE_BASE), e.g. href('/en/') → '/aquila-agents/en/'. */
export function href(path: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${base}${path}`;
}

/**
 * Where the site's feedback form sends mail, via FormSubmit (formsubmit.co) — no server of our own.
 * This is FormSubmit's alias for the owner's (already activated) address, so the address itself isn't in
 * the page source. To change the recipient: put the new address here, submit once, confirm the activation
 * mail, then replace it with the alias FormSubmit sends.
 */
export const FEEDBACK_TO = '530c8a1e81706a822a02e211132a88aa';
export const FEEDBACK_ENDPOINT = `https://formsubmit.co/ajax/${FEEDBACK_TO}`;
