const platformMatchers = [
  { platform: "LeetCode", host: "leetcode.com", titleSegment: "problems" },
  { platform: "Codeforces", host: "codeforces.com", titleSegment: "problem" },
  { platform: "CodeChef", host: "codechef.com", titleSegment: "problems" },
  { platform: "AtCoder", host: "atcoder.jp", titleSegment: "tasks" },
  { platform: "GeeksForGeeks", host: "geeksforgeeks.org", titleSegment: "problems" },
];

function humanizeSlug(slug = "") {
  return slug
    .replace(/\.(html|php)$/i, "")
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
    .trim();
}

function titleFromPath(pathname, marker) {
  const parts = pathname.split("/").filter(Boolean);
  const markerIndex = parts.findIndex((part) => part.toLowerCase() === marker.toLowerCase());
  const candidate = markerIndex >= 0 ? parts[markerIndex + 1] : parts.at(-1);
  return humanizeSlug(candidate);
}

function detectDifficultyFromText(value) {
  const lower = value.toLowerCase();
  if (/\beasy\b/.test(lower)) return "Easy";
  if (/\bmedium\b/.test(lower)) return "Medium";
  if (/\bhard\b/.test(lower)) return "Hard";
  return "";
}

export function detectProblemData(link) {
  if (!link.trim()) return {};

  try {
    const url = new URL(link);
    const host = url.hostname.replace(/^www\./, "");
    const matcher = platformMatchers.find((item) => host.includes(item.host));

    return {
      platform: matcher?.platform || "",
      title: matcher ? titleFromPath(url.pathname, matcher.titleSegment) : titleFromPath(url.pathname, ""),
      difficulty: detectDifficultyFromText(`${url.pathname} ${url.search}`),
    };
  } catch {
    return {};
  }
}
