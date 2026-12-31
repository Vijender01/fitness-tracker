/** @type {import('next').NextConfig} */
// staleTimes.dynamic = 0: never reuse a cached RSC payload for dynamic
// pages. A payload prefetched before a deploy references JS chunks from
// that deploy; reusing it after the deploy crashes navigation
// (Plan > Food > Plan). Skeletons + prefetch keep navigation feeling
// instant without the stale-payload risk.
module.exports={experimental:{serverComponentsExternalPackages:['@prisma/client','bcryptjs','nodemailer'],staleTimes:{dynamic:0,static:180}}};
