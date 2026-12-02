# 09: Benchmark baseline for v0.2.1

**What to build:** A reusable benchmark of about 10 realistic tasks across the five open-source Next.js projects already surveyed ("change the Sign In button text", "make the card next to the avatar wider", and similar), each with a known-correct answer (file and line). Run it against the published v0.2.1 and record the rate at which the correct file and line is found. This baseline is the measured starting point for the v0.3.0 target (aim for 80% or better, adjusted once the baseline is known) and can be re-run after each later change. It does not block the v0.2.2 release.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] About 10 tasks defined, each with the correct file and line as the expected answer
- [ ] A way to re-run the benchmark against any built version of the tool
- [ ] v0.2.1 baseline result recorded (found / not found per task, and the overall rate)
- [ ] The cloned repositories live outside the project and no third-party code is executed
- [ ] User can add their own real tasks later without changing the runner
