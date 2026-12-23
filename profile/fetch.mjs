import { readFile, mkdir, writeFile } from 'node:fs/promises'
const token = process.env.GITHUB_TOKEN
if (!token) {
  console.log('No GITHUB_TOKEN. Keeping cached data or rendering labeled samples.')
  process.exit(0)
}
const dir = new URL('./data/', import.meta.url)
const {username} = JSON.parse(await readFile(new URL('./config.json', import.meta.url)))
const query = `query($login:String!, $cursor:String) {
 user(login:$login) {
  followers { totalCount }
  contributionsCollection {
   totalCommitContributions totalIssueContributions totalPullRequestContributions
   contributionCalendar { totalContributions weeks { contributionDays { date contributionCount contributionLevel } } }
  }
  repositories(first:50,after:$cursor,privacy:PUBLIC,ownerAffiliations:[OWNER]) {
   totalCount pageInfo { hasNextPage endCursor }
   nodes { stargazerCount languages(first:100,orderBy:{field:SIZE,direction:DESC}) {
    edges {size node {name}} pageInfo {hasNextPage}
   }}
  }
 }
}`
let cursor = null, data
do {
 const res = await fetch('https://api.github.com/graphql',{
  method:'POST', headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
  body:JSON.stringify({query,variables:{login:username,cursor}})
 })
 if (!res.ok) throw Error('GitHub HTTP '+res.status)
 const result = await res.json()
 if (result.errors) throw Error(JSON.stringify(result.errors))
 const {followers,contributionsCollection:c,repositories:r}=result.data.user
 data ??= {username,followers:followers.totalCount,commits:c.totalCommitContributions,
  prs:c.totalPullRequestContributions,issues:c.totalIssueContributions,
  stars:0,repos:r.totalCount,languages:{},calendar:c.contributionCalendar}
 for(const repo of r.nodes){
  data.stars+=repo.stargazerCount
  if(repo.languages.pageInfo.hasNextPage) throw Error('Repository exceeds 100 languages')
  for(const {node,size} of repo.languages.edges)
   data.languages[node.name]=(data.languages[node.name]??0)+size
 }
 cursor=r.pageInfo.hasNextPage?r.pageInfo.endCursor:null
} while(cursor)
await mkdir(dir,{recursive:true})
await writeFile(new URL('github.json',dir),JSON.stringify(data,null,2))
