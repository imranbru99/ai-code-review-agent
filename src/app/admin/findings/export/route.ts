import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { csvRow } from "@/lib/csv";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session) return new NextResponse("Sign in required", { status: 401 });
  const user = await prisma.user.findUnique({
    where: { id: session.sub },
    include: { role: { include: { permissions: { include: { permission: true } } } } },
  });
  const allowed =
    user &&
    (user.role.name === "ADMIN" ||
      user.role.permissions.some((link) => link.permission.code === "findings.export"));
  if (!allowed) return new NextResponse("Forbidden", { status: 403 });
  const findings = await prisma.finding.findMany({
    include: { review: { select: { title: true } } },
    orderBy: { createdAt: "desc" },
  });
  const header = csvRow(["id", "reviewId", "reviewTitle", "ruleCode", "severity", "lineStart", "message", "suggestion"]);
  const body = findings.map((finding) =>
    csvRow([
      finding.id,
      finding.reviewId,
      finding.review.title,
      finding.ruleCode,
      finding.severity,
      finding.lineStart,
      finding.message,
      finding.suggestion,
    ]),
  );
  return new NextResponse([header, ...body].join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": "attachment; filename=findings.csv",
    },
  });
}
