import type { PageLoad } from "./$types";

export const load = (({ data }) => ({
  ...data,
  title: "Equip The Story Tellers | TalkAfrika",
  description:
    "Big ideas. Real voices. Help young Nigerian creators get the tripods and lapel microphones to tell their stories. Be part of the change.",
  image: "/images/equip-the-story-tellers.jpeg",
  imageWidth: 864,
  imageHeight: 1080,
  imageAlt: "Equip The Story Tellers — a TalkAfrika community campaign",
})) satisfies PageLoad;
