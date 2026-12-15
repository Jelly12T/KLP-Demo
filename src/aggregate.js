// Đóng vai server ra quyết định. Dùng chung cho cả 2 chế độ.
export function aggregate(raw, signals, cfg) {
  const failed = raw.checks.filter(c => cfg.hardChecks.includes(c.name) && !c.passed);
  const sig = signals.map(code => ({ code, weight: cfg.weights[code] ?? 0 }));
  const score = sig.reduce((s, x) => s + x.weight, 0);
  const overRisk = cfg.riskThreshold != null && score >= cfg.riskThreshold;
  return { passed: !failed.length && !overRisk, signals: sig, score, overRisk };
}
