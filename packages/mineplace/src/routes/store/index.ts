import type { RequestHandler } from '@qwik.dev/router';
import { storeLink } from '../../store-link';

// The checkout cancellation URL points here. The shop lives on the map page.
export const onGet: RequestHandler = ({ redirect }) => {
  throw redirect(302, storeLink);
};
