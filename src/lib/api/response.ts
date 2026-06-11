import { NextResponse } from "next/server";

export function apiSuccess(data: unknown, meta: Record<string, unknown> = {}, status = 200) {
  return NextResponse.json({ data, meta, error: null }, { status });
}

export function apiError(code: string, message: string, status = 400, details: unknown[] = [], requestId = crypto.randomUUID()) {
  return NextResponse.json(
    {
      data: null,
      meta: { request_id: requestId },
      error: { code, message, details }
    },
    { status }
  );
}
