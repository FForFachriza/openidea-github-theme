// Drops line and block comments outside strings, like the host's theme loader.
export const stripJsonComments = (src) => {
  let out = "";
  let inString = false;
  let escaped = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (inString) {
      out += c;
      if (escaped) escaped = false;
      else if (c === "\\") escaped = true;
      else if (c === '"') inString = false;
      continue;
    }
    if (c === "/" && src[i + 1] === "/") {
      const nl = src.indexOf("\n", i);
      if (nl < 0) break;
      i = nl - 1;
    } else if (c === "/" && src[i + 1] === "*") {
      const end = src.indexOf("*/", i + 2);
      out += src.slice(i, end < 0 ? src.length : end).replace(/[^\n]/g, "") + " ";
      i = end < 0 ? src.length : end + 1;
    } else {
      if (c === '"') inString = true;
      out += c;
    }
  }
  return out;
};

export const parseJsonc = (src) => JSON.parse(stripJsonComments(src));
