import type { PageLoad } from "./$types";
import { STORYTELLERS_SHARE_IMAGE } from "$lib/campaign";

export const load = (({ data }) => ({
  ...data,
  title: "Equip The Story Tellers | TalkAfrika",
  description:
    "Big ideas. Real voices. Help young Nigerian creators get the tripods and lapel microphones to tell their stories. Be part of the change.",
  ...STORYTELLERS_SHARE_IMAGE,
})) satisfies PageLoad;
