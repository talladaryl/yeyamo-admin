import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: process.cwd(),
  typedRoutes: true,
  /**
   * W.1 : les en-tetes des trois pages publiques sont poses par le MIDDLEWARE,
   * pas ici, parce que la politique de securite du contenu de
   * `/suppression-compte` porte un nonce qui change a chaque reponse -- ce que
   * `headers()`, evalue a la construction, ne sait pas faire.
   *
   * Ceux-ci restent la politique GENERALE du site et de la console. Ils sont
   * inchanges : la console garde exactement les siens, `geolocation=(self)`
   * compris, dont la carte Mapbox a besoin.
   */
  async headers() {
    return [{ source: "/:path*", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" }
    ] }];
  }
};

export default nextConfig;
