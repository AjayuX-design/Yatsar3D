import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { MAX_PRINT_FILE_BYTES, isPrintFileName, isPrintFileUploadReady } from "@/lib/custom-orders/request";

/*
  Gives the browser a short-lived permission to upload ONE print file straight to
  file storage (Vercel Blob). Only 3D file types, up to 100 MB. The file never passes
  through this server, so large files work.
*/
export async function POST(request: Request) {
  if (!isPrintFileUploadReady()) return NextResponse.json({ error: "Uploads are not set up yet." }, { status: 503 });
  const body = (await request.json()) as HandleUploadBody;
  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!pathname.startsWith("print-files/") || !isPrintFileName(pathname)) throw new Error("File type not allowed.");
        return { maximumSizeInBytes: MAX_PRINT_FILE_BYTES, addRandomSuffix: true };
      },
      onUploadCompleted: async () => {},
    });
    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
