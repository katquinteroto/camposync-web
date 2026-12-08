import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { dirname, resolve as resolvePath } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

process.env.NEXT_PUBLIC_APP_ENV ??= "demo";
process.env.NEXT_PUBLIC_API_BASE_URL ??= "http://127.0.0.1:9/api/v1";

const root = resolvePath(dirname(fileURLToPath(import.meta.url)), "..", "src");

function withExtension(base) {
  const options = [base, `${base}.ts`, `${base}.tsx`, resolvePath(base, "index.ts")];
  return options.find((item) => existsSync(item));
}

registerHooks({
  resolve(specifier, context, nextResolve) {
    const parent = context.parentURL ?? "";
    const insideProject = parent.includes("/src/") || parent.includes("/test/");
    let file;
    if (specifier.startsWith("@/")) {
      file = withExtension(resolvePath(root, specifier.slice(2)));
    } else if (insideProject && (specifier.startsWith("./") || specifier.startsWith("../"))) {
      file = withExtension(resolvePath(dirname(fileURLToPath(parent)), specifier));
    }
    if (file) return nextResolve(pathToFileURL(file).href, context);
    return nextResolve(specifier, context);
  },
});
