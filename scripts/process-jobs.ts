import { prisma } from "../src/lib/prisma";
import { processPendingJobs } from "../src/lib/jobs";

async function main() {
  const results = await processPendingJobs(50);
  const failed = results.filter((result) => result.status === "failed").length;
  console.log(`Processed ${results.length} job(s). Failed: ${failed}.`);
  for (const result of results) {
    console.log(`${result.status}\t${result.id}${result.error ? `\t${result.error}` : ""}`);
  }
  await prisma.$disconnect();
  if (failed > 0) process.exitCode = 1;
}

main().catch(async (error) => {
  console.error(error);
  await prisma.$disconnect();
  process.exit(1);
});
