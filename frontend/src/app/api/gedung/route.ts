import { GET as getBuildings } from "@backend/api/gedung/route";

// Next.js requires route entrypoints to live inside the App Router tree.
// The handler implementation stays in the backend module.
export async function GET() {
  return getBuildings();
}
