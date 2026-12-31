export type Day = { date: string; count: number; level: number };
export type Language = { name: string; color: string; bytes: number };
export type Snapshot = { demo: boolean; days: Day[]; languages: Language[]; commits: number; total: number; prs: number; issues: number; stars: number; repos: number; contributed: number };
const dayMs = 86400000;
export const dateString = (date: Date) => date.toISOString().slice(0, 10);
export function period(now = new Date()) {
  const end = new Date(`${dateString(now)}T00:00:00Z`);
  return { start: new Date(+end - 364 * dayMs), end };
}
export function streaks(days: Day[]) {
  let longest = 0, run = 0, previous = 0;
  for (const day of days) {
    const time = Date.parse(day.date);
    run = day.count ? (time - previous === dayMs ? run + 1 : 1) : 0;
    longest = Math.max(longest, run);
    previous = time;
  }
  let current = 0;
  // An incomplete current day does not break yesterday's streak.
  let index = days.length - 1;
  if (days[index]?.count === 0) index--;
  for (; index >= 0 && days[index].count > 0; index--) {
    if (current && Date.parse(days[index + 1].date) - Date.parse(days[index].date) !== dayMs) break;
    current++;
  }
  return { current, longest };
}
export function demoSnapshot(): Snapshot {
  const { start } = period();
  const days = Array.from({ length: 365 }, (_, i) => {
    const count = (i % 7 === 0 || i % 11 === 0) ? 0 : (i * 13 + Math.floor(i / 9) * 7) % 12;
    return { date: dateString(new Date(+start + i * dayMs)), count, level: Math.min(4, Math.ceil(count / 3)) };
  });
  return { demo: true, days, commits: 1284, total: days.reduce((sum, d) => sum + d.count, 0), prs: 86, issues: 42, stars: 64, repos: 28, contributed: 12,
    languages: [{name:'TypeScript',color:'#3178C6',bytes:421},{name:'JavaScript',color:'#F7DF1E',bytes:270},{name:'Vue',color:'#4FC08D',bytes:152},{name:'Python',color:'#3776AB',bytes:86},{name:'SQL',color:'#4479A1',bytes:71}] };
}
const levels = ['NONE','FIRST_QUARTILE','SECOND_QUARTILE','THIRD_QUARTILE','FOURTH_QUARTILE'];
export async function githubSnapshot(token: string): Promise<Snapshot> {
  async function graphql<T>(query: string, variables: Record<string, unknown>): Promise<T> {
    const response = await fetch('https://api.github.com/graphql', { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type':'application/json', 'User-Agent':'orbital-developer-readme' }, body: JSON.stringify({ query, variables }), signal: AbortSignal.timeout(30000) });
    if (!response.ok) throw new Error(`GitHub GraphQL HTTP ${response.status}`);
    const body = await response.json() as {data?: T; errors?: { message: string }[]};
    if (body.errors?.length || !body.data) throw new Error(body.errors?.map(e => e.message).join('; ') || 'GitHub returned no data');
    return body.data;
  }
  const { start, end } = period();
  type Contribution = {totalCommitContributions:number; totalPullRequestContributions:number; totalIssueContributions:number; totalRepositoriesWithContributedCommits:number; contributionCalendar:{totalContributions:number;weeks:{contributionDays:{date:string;contributionCount:number;contributionLevel:string}[]}[]}};
  const { user } = await graphql<{user:{contributionsCollection:Contribution;repositories:{totalCount:number}}}>(`query($login:String!,$from:DateTime!,$to:DateTime!) { user(login:$login) { contributionsCollection(from:$from,to:$to) { totalCommitContributions totalPullRequestContributions totalIssueContributions totalRepositoriesWithContributedCommits contributionCalendar { totalContributions weeks { contributionDays { date contributionCount contributionLevel } } } } repositories(first:1,privacy:PUBLIC,ownerAffiliations:OWNER) { totalCount } } }`, {login:'Cesarcfw',from:start.toISOString(),to:new Date(+end+dayMs-1).toISOString()});
  type Repo = {stargazerCount:number;isFork:boolean;languages:{edges:{size:number;node:{name:string;color:string|null}}[]}};
  let cursor: string | null = null;
  let stars = 0;
  const languages = new Map<string, Language>();
  do {
    const result: {user:{repositories:{nodes:Repo[];pageInfo:{hasNextPage:boolean;endCursor:string|null}}}} = await graphql(`query($login:String!,$cursor:String) { user(login:$login) { repositories(first:50,after:$cursor,privacy:PUBLIC,ownerAffiliations:OWNER) { pageInfo { hasNextPage endCursor } nodes { stargazerCount isFork languages(first:100,orderBy:{field:SIZE,direction:DESC}) { edges { size node { name color } } } } } } }`, {login:'Cesarcfw',cursor});
    const page = result.user.repositories;
    for (const repo of page.nodes) {
      stars += repo.stargazerCount;
      if (repo.isFork) continue;
      for (const {size,node} of repo.languages.edges) {
        const previous = languages.get(node.name);
        languages.set(node.name,{name:node.name,color:node.color || '#8C919A',bytes:(previous?.bytes || 0)+size});
      }
    }
    cursor = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
  } while (cursor);
  const c = user.contributionsCollection;
  const days = c.contributionCalendar.weeks.flatMap(w => w.contributionDays).filter(d=>d.date>=dateString(start)&&d.date<=dateString(end)).map(d=>({date:d.date,count:d.contributionCount,level:Math.max(0,levels.indexOf(d.contributionLevel))})).sort((a,b)=>a.date.localeCompare(b.date));
  if (days.length !== 365) throw new Error(`Expected 365 calendar days, received ${days.length}`);
  return {demo:false,days,languages:[...languages.values()],commits:c.totalCommitContributions,total:c.contributionCalendar.totalContributions,prs:c.totalPullRequestContributions,issues:c.totalIssueContributions,stars,repos:user.repositories.totalCount,contributed:c.totalRepositoriesWithContributedCommits};
}
