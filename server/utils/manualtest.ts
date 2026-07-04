import { spawn, execSync } from 'child_process'
import { existsSync, readFileSync } from 'fs'
import { join } from 'path'

export interface GitBranch {
  name: string
  isCurrent: boolean
  isRemote: boolean
}

export interface GitChange {
  file: string
  status: string
  staged: boolean
}

export function validateRepoPath(repoPath: string): boolean {
  if (!repoPath || repoPath.trim() === '') return false
  const gitDir = join(repoPath, '.git')
  return existsSync(gitDir)
}

export function getBranches(repoPath: string): GitBranch[] {
  const branches: GitBranch[] = []

  try {
    const localOutput = execSync('git branch --format="%(refname:short) %(HEAD)"', {
      cwd: repoPath,
      encoding: 'utf-8',
      timeout: 10000,
    }).trim()

    for (const line of localOutput.split('\n')) {
      if (!line.trim()) continue
      const parts = line.split(' ')
      const name = parts[0]!
      const isCurrent = parts[1] === '*'
      branches.push({ name, isCurrent, isRemote: false })
    }
  } catch {}

  try {
    const remoteOutput = execSync('git branch -r --format="%(refname:short)"', {
      cwd: repoPath,
      encoding: 'utf-8',
      timeout: 10000,
    }).trim()

    const localNames = new Set(branches.map(b => b.name))
    for (const line of remoteOutput.split('\n')) {
      const name = line.trim()
      if (!name || name.includes('HEAD')) continue
      const shortName = name.replace(/^[^/]+\//, '')
      if (!localNames.has(shortName)) {
        branches.push({ name: shortName, isCurrent: false, isRemote: true })
      }
    }
  } catch {}

  return branches
}

export function getChanges(repoPath: string): GitChange[] {
  const changes: GitChange[] = []

  try {
    const stagedOutput = execSync('git diff --cached --name-status', {
      cwd: repoPath,
      encoding: 'utf-8',
      timeout: 10000,
    }).trim()

    for (const line of stagedOutput.split('\n')) {
      if (!line.trim()) continue
      const parts = line.split('\t')
      changes.push({
        status: parts[0] || 'M',
        file: parts[1] || '',
        staged: true,
      })
    }
  } catch {}

  try {
    const unstagedOutput = execSync('git diff --name-status', {
      cwd: repoPath,
      encoding: 'utf-8',
      timeout: 10000,
    }).trim()

    for (const line of unstagedOutput.split('\n')) {
      if (!line.trim()) continue
      const parts = line.split('\t')
      changes.push({
        status: parts[0] || 'M',
        file: parts[1] || '',
        staged: false,
      })
    }
  } catch {}

  return changes
}

export function getDiff(repoPath: string, baseBranch: string, targetBranch: string): string {
  try {
    const diff = execSync(`git diff ${baseBranch}...${targetBranch}`, {
      cwd: repoPath,
      encoding: 'utf-8',
      timeout: 30000,
      maxBuffer: 10 * 1024 * 1024,
    })
    return diff
  } catch {
    try {
      const diff = execSync('git diff HEAD', {
        cwd: repoPath,
        encoding: 'utf-8',
        timeout: 30000,
        maxBuffer: 10 * 1024 * 1024,
      })
      return diff
    } catch {
      return ''
    }
  }
}

export function getCommitLog(repoPath: string, baseBranch: string, targetBranch: string): string {
  try {
    const log = execSync(`git log ${baseBranch}..${targetBranch} --oneline`, {
      cwd: repoPath,
      encoding: 'utf-8',
      timeout: 10000,
    })
    return log
  } catch {
    return ''
  }
}

export function getRepoConfig(repoPath: string): Record<string, any> {
  const configFiles = [
    'package.json',
    '.env.example',
    '.env',
    'docker-compose.yml',
    'docker-compose.yaml',
    'tsconfig.json',
    'nuxt.config.ts',
    'next.config.js',
    'next.config.ts',
    'vite.config.ts',
    'jest.config.ts',
    'jest.config.js',
    'vitest.config.ts',
    'prisma/schema.prisma',
    'drizzle.config.ts',
    'knexfile.ts',
    'sequelize.config.js',
  ]

  const config: Record<string, any> = {}
  for (const file of configFiles) {
    const filePath = join(repoPath, file)
    if (existsSync(filePath)) {
      try {
        config[file] = readFileSync(filePath, 'utf-8').substring(0, 5000)
      } catch {}
    }
  }

  return config
}

export function buildTestPrompt(
  diff: string,
  commitLog: string,
  repoConfig: Record<string, any>,
  branch: string,
  baseBranch: string,
): string {
  const configSummary = Object.keys(repoConfig).join(', ')

  return `You are an expert QA engineer performing a manual test on a codebase. Analyze the changes in branch "${branch}" compared to "${baseBranch}" and create a comprehensive manual test plan.

## Repository Configuration Files Found
${configSummary || 'None'}

## Commit Log
${commitLog || 'No commits found'}

## Code Diff
${diff.substring(0, 50000)}

## Instructions

Analyze ALL changes and create a comprehensive manual test plan that includes:

1. **Test Case Planning**: For every changed file/function, create test cases that cover:
   - The new/modified functionality
   - Regression testing for existing features that may be affected
   - Edge cases and boundary conditions
   - Error handling scenarios

2. **Data Requirements**: If changes require real data:
   - Identify database schemas from the config files (prisma, drizzle, knex, sequelize, mongoose, etc.)
   - Propose seed data that can be inserted locally
   - Include SQL/NoSQL insert statements as needed

3. **API Testing**: If API endpoints are affected:
   - Provide exact curl commands to test each endpoint
   - Include expected responses
   - Cover authentication/authorization if applicable

4. **Database Query Analysis**: If database queries are involved:
   - Analyze query efficiency
   - Check for N+1 queries, missing indexes, etc.
   - Suggest query optimizations

5. **Security Analysis**: Check if changes impact:
   - Authentication/authorization flows
   - Input validation/sanitization
   - SQL injection / XSS vulnerabilities
   - Data exposure risks
   - CORS/CSP configurations

6. **Frontend Changes**: If FE code is changed:
   - Focus on class/function-level testing (no UI automation)
   - Test component logic, hooks, state management
   - Verify data flow and API integration calls

7. **Test Execution Steps**: Provide step-by-step instructions that can be followed manually

Output your response as a structured JSON object:
\`\`\`json
{
  "summary": "Brief overview of changes and test scope",
  "testCases": [
    {
      "id": "TC-001",
      "title": "Test case title",
      "category": "functional|regression|security|performance|data",
      "priority": "critical|high|medium|low",
      "description": "What to test",
      "steps": ["Step 1", "Step 2"],
      "expectedResult": "Expected outcome",
      "curlCommand": "curl command if API test (optional)",
      "seedData": "SQL/NoSQL seed data if needed (optional)",
      "files": ["list of related changed files"]
    }
  ],
  "securityConcerns": ["list of security issues if any"],
  "queryAnalysis": "Database query analysis if applicable",
  "regressionRisks": ["list of areas at risk of regression"],
  "dataRequirements": ["list of data that needs to be seeded"]
}
\`\`\`

IMPORTANT: This is a non-interactive automated system. Output your complete test plan and reasoning, then finish. Do not ask for confirmation or wait for input.`
}

export function buildExecutionPrompt(
  testPlan: string,
  diff: string,
  repoConfig: Record<string, any>,
  repoPath: string,
): string {
  return `You are an expert QA engineer executing a manual test plan. The repository is located at: ${repoPath}

## Test Plan
${testPlan}

## Code Changes
${diff.substring(0, 30000)}

## Instructions

Execute the test plan step by step. For each test case:

1. If the test requires database seeding, generate the exact commands to seed data
2. If the test requires API calls, execute the curl commands and capture responses
3. If the test requires running code/tests, execute them
4. Record the actual result vs expected result
5. Note any issues, failures, or unexpected behavior

After executing all tests, provide:

1. **Test Results Summary**: Pass/fail count for each test case
2. **Overall Assessment**: PASS / FAIL / WARNING
3. **Issues Found**: Detailed list of bugs or problems
4. **Query Analysis**: If DB queries were involved, analyze their performance
5. **Security Findings**: Any security issues discovered during testing
6. **Recommendations**: Suggestions for fixes or improvements

Output your results as a structured JSON object:
\`\`\`json
{
  "overallStatus": "PASS|FAIL|WARNING",
  "totalTests": 0,
  "passed": 0,
  "failed": 0,
  "skipped": 0,
  "results": [
    {
      "id": "TC-001",
      "title": "Test case title",
      "status": "PASS|FAIL|SKIP",
      "actualResult": "What actually happened",
      "notes": "Additional observations"
    }
  ],
  "issuesFound": ["list of issues"],
  "securityFindings": ["list of security findings"],
  "queryAnalysis": "Query performance analysis",
  "recommendations": ["list of recommendations"]
}
\`\`\`

IMPORTANT: This is a non-interactive automated system. Execute all tests and output results, then finish. Do not ask for confirmation or wait for input.`
}

export function buildMarkdownScript(
  testPlan: any,
  testResults: any,
  branch: string,
  baseBranch: string,
  repoPath: string,
): string {
  const now = new Date().toISOString()
  let md = `# Manual Test Report\n\n`
  md += `**Repository**: \`${repoPath}\`\n`
  md += `**Branch**: \`${branch}\` (base: \`${baseBranch}\`)\n`
  md += `**Date**: ${now}\n`
  md += `**Status**: ${testResults?.overallStatus || 'N/A'}\n\n`

  md += `---\n\n## Summary\n\n`
  md += `${testPlan?.summary || 'No summary available'}\n\n`

  if (testResults) {
    md += `## Results Overview\n\n`
    md += `| Metric | Value |\n|--------|-------|\n`
    md += `| Total Tests | ${testResults.totalTests || 0} |\n`
    md += `| Passed | ${testResults.passed || 0} |\n`
    md += `| Failed | ${testResults.failed || 0} |\n`
    md += `| Skipped | ${testResults.skipped || 0} |\n`
    md += `| Overall | **${testResults.overallStatus || 'N/A'}** |\n\n`
  }

  if (testPlan?.testCases?.length) {
    md += `---\n\n## Test Cases\n\n`
    for (const tc of testPlan.testCases) {
      const result = testResults?.results?.find((r: any) => r.id === tc.id)
      const statusIcon = result?.status === 'PASS' ? '✅' : result?.status === 'FAIL' ? '❌' : '⏭️'
      md += `### ${statusIcon} ${tc.id}: ${tc.title}\n\n`
      md += `- **Category**: ${tc.category}\n`
      md += `- **Priority**: ${tc.priority}\n`
      md += `- **Description**: ${tc.description}\n\n`
      md += `**Steps**:\n`
      tc.steps?.forEach((s: string, i: number) => { md += `${i + 1}. ${s}\n` })
      md += `\n**Expected**: ${tc.expectedResult}\n`
      if (result?.actualResult) md += `**Actual**: ${result.actualResult}\n`
      if (result?.notes) md += `**Notes**: ${result.notes}\n`
      if (tc.curlCommand) md += `\n**Curl**:\n\`\`\`bash\n${tc.curlCommand}\n\`\`\`\n`
      if (tc.seedData) md += `\n**Seed Data**:\n\`\`\`sql\n${tc.seedData}\n\`\`\`\n`
      md += `\n`
    }
  }

  if (testResults?.securityFindings?.length) {
    md += `---\n\n## Security Findings\n\n`
    testResults.securityFindings.forEach((f: string) => { md += `- ⚠️ ${f}\n` })
    md += `\n`
  }

  if (testResults?.queryAnalysis) {
    md += `---\n\n## Query Analysis\n\n${testResults.queryAnalysis}\n\n`
  }

  if (testResults?.recommendations?.length) {
    md += `---\n\n## Recommendations\n\n`
    testResults.recommendations.forEach((r: string) => { md += `- ${r}\n` })
    md += `\n`
  }

  if (testResults?.issuesFound?.length) {
    md += `---\n\n## Issues Found\n\n`
    testResults.issuesFound.forEach((i: string) => { md += `- 🐛 ${i}\n` })
    md += `\n`
  }

  md += `---\n\n*Generated by Stubstitute Manual Test*\n`
  return md
}
