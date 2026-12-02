import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const REPO_ROOT = path.resolve(__dirname, "../../..");
const JOBS_DIR = path.join(REPO_ROOT, "fixtures/source/jobs");

export function jobFixturePath(slug: string): string {
  return path.join(JOBS_DIR, `${slug}.json`);
}

export async function readJobFixture(slug: string): Promise<Record<string, unknown>> {
  const raw = await fs.readFile(jobFixturePath(slug), "utf8");
  return JSON.parse(raw) as Record<string, unknown>;
}

export async function writeJobFixture(
  slug: string,
  data: Record<string, unknown>,
): Promise<void> {
  await fs.writeFile(jobFixturePath(slug), `${JSON.stringify(data, null, 2)}\n`, "utf8");
}

export async function setJobClosed(slug: string): Promise<Record<string, unknown>> {
  const data = await readJobFixture(slug);
  const next = { ...data, status: "closed" };
  await writeJobFixture(slug, next);
  return next;
}

export async function restoreJobFixture(
  slug: string,
  data: Record<string, unknown>,
): Promise<void> {
  await writeJobFixture(slug, data);
}

export async function runWorkerOnce(): Promise<void> {
  const databaseUrl =
    process.env.DATABASE_URL ??
    "postgresql://fairlist:fairlist_dev@127.0.0.1:5433/fairlist";
  const venvPython = path.join(REPO_ROOT, "worker/.venv/bin/python");
  const python = (await fs.stat(venvPython).catch(() => null))
    ? venvPython
    : "python3";
  await execFileAsync(
    python,
    ["-m", "fairlist_worker", "once"],
    {
      cwd: path.join(REPO_ROOT, "worker"),
      env: {
        ...process.env,
        DATABASE_URL: databaseUrl,
        FIXTURE_SOURCE_BASE:
          process.env.FIXTURE_SOURCE_BASE ?? "http://127.0.0.1:8099",
        ALLOW_LOCAL_SOURCES: "true",
        CRAWLER_USER_AGENT: "FairListBot/1.0 (+https://fairlist.example/bot)",
      },
    },
  );
}