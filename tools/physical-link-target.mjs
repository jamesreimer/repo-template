import { realpath } from "node:fs/promises";
import { dirname, isAbsolute, relative, sep } from "node:path";

// Missing targets still go to Linkinator for its normal failure or directory
// listing. Check the nearest existing ancestor before allowing either.
export async function validatePhysicalTarget(root, target) {
  let current = target;
  for (;;) {
    let canonical;
    try {
      canonical = await realpath(current);
    } catch (error) {
      const parent = dirname(current);
      if (
        (error.code !== "ENOENT" && error.code !== "ENOTDIR") ||
        parent === current
      ) {
        throw error;
      }
      current = parent;
      continue;
    }

    const identity = relative(root, canonical);
    if (
      identity === ".." ||
      identity.startsWith(`..${sep}`) ||
      isAbsolute(identity)
    ) {
      throw new Error("Local link target resolves outside the repository.");
    }
    return;
  }
}
