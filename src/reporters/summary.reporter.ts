import fs from 'node:fs';
import path from 'node:path';
import type {
  FullConfig,
  FullResult,
  Reporter,
  Suite,
  TestCase,
  TestResult,
} from '@playwright/test/reporter';

type Outcome = ReturnType<TestCase['outcome']>;

interface Summary {
  status: FullResult['status'];
  durationMs: number;
  totals: Record<Outcome, number> & { total: number };
  byProject: Record<string, Record<Outcome, number>>;
  byTag: Record<string, Record<Outcome, number>>;
  flaky: string[];
  failed: string[];
}

const emptyCounts = (): Record<Outcome, number> => ({
  expected: 0,
  unexpected: 0,
  flaky: 0,
  skipped: 0,
});

/**
 * Custom reporter: prints a compact end-of-run table and writes
 * `reports/summary.json` (totals, per-project and per-tag breakdown, flaky and
 * failed tests) for dashboards or chat notifications.
 */
export default class SummaryReporter implements Reporter {
  private rootSuite?: Suite;
  private readonly outputFile: string;

  constructor(options: { outputFile?: string } = {}) {
    this.outputFile = path.resolve(process.cwd(), options.outputFile ?? 'reports/summary.json');
  }

  onBegin(config: FullConfig, suite: Suite): void {
    this.rootSuite = suite;
    const projects = config.projects.map((project) => project.name).join(', ');
    console.log(`\n[summary] ${suite.allTests().length} test(s) | projects: ${projects}`);
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    if (result.status === 'failed' || result.status === 'timedOut') {
      console.log(
        `[summary] ${result.status.toUpperCase()} (attempt ${result.retry + 1}): ${SummaryReporter.titleOf(test)}`,
      );
    }
  }

  onEnd(result: FullResult): void {
    const summary: Summary = {
      status: result.status,
      durationMs: Math.round(result.duration),
      totals: { ...emptyCounts(), total: 0 },
      byProject: {},
      byTag: {},
      flaky: [],
      failed: [],
    };

    for (const test of this.rootSuite?.allTests() ?? []) {
      const outcome = test.outcome();
      const project = test.parent.project()?.name ?? 'unknown';

      summary.totals.total += 1;
      summary.totals[outcome] += 1;
      (summary.byProject[project] ??= emptyCounts())[outcome] += 1;
      for (const tag of test.tags) (summary.byTag[tag] ??= emptyCounts())[outcome] += 1;

      if (outcome === 'flaky') summary.flaky.push(SummaryReporter.titleOf(test));
      if (outcome === 'unexpected') summary.failed.push(SummaryReporter.titleOf(test));
    }

    fs.mkdirSync(path.dirname(this.outputFile), { recursive: true });
    fs.writeFileSync(this.outputFile, JSON.stringify(summary, null, 2));

    const { totals } = summary;
    console.log(
      `\n[summary] ${result.status.toUpperCase()} in ${(summary.durationMs / 1000).toFixed(1)}s | ` +
        `total ${totals.total}, passed ${totals.expected}, failed ${totals.unexpected}, ` +
        `flaky ${totals.flaky}, skipped ${totals.skipped}`,
    );
    console.table(summary.byProject);
    console.log(`[summary] written to ${path.relative(process.cwd(), this.outputFile)}`);
  }

  private static titleOf(test: TestCase): string {
    // titlePath = ['', project, file, ...describes, test]
    return test.titlePath().slice(1).join(' › ');
  }
}
