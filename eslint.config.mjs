import next from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";

const config = [
  ...next,
  ...ts,
  {
    // React Three Fiber animates by mutating Three.js objects inside useFrame, outside React's render.
    files: ["src/three/**"],
    rules: { "react-hooks/immutability": "off" },
  },
  { ignores: [".next/**", "next-env.d.ts", "node_modules/**", "public/basis/**"] },
];
export default config;
