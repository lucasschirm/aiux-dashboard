// Playwright reporter that lists every test slower than a threshold (20 s by
// default) at the end of the run. The built-in `reportSlowTests` only reports
// whole files, and only files that ran in a single worker, so with
// `fullyParallel` it never names a test.

export default class SlowTestReporter {
  constructor({threshold = 20_000} = {}) {
    this.threshold = threshold;
    this.slow = [];
  }

  printsToStdio() {
    return true;
  }

  onTestEnd(test, result) {
    if (result.duration > this.threshold) this.slow.push({test, result});
  }

  onEnd() {
    const seconds = (ms) => `${(ms / 1000).toFixed(1)}s`;
    if (this.slow.length === 0) {
      console.log(`\nSlow tests: none over ${seconds(this.threshold)}.`);
      return;
    }
    console.log(`\nSlow tests (over ${seconds(this.threshold)}): ${this.slow.length}`);
    this.slow
      .sort((a, b) => b.result.duration - a.result.duration)
      .forEach(({test, result}) => {
        const file = test.location.file.split('/tests/').pop();
        const retry = result.retry ? ` (retry ${result.retry})` : '';
        console.log(`  ${seconds(result.duration)}  ${file}:${test.location.line} › ${test.title}${retry}`);
      });
  }
}
