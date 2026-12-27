const seasons = {
  Waiting:
    /wait\w*|delay\w*|forgot\w*|forget\w*|stuck|passed over|left behind|overlooked|unnoticed|progress\w*|stagnant|remember me|taking so long|impatient|silence/,
  Betrayal:
    /betray\w*|sold out|lied to|hurt me|backstab\w*|turned against|trust\w*|deceiv\w*|cheat\w*|tricked/,
  Injustice:
    /unfair\w*|injust\w*|accus\w*|blam\w*|innocent|wronged|prison|punished/,
  Reconciliation:
    /forgiv\w*|reconcil\w*|make peace|mend\w*|estrang\w*|reunit\w*|resent\w*|apolog\w*|let go/,
  Responsibility:
    /lead\w*|responsib\w*|promot\w*|pressure|in charge|overwhelm\w*|burden\w*|provid\w*/,
  Calling:
    /call\w*|purpose|start\w* over|moving|relocat\w*|new (?:place|season|job|beginning)|leave home|direction|future|uncertain\w*/,
  Testing: /test\w*|trial\w*|sacrific\w*|obedien\w*|obey\w*|surrender\w*/,
  Doubt:
    /doubt\w*|believ\w*|faith|impossible|promis\w*|too late|too old|unbelief/,
  Longing:
    /longing|infertil\w*|barren|conceiv\w*|childless|pregnan\w*|baby|children|motherhood/,
  Rejection:
    /reject\w*|unlov\w*|unseen|unwanted|alone|lonel\w*|isolat\w*|ignored|neglect\w*|favorit\w*|less loved/,
  Fear: /fear\w*|afraid|scared|anxi\w*|worr\w*|danger|panic\w*|unsafe/,
  Conflict:
    /conflict\w*|fight\w*|rival\w*|jealous\w*|ang\w*r|angry|argu\w*|compet\w*|env\w*|compar\w*|tension/,
  Regret:
    /regret\w*|mistake\w*|fail\w*|guilt\w*|shame\w*|repent\w*|messed up|sins?|sinned|sinning|ashamed/,
  Grief:
    /grie\w*|loss|lost|died|death|mourn\w*|bereav\w*|passed away|heartbroken/,
};
export type Season = keyof typeof seasons;
export const labels = Object.keys(seasons) as Season[];
export type Episode = [
  title: string,
  reference: string,
  summary: string,
  reflection: string,
  ...themes: Season[],
];
export type People = Record<
  string,
  { name: string; description: string; episodes: Episode[] }
>;
export function passage(ref: string) {
  return (
    "https://www.biblegateway.com/passage/?search=" +
    encodeURIComponent(ref) +
    "&version=KJV"
  );
}
export function discover(input: string, people: People) {
  const ids = Object.keys(people);
  const query = input
    .toLowerCase()
    .replace(/[^a-z]+/g, " ")
    .trim();
  const themes = labels.filter((label) =>
    new RegExp("\\b(?:" + seasons[label].source + ")\\b").test(query),
  );
  const named = ids.filter((id) => query.split(" ").includes(id));
  const matches = ids
    .flatMap((id) => {
      const person = people[id];
      return person.episodes.map((episode, index) => {
        const tags = episode.slice(4) as Season[];
        const shared = themes.filter((t) => tags.includes(t));
        const score =
          (named.includes(id) ? 10 : 0) +
          (shared.length &&
          episode[0]
            .toLowerCase()
            .split(/[^a-z]+/)
            .some((word) => word.length > 4 && query.split(" ").includes(word))
            ? 0.25
            : 0) +
          shared.reduce((sum, t) => sum + 3 - tags.indexOf(t) * 0.4, 0);
        return { id, index, episode, shared, score };
      });
    })
    .filter((m) => m.score > 0)
    .sort((a, b) => b.score - a.score);
  return matches
    .filter((m, i) => matches.findIndex((x) => x.id === m.id) === i)
    .slice(0, 3);
}
