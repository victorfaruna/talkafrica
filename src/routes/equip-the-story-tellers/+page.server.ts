import { load as loadHomepage } from "../+page.server";
import type { PageServerLoad } from "./$types";

export const load = (async (event) =>
  loadHomepage(event)) satisfies PageServerLoad;
